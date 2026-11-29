import { randomBytes, randomUUID, createHash, createCipheriv, createDecipheriv } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { EventEmitter } from 'node:events';

const hash = value => createHash('sha256').update(value).digest('hex');
const clone = value => JSON.parse(JSON.stringify(value));
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const text = (value, max, required = false) => typeof value === 'string' && value.length <= max && (!required || value.trim().length > 0);
const priorities = ['Alta', 'Média', 'Baixa'];
const categories = ['Estudos', 'Trabalho', 'Pessoal', 'Organização', 'Bem-estar', 'Grimório', 'Outros'];
const editable = ['title', 'description', 'notes', 'dueDate', 'dueTime', 'priority', 'category', 'estimatedMinutes', 'status', 'subtasks', 'attachments', 'predecessorIds'];
const attachmentTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'application/pdf', 'text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.oasis.opendocument.spreadsheet', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg', 'audio/aac']);
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number), date = new Date(0); date.setUTCFullYear(y, m - 1, d);
  return y >= 1 && date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
function attachmentValid(a) {
  return a && /^attachment-[\da-f-]{36}$/.test(a.id) && text(a.name, 180, true) && !/[\x00-\x1f/\\]/.test(a.name) && attachmentTypes.has(a.mimeType) && a.kind === (a.mimeType.startsWith('image/') ? 'image' : a.mimeType.startsWith('audio/') ? 'audio' : 'document') && Number.isInteger(a.size) && a.size > 0 && a.size <= 5 * 1024 * 1024 && /^[\da-f]{64}$/.test(a.sha256) && Number.isFinite(Date.parse(a.createdAt)) && (a.durationSeconds === undefined || (Number.isFinite(a.durationSeconds) && a.durationSeconds > 0 && a.durationSeconds <= 86400));
}
export function sharedTask(input, previous) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(k => !editable.includes(k))) fail(400, 'Campos de tarefa compartilhada inválidos.');
  const task = { title: '', description: '', notes: '', priority: 'Média', category: 'Outros', estimatedMinutes: 30, status: 'todo', subtasks: [], attachments: [], ...previous, ...input };
  if (!text(task.title, 120, true) || !text(task.description, 500) || !text(task.notes, 20000) || !priorities.includes(task.priority) || !categories.includes(task.category) || !Number.isInteger(task.estimatedMinutes) || task.estimatedMinutes < 1 || task.estimatedMinutes > 1440 || !['todo', 'in_progress', 'done'].includes(task.status)) fail(400, 'Dados da tarefa inválidos.');
  if ((task.dueDate !== undefined && (typeof task.dueDate !== 'string' || (task.dueDate && !validDate(task.dueDate)))) || (task.dueTime !== undefined && (typeof task.dueTime !== 'string' || (task.dueTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(task.dueTime))))) fail(400, 'Prazo inválido.');
  if (!Array.isArray(task.subtasks) || task.subtasks.length > 200 || task.subtasks.some(s => !s || !text(s.title, 120, true) || (s.completed !== undefined && typeof s.completed !== 'boolean') || (s.id !== undefined && (!text(s.id, 120, true) || (previous && !previous.subtasks.some(p => p.id === s.id)))))) fail(400, 'Checklist inválido.');
  const existingIds = task.subtasks.filter(s => s.id).map(s => s.id);
  if (task.predecessorIds !== undefined && (!Array.isArray(task.predecessorIds) || task.predecessorIds.length > 200 || task.predecessorIds.some(id => !text(id, 120, true)) || new Set(task.predecessorIds).size !== task.predecessorIds.length)) fail(400, 'Predecessoras inválidas.');
  if (task.subtasks.some(s => s.assigneeId !== undefined && !text(s.assigneeId, 120))) fail(400, 'Responsável inválido.');
  if (new Set(existingIds).size !== existingIds.length) fail(400, 'Checklist duplicado.');
  if (!Array.isArray(task.attachments) || task.attachments.length > 20 || task.attachments.some(a => !attachmentValid(a)) || new Set(task.attachments.map(a => a.id)).size !== task.attachments.length) fail(400, 'Anexos inválidos.');
  const now = new Date().toISOString();
  task.id = previous?.id ?? randomUUID(); task.title = task.title.trim(); task.createdAt = previous?.createdAt ?? now; task.updatedAt = now; task.archived = false;
  task.completedAt = task.status === 'done' ? previous?.completedAt ?? now : undefined;
  task.subtasks = task.subtasks.map(s => ({ id: s.id ?? randomUUID(), title: s.title.trim(), completed: s.completed ?? false, assigneeId: s.assigneeId || undefined, createdAt: previous?.subtasks.find(p => p.id === s.id)?.createdAt ?? now }));
  return task;
}

