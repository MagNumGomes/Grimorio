import { createServer } from 'node:http';
import { timingSafeEqual, createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createCollaboration } from './collaboration.mjs';
import nodemailer from 'nodemailer';

// One deployment is one private vault. The server never receives the backup password.
export async function createSyncServer({ directory, token, allowedOrigin = '', sendPush = defaultSendPush, sendInvitation, publicAppUrl = '' }) {
  if (!token || token.length < 32) throw new Error('GRIMORIO_TOKEN deve ter pelo menos 32 caracteres.');
  await mkdir(join(directory, 'backups'), { recursive: true });
  await mkdir(join(directory, 'blobs'), { recursive: true });
  const collaboration = await createCollaboration({ directory, ownerToken: token, publicAppUrl, sendInvitation, sendPush });
  const load = async (name, fallback) => { try { return JSON.parse(await readFile(join(directory, name), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return fallback; throw e; } };
  let state = await load('state.json', { revision: 0, document: null });
  let reminders = await load('reminders.json', []);
  let queue = Promise.resolve();
  const exclusive = fn => { const next = queue.then(fn); queue = next.catch(() => {}); return next; };
  const save = async (name, data) => { const temporary = join(directory, `${randomUUID()}.tmp`); await writeFile(temporary, JSON.stringify(data), { mode: 0o600 }); await rename(temporary, join(directory, name)); };
  const backup = async () => {
    if (!state.document) return;
    const date = new Date().toISOString().slice(0, 10);
    try { await writeFile(join(directory, 'backups', `${date}.json`), JSON.stringify(state.document), { flag: 'wx', mode: 0o600 }); }
    catch (e) { if (e.code !== 'EEXIST') throw e; }
  };
  const tick = async () => exclusive(async () => {
    await backup();
    const due = reminders.filter(r => r.at <= Date.now() && r.at > Date.now() - 86400000);
    for (const r of due) {
      try { await sendPush(r.token); reminders = reminders.filter(item => item.id !== r.id); }
      catch (e) { console.error('Falha de push:', e.message); }
    }
    reminders = reminders.filter(r => r.at > Date.now() - 86400000);
    await save('reminders.json', reminders);
  });
  const timer = setInterval(() => { void tick().catch(e => console.error('Falha de manutenção:', e.message)); }, 60000); timer.unref();
  const server = createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (origin && origin !== allowedOrigin) { res.writeHead(403); res.end(); return; }
    if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, If-Match');
    res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, PATCH, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    const url = new URL(req.url, 'http://localhost');
    const sharedRoute = url.pathname === '/shares' || url.pathname.startsWith('/shares/');
    const digest = value => createHash('sha256').update(value).digest();
    if (!sharedRoute && !timingSafeEqual(digest(req.headers.authorization ?? ''), digest(`Bearer ${token}`))) { res.writeHead(401); res.end(); return; }
    const reply = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    try {
      let body;
      if (['PUT', 'POST', 'PATCH'].includes(req.method)) {
        let length = 0; const chunks = [];
        for await (const chunk of req) { length += chunk.length; if (length > (url.pathname.startsWith('/blobs/') ? 16000000 : 12000000)) { reply(413, { error: 'Documento muito grande.' }); return; } chunks.push(chunk); }
        try { body = JSON.parse(Buffer.concat(chunks).toString()); } catch { reply(400, { error: 'JSON inválido.' }); return; }
      }
      if (sharedRoute) return await collaboration(req, res, url, body, reply);
      await exclusive(async () => {
        if (url.pathname === '/blobs' && req.method === 'GET') return reply(200, (await readdir(join(directory, 'blobs'))).filter(name => /^attachment-[\da-f-]{36}\.json$/.test(name)).map(name => name.slice(0, -5)));
        if (/^\/blobs\/attachment-[\da-f-]{36}$/.test(url.pathname)) {
          const file = `blobs/${url.pathname.split('/').at(-1)}.json`;
          if (req.method === 'GET') { const blob = await load(file, null); return reply(blob ? 200 : 404, blob); }
          if (req.method === 'PUT') {
            if (!validEnvelope(body)) return reply(400, { error: 'Anexo criptografado inválido.' });
            await save(file, body); return reply(200, { stored: true });
          }
        }
        if (req.url === '/state' && req.method === 'GET') return reply(200, state);
        if (req.url === '/state' && req.method === 'PUT') {
          if (req.headers['if-match'] !== String(state.revision)) return reply(409, { revision: state.revision });
          const d = body?.document;
          if (!validEnvelope(d)) return reply(400, { error: 'Envelope inválido.' });
          const next = { revision: state.revision + 1, document: d };
          await save('state.json', next); state = next; await backup(); return reply(200, { revision: state.revision });
        }
        if (req.url === '/backups' && req.method === 'GET') return reply(200, (await readdir(join(directory, 'backups'))).filter(n => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).map(n => n.slice(0, 10)).sort().reverse());
        if (/^\/backups\/\d{4}-\d{2}-\d{2}$/.test(req.url) && req.method === 'GET') {
          const data = await load(`backups/${req.url.split('/').at(-1)}.json`, null); return reply(data ? 200 : 404, data);
        }
        if (req.url === '/reminders' && req.method === 'POST') {
          if (typeof body?.token !== 'string' || !/^(ExponentPushToken|ExpoPushToken)\[[\w-]+\]$/.test(body.token) || !Array.isArray(body.alerts) || body.alerts.length > 500 || body.alerts.some(a => typeof a.id !== 'string' || a.id.length > 240 || !Number.isFinite(a.at) || a.at < Date.now() || a.at > Date.now() + 366 * 86400000)) return reply(400, { error: 'Lembretes inválidos.' });
          const next = [...reminders.filter(r => r.token !== body.token), ...body.alerts.map(a => ({ ...a, id: `${body.token}:${a.id}`, token: body.token }))];
          await save('reminders.json', next); reminders = next; return reply(200, { scheduled: body.alerts.length });
        }
        reply(404, { error: 'Rota inexistente.' });
      });
    } catch (e) { if (!e.status) console.error(e.message); if (!res.headersSent && !res.destroyed) reply(e.status ?? 500, { error: e.status ? e.message : 'Falha ao persistir os dados.' }); else res.end(); }
  });
  server.on('close', () => clearInterval(timer));
  return server;
}
function validEnvelope(d) { return d && d.version === 1 && /^[a-f0-9]{32}$/.test(d.salt) && /^[a-f0-9]{24}$/.test(d.nonce) && typeof d.ciphertext === 'string' && d.ciphertext.length >= 32 && d.ciphertext.length % 2 === 0 && /^[a-f0-9]+$/.test(d.ciphertext); }
export async function defaultSendPush(token, message = 'Um ritual está chegando ao prazo.') {
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.EXPO_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
  const response = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers, body: JSON.stringify({ to: token, title: 'Grimório', body: message, sound: 'default', channelId: 'rituals' }), signal: AbortSignal.timeout(15000) });
  const result = await response.json(); if (!response.ok || result.data?.status !== 'ok') throw new Error('O serviço de push rejeitou a notificação.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { process.loadEnvFile(); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const token = process.env.GRIMORIO_TOKEN;
  if (!token || token.length < 32) throw new Error('Defina GRIMORIO_TOKEN com pelo menos 32 caracteres no .env ou no ambiente.');
  if (process.env.SMTP_HOST && !process.env.SMTP_FROM) throw new Error('Defina SMTP_FROM para enviar convites por e-mail.');
  const mailer = process.env.SMTP_HOST ? nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: process.env.SMTP_SECURE === 'true', auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined, connectionTimeout: 10000, socketTimeout: 15000 }) : null;
  const host = process.env.HOST ?? '127.0.0.1';
  const port = Number(process.env.PORT ?? 3001);
  const server = await createSyncServer({ directory: resolve(process.env.GRIMORIO_DATA_DIR ?? './server-data'), token, allowedOrigin: process.env.GRIMORIO_ORIGIN, publicAppUrl: process.env.GRIMORIO_APP_URL, sendInvitation: mailer ? async ({ to, name, title, link }) => { await mailer.sendMail({ from: process.env.SMTP_FROM, to, subject: `Convite para ${title}`, text: `Olá, ${name}.\nVocê recebeu acesso à lista ${title} no Grimório.\nAbra o convite: ${link}\nEste link identifica seu acesso; não o encaminhe a outras pessoas.` }); } : undefined });
  server.listen(port, host, () => {
    console.log(`🏰 Servidor Grimório disponível em http://${host}:${port}`);
  });
}
