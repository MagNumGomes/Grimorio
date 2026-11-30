import { useEffect, useState } from 'react';
import { View, ScrollView, Text, Platform } from 'react-native';
import { MobileModal as Modal, ModalHeader } from './MobileModal';
import type { Task, CreateTaskDTO, UpdateTaskDTO } from '../../domain/entities/task';
import type { SharedAccess, ShareSummary } from '../../domain/entities/sharing';
import { parseSharedList } from '../../domain/services/sharing';
import { createSharedList, createSharedTask, downloadSharedAttachments, forgetInvitation, invitationLink, ownedShares, ownerConnection, parseInvitation, readSharedList, registerSharedPushToken, rememberInvitation, savedInvitations, shareInvitationLink, sharingRequest, updateSharedTask, uploadSharedAttachments } from '../../infrastructure/sharing/sharingService';
import { useSharedList } from '../hooks/useSharedList';
import { useColors } from '../theme/ThemeProvider';
import { Action, Choices, Field } from './ProductivityControls';
import { TaskCard } from './TaskCard';
import { TaskCalendar } from './TaskCalendar';
import { TaskFormModal } from './TaskFormModal';
import { requestNotifications } from '../../infrastructure/device/reminders';
import { FormSection } from './FormSection';

export function SharingModal({ tasks, selectedIds, initialInvitation = '', defaultOwnerName, onClose }: { tasks: Task[]; selectedIds: string[]; initialInvitation?: string; defaultOwnerName?: string; onClose: () => void }) {
  const c = useColors(); const [access, setAccess] = useState<SharedAccess | null>(null); const shared = useSharedList(access);
  const [owned, setOwned] = useState<ShareSummary[]>([]), [joined, setJoined] = useState<SharedAccess[]>([]);
  const [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [configured, setConfigured] = useState(false);
  const [title, setTitle] = useState('Lista compartilhada'), [ownerName, setOwnerName] = useState(defaultOwnerName?.trim() || 'Proprietário');
  const [selected, setSelected] = useState(selectedIds); const [link, setLink] = useState(initialInvitation), [generatedLink, setGeneratedLink] = useState('');
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [role, setRole] = useState<'viewer' | 'editor'>('viewer');
  const [comment, setComment] = useState(''), [commentTaskId, setCommentTaskId] = useState(''); const [showCalendar, setShowCalendar] = useState(false);
  const [edit, setEdit] = useState<{ task: Task | null; revision: number; initialValues?: CreateTaskDTO } | null>(null);
  const [historyCount, setHistoryCount] = useState(30);
  const [workflowTaskId, setWorkflowTaskId] = useState('');
  const list = shared.list; const canEdit = !!list && list.currentMember.role !== 'viewer' && shared.online;
  const workflowTask = list?.tasks.find(t => t.id === workflowTaskId);
  const refreshLists = async () => { setConfigured(!!await ownerConnection()); setOwned(await ownedShares()); setJoined(await savedInvitations()); };
  useEffect(() => { void refreshLists().catch(e => setMessage(e.message)); }, []);
  const run = async (operation: () => Promise<unknown>, success = '') => { setBusy(true); setMessage(''); try { await operation(); if (success) setMessage(success); } catch (e) { setMessage(e instanceof Error ? e.message : 'Falha de compartilhamento.'); } finally { setBusy(false); } };
  useEffect(() => {
    if (!access || !list || !shared.online) return; let active = true;
    void downloadSharedAttachments(access, list).catch(e => { if (active) setMessage(`Anexos: ${e.message}`); });
    return () => { active = false; };
  }, [access?.shareId, list?.revision, shared.online]);
  const change = async (id: string, dto: UpdateTaskDTO) => { if (!access || !list) return; const next = await updateSharedTask(access, list.revision, id, dto); shared.accept(next); };
  const renderTask = (task: Task) => <TaskCard task={task} readOnly={!canEdit} onToggleStatus={() => void run(() => change(task.id, { status: task.status === 'done' ? 'todo' : 'done' }))} onMove={canEdit ? (id, status) => void run(() => change(id, { status })) : undefined} onToggleSubtask={canEdit ? (id, subId) => void run(() => change(id, { subtasks: task.subtasks.map(s => s.id === subId ? { ...s, completed: !s.completed } : s) })) : undefined} onEdit={canEdit ? task => setEdit({ task, revision: list!.revision }) : undefined} />;
  const heading = (value: string) => <Text style={{ color: c.ink, fontSize: 19, fontWeight: '700', marginVertical: 14 }}>{value}</Text>;
  return <Modal visible animationType="slide" onRequestClose={onClose}><ModalHeader title="Listas e convites" onClose={onClose} /><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, backgroundColor: c.paper, flexGrow: 1, width: '100%' }}>
    {!!message && <Text accessibilityRole="alert" style={{ color: c.ink, padding: 12, backgroundColor: c.line, marginBottom: 12 }}>{message}</Text>}
    {!access && <>
      <Field label="Link de convite recebido" value={link} onChange={setLink} />
      <Action label={busy ? 'Aguarde…' : 'Abrir convite'} disabled={busy || !link.trim()} onPress={() => void run(async () => { const next = parseInvitation(link); const result = await readSharedList(next); await rememberInvitation(next); setAccess(next); shared.accept(result); setJoined(await savedInvitations()); if (Platform.OS === 'web') window.history.replaceState(null, '', window.location.pathname); })} />
      {heading('Listas acessíveis')}
      <Action label="Atualizar listas" disabled={busy} onPress={() => void run(refreshLists)} />
      {!owned.length && !joined.length && <Text style={{ color: c.muted, marginVertical: 12 }}>Nenhuma lista salva neste dispositivo. Cole um convite acima ou crie uma lista abaixo.</Text>}
      {owned.map(s => <Action key={s.id} label={`◈ ${s.title}`} onPress={() => void run(async () => { const owner = await ownerConnection(); if (!owner) throw new Error('Conecte o servidor em Nuvem.'); setAccess({ ...owner, shareId: s.id }); })} />)}
      {joined.map(s => <View key={`${s.server}:${s.shareId}`}><Action label={`Convite · ${s.shareId.slice(0, 8)}`} onPress={() => setAccess(s)} /><Action label="Esquecer este convite" onPress={() => void run(async () => { await forgetInvitation(s); setJoined(await savedInvitations()); })} /></View>)}
      {heading('Compartilhar tarefas ou uma lista')}
      <Text style={{ color: c.muted, marginBottom: 14 }}>As tarefas selecionadas serão copiadas para uma lista colaborativa. As próximas alterações nessa lista são compartilhadas em tempo real; os originais do cofre pessoal continuam independentes. Nome, descrição, notas, prazo, checklist e anexos serão publicados.</Text>
      {!configured && <Text style={{ color: c.ink }}>Para criar uma lista, configure seu servidor em Foco → Nuvem. Para aceitar um convite, basta o link recebido.</Text>}
      <Field label="Nome da lista compartilhada" value={title} onChange={setTitle} /><Field label="Seu nome no histórico" value={ownerName} onChange={setOwnerName} />
      {tasks.filter(t => !t.archived).map(t => <Action key={t.id} label={`${selected.includes(t.id) ? '✓' : '○'} ${t.title}`} selected={selected.includes(t.id)} onPress={() => setSelected(ids => ids.includes(t.id) ? ids.filter(id => id !== t.id) : [...ids, t.id])} />)}
      <Action label="Criar lista com tarefas selecionadas" disabled={busy || !configured || !selected.length} onPress={() => void run(async () => { const result = await createSharedList(title, ownerName, tasks.filter(t => selected.includes(t.id))); setAccess(result.access); shared.accept(result.list); if (result.attachmentError) setMessage(result.attachmentError); await refreshLists(); })} />
    </>}
    {access && <>
      <Action label="← Minhas listas e convites" onPress={() => { setAccess(null); setGeneratedLink(''); void refreshLists().catch(e => setMessage(e.message)); }} />
      {!!shared.error && <Text accessibilityRole="alert" style={{ color: c.crimson }}>{shared.error}</Text>}
      {list && <>
        {heading(list.title)}<Text style={{ color: c.ink, marginBottom: 12 }}>{list.currentMember.name} · {{ owner: 'Proprietário', editor: 'Edição', viewer: 'Somente leitura' }[list.currentMember.role]} · {shared.online ? 'Atualização em tempo real conectada' : 'Cópia local — edição indisponível'}</Text>
        {!!list.notifications?.length && <>{heading('Suas notificações de atribuição')}{list.notifications.slice(-20).reverse().map(n => <Text key={n.id} accessibilityRole="alert" style={{ color: c.ink, padding: 8 }}>{n.text} · {new Date(n.at).toLocaleString()}</Text>)}</>}
        {canEdit && <FormSection title="Dependências e responsáveis" description="Escolha uma tarefa para gerenciar sua equipe">
          <Choices label="Tarefa a configurar" value={workflowTaskId} options={ [['', 'Selecione uma tarefa'], ...list.tasks.map(t => [t.id, t.title] as const)] } onChange={setWorkflowTaskId} />
          {workflowTask && <View style={{ paddingVertical: 10 }}>
            <Text style={{ color: c.ink, fontWeight: '700' }}>Concluir antes de {workflowTask.title}:</Text>
            {list.tasks.filter(t => t.id !== workflowTask.id).map(parent => <Action key={parent.id} label={parent.title} selected={workflowTask.predecessorIds?.includes(parent.id)} disabled={busy} onPress={() => void run(() => change(workflowTask.id, { predecessorIds: workflowTask.predecessorIds?.includes(parent.id) ? workflowTask.predecessorIds.filter(id => id !== parent.id) : [...workflowTask.predecessorIds ?? [], parent.id] }))} />)}
            {!workflowTask.subtasks.length && <Text style={{ color: c.muted, marginVertical: 12 }}>Adicione subtarefas na edição para atribuir responsáveis.</Text>}
            {workflowTask.subtasks.map(sub => <Choices key={sub.id} label={`Responsável: ${sub.title}`} value={sub.assigneeId ?? ''} options={ [['', 'Sem responsável'], ['owner', 'Proprietário'], ...list.members.filter(m => !m.revoked && m.role === 'editor').map(m => [m.id, m.name] as const)] } onChange={assigneeId => { if (!busy) void run(() => change(workflowTask.id, { subtasks: workflowTask.subtasks.map(s => s.id === sub.id ? { ...s, assigneeId } : s) })); }} />)}
          </View>}
        </FormSection>}
        <Action label={showCalendar ? 'Ver lista de tarefas' : 'Ver calendário compartilhado'} onPress={() => setShowCalendar(!showCalendar)} />
        <Action label="Ativar avisos de atribuição neste dispositivo" disabled={busy} onPress={() => void run(async () => { await requestNotifications(); const pushed = await registerSharedPushToken(access); setMessage(pushed ? 'Avisos locais e push em segundo plano ativados para atribuições.' : 'Avisos locais ativados. Registre também o push FCM em Foco → Preferências para receber com o app fechado.'); })} />
        {canEdit && <Action label="+ Tarefa compartilhada" onPress={() => setEdit({ task: null, revision: list.revision })} />}
        {showCalendar ? <TaskCalendar tasks={list.tasks} renderTask={renderTask} onCreate={canEdit ? date => setEdit({ task: null, revision: list.revision, initialValues: { title: '', priority: 'Média', category: 'Outros', estimatedMinutes: 30, dueDate: date } }) : undefined} /> : list.tasks.map(task => <View key={task.id}>{renderTask(task)}</View>)}
        <Action label="Baixar anexos desta lista" disabled={busy || !shared.online} onPress={() => void run(() => downloadSharedAttachments(access, list), 'Anexos disponíveis neste dispositivo.')} />
        {canEdit && <Action label="Reenviar anexos locais pendentes" disabled={busy} onPress={() => void run(() => uploadSharedAttachments(access, list), 'Anexos enviados.')} />}
        {list.currentMember.role === 'owner' && <>
          {heading('Convidar participantes')}
          <Field label="Nome do participante" value={name} onChange={setName} /><Field label="E-mail (opcional; envio via SMTP do servidor)" value={email} onChange={setEmail} />
          <Choices label="Permissão do convite" value={role} options={ [['viewer', 'Visualização'], ['editor', 'Editar e concluir']] } onChange={setRole} />
          <Action label="Gerar convite / enviar e-mail" disabled={busy || !shared.online} onPress={() => void run(async () => {
            const result = await sharingRequest(access, `/shares/${access.shareId}/invitations`, { method: 'POST', body: JSON.stringify({ name, email: email || undefined, role, server: access.server }) }) as { invitation: SharedAccess; emailSent: boolean; deliveryError?: string };
            setGeneratedLink(invitationLink(result.invitation)); setMessage(result.deliveryError ?? (result.emailSent ? 'Convite enviado por e-mail.' : 'Convite criado. Compartilhe o link com o participante.'));
          })} />
          {!!generatedLink && <><Field label="Link do convite individual" value={generatedLink} onChange={() => {}} /><Action label="Copiar / compartilhar convite" onPress={() => void run(() => shareInvitationLink(generatedLink), 'Convite compartilhado ou copiado.')} /></>}
          {list.members.map(member => <View key={member.id} style={{ borderTopWidth: 1, borderColor: c.line, paddingVertical: 10 }}><Text style={{ color: c.ink }}>{member.name} · {member.email ?? ''} · {member.revoked ? 'Revogado' : member.role === 'editor' ? 'Edição' : 'Leitura'}</Text>
            <Action label={member.role === 'editor' ? 'Alterar para leitura' : 'Permitir edição'} disabled={busy || !shared.online} onPress={() => void run(async () => shared.accept(parseSharedList(await sharingRequest(access, `/shares/${access.shareId}/members/${member.id}`, { method: 'PATCH', body: JSON.stringify({ role: member.role === 'editor' ? 'viewer' : 'editor' }) }))))} />
            <Action label={member.revoked ? 'Restaurar acesso' : 'Revogar acesso'} disabled={busy || !shared.online} onPress={() => void run(async () => shared.accept(parseSharedList(await sharingRequest(access, `/shares/${access.shareId}/members/${member.id}`, { method: 'PATCH', body: JSON.stringify({ revoked: !member.revoked }) }))))} />
          </View>)}
        </>}
        {heading('Comentários da lista')}
        <Choices label="Tarefa dos comentários" value={commentTaskId} options={ [['', 'Lista inteira'], ...list.tasks.map(t => [t.id, t.title] as const)] } onChange={setCommentTaskId} />
        {!list.comments.some(comment => (comment.taskId ?? '') === commentTaskId) && <Text style={{ color: c.muted, marginVertical: 12 }}>Nenhum comentário nesta seleção.</Text>}
        {list.comments.filter(comment => (comment.taskId ?? '') === commentTaskId).map(comment => <View key={comment.id} style={{ backgroundColor: c.cardPaper, padding: 12, marginBottom: 8 }}><Text style={{ color: c.goldDark }}>{comment.actorName} · {new Date(comment.at).toLocaleString()}</Text><Text style={{ color: c.ink }}>{comment.text}</Text></View>)}
        {canEdit && <><Field label="Novo comentário" value={comment} multiline onChange={setComment} /><Action label="Publicar comentário" disabled={busy} onPress={() => void run(async () => { shared.accept(parseSharedList(await sharingRequest(access, `/shares/${access.shareId}/comments`, { method: 'POST', headers: { 'If-Match': String(list.revision) }, body: JSON.stringify({ text: comment, taskId: commentTaskId || undefined }) }))); setComment(''); })} /></>}
        {heading('Histórico de alterações')}
        {list.history.slice().reverse().slice(0, historyCount).map(event => <View key={event.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line }}><Text style={{ color: c.ink }}>{event.actorName} · {new Date(event.at).toLocaleString()} · {({ created: 'Lista criada', invited: 'Convite criado', permission_changed: 'Permissão alterada', task_created: 'Tarefa criada', task_updated: 'Tarefa editada', task_completed: 'Tarefa concluída', commented: 'Comentário publicado' } as Record<string, string>)[event.action] ?? event.action}</Text><Text selectable style={{ color: c.muted, fontSize: 12 }}>{JSON.stringify(event.details)}</Text></View>)}
        {list.history.length > historyCount && <Action label="Ver mais alterações" onPress={() => setHistoryCount(count => count + 30)} />}
      </>}
    </>}
    {edit && access && <TaskFormModal visible shared taskToEdit={edit.task} initialValues={edit.initialValues} onClose={() => setEdit(null)} onSubmit={async dto => {
      const next = edit.task ? await updateSharedTask(access, edit.revision, edit.task.id, dto) : await createSharedTask(access, edit.revision, dto as CreateTaskDTO);
      shared.accept(next);
      try { await uploadSharedAttachments(access, next); setMessage('Tarefa compartilhada salva.'); } catch (e) { setMessage(`Tarefa salva, mas há anexos pendentes: ${(e as Error).message}. Use “Reenviar anexos locais pendentes”.`); }
    }} />}
  </ScrollView></Modal>;
}