export async function createCollaboration({ directory, ownerToken, publicAppUrl = '', sendInvitation, sendPush }) {
  await mkdir(join(directory, 'shared-files'), { recursive: true });
  const key = createHash('sha256').update(`grimorio-shared-v1:${ownerToken}`).digest();
  const encrypt = data => { const nonce = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key, nonce); const ciphertext = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()]); return JSON.stringify({ nonce: nonce.toString('hex'), tag: cipher.getAuthTag().toString('hex'), ciphertext: ciphertext.toString('base64') }); };
  const decrypt = raw => { const data = JSON.parse(raw); const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(data.nonce, 'hex')); decipher.setAuthTag(Buffer.from(data.tag, 'hex')); return JSON.parse(Buffer.concat([decipher.update(Buffer.from(data.ciphertext, 'base64')), decipher.final()]).toString()); };
  let shares;
  try { shares = decrypt(await readFile(join(directory, 'shares.enc'), 'utf8')); } catch (e) { if (e.code === 'ENOENT') shares = []; else throw e; }
  let queue = Promise.resolve(); const changes = new EventEmitter(); changes.setMaxListeners(0);
  const exclusive = operation => { const result = queue.then(operation); queue = result.catch(() => {}); return result; };
  const saveEncrypted = async (path, data) => { const tmp = `${path}.${randomUUID()}.tmp`; await writeFile(tmp, encrypt(data), { mode: 0o600 }); await rename(tmp, path); };
  const actorFor = (share, token) => {
    if (hash(token) === hash(ownerToken)) return { id: 'owner', name: share.ownerName, role: 'owner' };
    const member = share.members.find(m => !m.revoked && m.tokenHash === hash(token));
    if (!member) fail(403, 'Convite inválido ou acesso revogado.');
    return { id: member.id, name: member.name, role: member.role };
  };
  const find = id => { const share = shares.find(s => s.id === id); if (!share) fail(404, 'Lista compartilhada não encontrada.'); return share; };
  const view = (share, actor) => ({ id: share.id, title: share.title, revision: share.revision, tasks: share.tasks, comments: share.comments, history: share.history, notifications: (share.notifications ?? []).filter(n => n.memberId === actor.id), members: share.members.map(({ tokenHash, ...member }) => actor.role === 'owner' ? member : { id: member.id, name: member.name, role: member.role, revoked: member.revoked }), currentMember: actor });
  const validateWorkflow = (share, task, previous) => {
    const byId = new Map(share.tasks.map(t => [t.id, t])); byId.set(task.id, task);
    const active = new Set(), visited = new Set();
    const visit = id => {
      if (active.has(id)) fail(400, 'Dependências não podem conter ciclos.');
      if (visited.has(id)) return;
      const current = byId.get(id); if (!current) fail(400, 'Predecessora inexistente nesta lista.');
      active.add(id); for (const parent of current.predecessorIds ?? []) visit(parent); active.delete(id); visited.add(id);
    };
    visit(task.id);
    const startedSubtask = task.subtasks.some(s => s.completed && !previous?.subtasks.some(p => p.id === s.id && p.completed));
    if ((task.status !== 'todo' || startedSubtask) && (task.predecessorIds ?? []).some(id => byId.get(id)?.status !== 'done')) fail(409, 'Conclua as predecessoras antes de iniciar ou concluir.');
    for (const sub of task.subtasks) {
      if (sub.assigneeId && sub.assigneeId !== 'owner' && !share.members.some(m => m.id === sub.assigneeId && !m.revoked && m.role === 'editor')) fail(400, 'Responsável deve ser um participante com permissão de edição.');
      if (sub.assigneeId && previous?.subtasks.find(s => s.id === sub.id)?.assigneeId !== sub.assigneeId) {
        share.notifications ??= [];
        const textMsg = `Subtarefa atribuída: ${sub.title}`;
        share.notifications.push({ id: randomUUID(), memberId: sub.assigneeId, taskId: task.id, text: textMsg, at: new Date().toISOString() });
        share.notifications = share.notifications.slice(-1000);
        const targetToken = sub.assigneeId === 'owner' ? share.ownerPushToken : share.members.find(m => m.id === sub.assigneeId)?.pushToken;
        if (targetToken && sendPush) void Promise.resolve(sendPush(targetToken, textMsg)).catch(() => {});
      }
    }
  };
  const audit = (share, actor, action, taskId, details) => {
    if (share.history.length >= 50000) fail(413, 'Limite de histórico desta lista atingido.');
    share.history.push({ id: randomUUID(), at: new Date().toISOString(), actorId: actor.id, actorName: actor.name, action, taskId, details });
  };
  const commit = async (share, actor, action, taskId, details) => {
    audit(share, actor, action, taskId, details); share.revision++;
    const next = [...shares.filter(s => s.id !== share.id), share];
    await saveEncrypted(join(directory, 'shares.enc'), next); shares = next; changes.emit(share.id);
    return view(share, actor);
  };
  const requireOwner = actor => { if (actor.role !== 'owner') fail(403, 'Somente o proprietário pode gerenciar convites.'); };
  const requireEdit = actor => { if (actor.role === 'viewer') fail(403, 'Este convite permite somente visualização.'); };
  const revision = (req, share) => { if (req.headers['if-match'] !== String(share.revision)) fail(409, 'A lista mudou. Feche e reabra o editor para revisar a versão atual antes de tentar novamente.'); };
  return async function handle(req, res, url, body, reply) {
    const token = req.headers.authorization?.replace(/^Bearer /, '') ?? '';
    if (url.pathname === '/shares') {
      if (hash(token) !== hash(ownerToken)) fail(403, 'Somente o proprietário pode listar ou criar compartilhamentos.');
      if (req.method === 'GET') return reply(200, shares.map(s => ({ id: s.id, title: s.title, revision: s.revision })));
      if (req.method !== 'POST') return reply(405, { error: 'Método não permitido.' });
      return exclusive(async () => {
        if (!text(body?.title, 120, true) || !text(body?.ownerName, 80, true) || !Array.isArray(body?.tasks) || body.tasks.length < 1 || body.tasks.length > 200) fail(400, 'Informe nome, autor e entre 1 e 200 tarefas.');
        const share = { id: randomUUID(), title: body.title.trim(), ownerName: body.ownerName.trim(), revision: 0, tasks: body.tasks.map(t => sharedTask(t)), members: [], comments: [], history: [] };
        if (body.sourceIds !== undefined) {
          if (!Array.isArray(body.sourceIds) || body.sourceIds.length !== share.tasks.length || new Set(body.sourceIds).size !== body.sourceIds.length || body.sourceIds.some(id => !text(id, 120, true))) fail(400, 'Identidades de origem inválidas.');
          const ids = new Map(body.sourceIds.map((id, i) => [id, share.tasks[i].id]));
          for (const task of share.tasks) task.predecessorIds = (task.predecessorIds ?? []).map(id => { if (!ids.has(id)) fail(400, 'Inclua todas as predecessoras na lista.'); return ids.get(id); });
        }
        for (const task of share.tasks) validateWorkflow(share, task);
        return reply(201, await commit(share, actorFor(share, token), 'created', undefined, { taskCount: share.tasks.length }));
      });
    }
    const parts = url.pathname.split('/').filter(Boolean), id = parts[1];
    if (parts[0] !== 'shares' || !/^[\da-f-]{36}$/.test(id ?? '')) fail(404, 'Rota não encontrada.');
    let share = find(id), actor = actorFor(share, token);
    if (parts.length === 2 && req.method === 'GET') {
      if (url.searchParams.has('since') && Number(url.searchParams.get('since')) === share.revision) {
        await new Promise(resolve => {
          const finish = () => { clearTimeout(timer); changes.off(id, finish); res.off('close', finish); resolve(); };
          const timer = setTimeout(finish, 25000); changes.once(id, finish); res.once('close', finish);
          if (find(id).revision !== share.revision || res.destroyed) finish();
        });
        if (res.destroyed) return;
        share = find(id); actor = actorFor(share, token);
      }
      return reply(200, view(share, actor));
    }
    if (parts[2] === 'attachments' && /^attachment-[\da-f-]{36}$/.test(parts[3] ?? '') && parts.length === 4) {
      const attachment = share.tasks.flatMap(t => t.attachments).find(a => a.id === parts[3]); if (!attachment) fail(404, 'Anexo não pertence à lista.');
      const path = join(directory, 'shared-files', `${id}-${attachment.id}.enc`);
      if (req.method === 'GET') { try { return reply(200, decrypt(await readFile(path, 'utf8'))); } catch (e) { if (e.code === 'ENOENT') fail(404, 'O proprietário ainda não enviou este arquivo.'); throw e; } }
      if (req.method === 'PUT') {
        requireEdit(actor);
        if (typeof body?.base64 !== 'string' || body.base64.length > 7 * 1024 * 1024 || body.base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(body.base64)) fail(400, 'Arquivo inválido.');
        const bytes = Buffer.from(body.base64, 'base64'); if (bytes.length !== attachment.size || hash(bytes) !== attachment.sha256) fail(400, 'O arquivo não corresponde ao anexo.');
        await saveEncrypted(path, { base64: body.base64 }); return reply(200, { stored: true });
      }
    }
    return exclusive(async () => {
      share = clone(find(id)); actor = actorFor(share, token);
      if (parts[2] === 'invitations' && parts.length === 3 && req.method === 'POST') {
        requireOwner(actor);
        if (!text(body?.name, 80, true) || !['viewer', 'editor'].includes(body?.role) || (body.email && (!text(body.email, 254) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)))) fail(400, 'Convite inválido.');
        let server;
        try { server = new URL(body.server); } catch { fail(400, 'URL do servidor inválida.'); }
        if (server.username || server.password || server.hash || server.search || (server.protocol !== 'https:' && !(server.protocol === 'http:' && ['localhost', '127.0.0.1', '10.0.2.2'].includes(server.hostname)))) fail(400, 'URL do servidor inválida.');
        if (share.members.length >= 100) fail(400, 'Limite de cem convites por lista atingido.');
        const invitationToken = randomBytes(32).toString('hex');
        const member = { id: randomUUID(), name: body.name.trim(), role: body.role, email: body.email || undefined, tokenHash: hash(invitationToken), revoked: false };
        share.members.push(member); await commit(share, actor, 'invited', undefined, { memberId: member.id, name: member.name, role: member.role });
        let emailSent = false, deliveryError;
        // The link carries only this participant's scoped capability, never the vault token.
        const invitation = { server: server.href.replace(/\/$/, ''), shareId: id, token: invitationToken };
        if (body.email) {
          if (!sendInvitation || !publicAppUrl) deliveryError = 'SMTP/URL pública não configurados. Compartilhe o convite pelo link.';
          else {
            try { await sendInvitation({ to: body.email, name: member.name, title: share.title, link: `${publicAppUrl.split('#')[0]}#invite=${Buffer.from(JSON.stringify(invitation)).toString('base64url')}` }); emailSent = true; }
            catch { deliveryError = 'O e-mail não foi enviado. O convite permanece válido para compartilhar pelo link.'; }
          }
        }
        return reply(201, { invitation, memberId: member.id, emailSent, deliveryError });
      }
      if (parts[2] === 'members' && parts.length === 4 && req.method === 'PATCH') {
        requireOwner(actor); const member = share.members.find(m => m.id === parts[3]); if (!member) fail(404, 'Participante não encontrado.');
        if (!body || Object.keys(body).some(k => !['role', 'revoked'].includes(k)) || (body.role !== undefined && !['viewer', 'editor'].includes(body.role)) || (body.revoked !== undefined && typeof body.revoked !== 'boolean')) fail(400, 'Permissão inválida.');
        Object.assign(member, body); return reply(200, await commit(share, actor, 'permission_changed', undefined, { memberId: member.id, role: member.role, revoked: member.revoked }));
      }
      if (parts[2] === 'push' && parts.length === 3 && req.method === 'POST') {
        if (typeof body?.pushToken !== 'string' || !/^(ExponentPushToken|ExpoPushToken)\[[\w-]+\]$/.test(body.pushToken)) fail(400, 'Token de push inválido.');
        if (actor.id === 'owner') share.ownerPushToken = body.pushToken;
        else { const member = share.members.find(m => m.id === actor.id); if (member) member.pushToken = body.pushToken; }
        const next = [...shares.filter(s => s.id !== share.id), share];
        await saveEncrypted(join(directory, 'shares.enc'), next); shares = next;
        return reply(200, { registered: true });
      }
      requireEdit(actor); revision(req, share);
      if (parts[2] === 'tasks' && parts.length === 3 && req.method === 'POST') {
        if (share.tasks.length >= 200) fail(400, 'Limite de tarefas atingido.');
        const task = sharedTask(body); validateWorkflow(share, task); share.tasks.push(task); return reply(201, await commit(share, actor, 'task_created', task.id, { title: task.title }));
      }
      if (parts[2] === 'tasks' && parts.length === 4 && req.method === 'PATCH') {
        const index = share.tasks.findIndex(t => t.id === parts[3]); if (index < 0) fail(404, 'Tarefa não encontrada.');
        const previous = share.tasks[index], next = sharedTask(body, previous);
        validateWorkflow(share, next, previous);
        const details = Object.fromEntries(editable.filter(k => JSON.stringify(previous[k]) !== JSON.stringify(next[k])).map(k => [k, { before: previous[k], after: next[k] }]));
        share.tasks[index] = next; return reply(200, await commit(share, actor, next.status === 'done' && previous.status !== 'done' ? 'task_completed' : 'task_updated', next.id, details));
      }
      if (parts[2] === 'comments' && parts.length === 3 && req.method === 'POST') {
        if (!text(body?.text, 2000, true) || (body.taskId && !share.tasks.some(t => t.id === body.taskId))) fail(400, 'Comentário inválido.');
        const comment = { id: randomUUID(), taskId: body.taskId, text: body.text.trim(), actorId: actor.id, actorName: actor.name, at: new Date().toISOString() };
        share.comments.push(comment); return reply(201, await commit(share, actor, 'commented', body.taskId, { commentId: comment.id }));
      }
      return reply(404, { error: 'Rota não encontrada.' });
    });
  };
}
