import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretTaskText } from '../../src/domain/services/naturalLanguageCapture';
import { calendarDays, calendarTasks, shiftCalendar } from '../../src/domain/services/calendar';
import { attachmentMimeType, validateAttachments } from '../../src/domain/services/attachmentValidation';
import { validateSharedAccess, sharedTaskFields } from '../../src/domain/services/sharing';
import type { Task } from '../../src/domain/entities/task';

test('Portuguese capture proposes Friday, local time and reviewable subtasks', () => {
  const proposal = interpretTaskText('apresentar relatório na sexta às 14h', new Date(2026, 9, 19, 9));
  assert.equal(proposal.title, 'apresentar relatório');
  assert.equal(proposal.dueDate, '2026-10-23'); assert.equal(proposal.dueTime, '14:00');
  assert.equal(proposal.subtasks.length, 3); assert.deepEqual(proposal.warnings, []);
  assert.equal(proposal.original, 'apresentar relatório na sexta às 14h');
});

test('Capture handles same-day deadlines, next Friday, year rollover and leap dates', () => {
  assert.equal(interpretTaskText('Entregar sexta às 14h', new Date(2026, 9, 23, 9)).dueDate, '2026-10-23');
  assert.equal(interpretTaskText('Entregar sexta às 14h', new Date(2026, 9, 23, 15)).dueDate, '2026-10-30');
  assert.equal(interpretTaskText('Entregar próxima sexta', new Date(2026, 9, 23, 9)).dueDate, '2026-10-30');
  assert.equal(interpretTaskText('Ler depois de amanhã', new Date(2026, 11, 31)).dueDate, '2027-01-02');
  assert.equal(interpretTaskText('Ler em 3 dias', new Date(2026, 11, 31)).dueDate, '2027-01-03');
  assert.equal(interpretTaskText('Ler em 29/02/2028 às 9:30', new Date(2026, 0, 1)).dueDate, '2028-02-29');
  const invalid = interpretTaskText('Ler em 31/02/2026', new Date(2026, 0, 1));
  assert.equal(invalid.dueDate, undefined); assert.ok(invalid.warnings.some(w => w.includes('não existe')));
  const noDate = interpretTaskText('Estudar às 10 horas'); assert.equal(noDate.dueDate, undefined); assert.equal(noDate.dueTime, '10:00'); assert.ok(noDate.warnings.length);
  assert.throws(() => interpretTaskText('   '));
});

test('Calendar uses Monday weeks and clamps month navigation without losing leap days', () => {
  assert.deepEqual(calendarDays('2026-10-25', 'week'), ['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25']);
  const month = calendarDays('2028-02-29', 'month'); assert.equal(month.length, 42); assert.equal(new Set(month).size, 42); assert.ok(month.includes('2028-02-29'));
  assert.equal(shiftCalendar('2028-01-31', 'month', 1), '2028-02-29');
  assert.equal(shiftCalendar('2026-12-31', 'day', 1), '2027-01-01');
  assert.throws(() => calendarDays('2026-02-30', 'month'));
  const task = { id: 't', title: 'Tarefa', dueDate: '2026-10-19', status: 'done', archived: false } as Task;
  assert.deepEqual(calendarTasks([{ ...task, id: 'late', dueTime: '18:00' }, { ...task, id: 'archived', archived: true }, { ...task, id: 'early', dueTime: '09:00' }, { ...task, id: 'undated', dueDate: undefined }], '2026-10-19').map(t => t.id), ['early', 'late']);
});

test('Attachment and invitation validation reject unsupported formats and unsafe endpoints', () => {
  assert.equal(attachmentMimeType('tabela.XLSX', 'application/octet-stream'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  assert.equal(attachmentMimeType('voz.webm', 'audio/webm;codecs=opus'), 'audio/webm');
  assert.throws(() => attachmentMimeType('run.exe', 'application/octet-stream'));
  assert.ok(validateAttachments([null])); assert.equal(validateAttachments([]), undefined);
  const access = { server: 'https://example.com/', shareId: '12345678-1234-1234-1234-123456789abc', token: 'a'.repeat(64) };
  assert.equal(validateSharedAccess(access).server, 'https://example.com');
  assert.throws(() => validateSharedAccess({ ...access, server: 'http://example.com' }));
  assert.throws(() => validateSharedAccess({ ...access, server: 'https://user:password@example.com' }));
  const task = { title: 'Publicável', comments: 'Privado', goalId: 'goal', locationReminder: { latitude: 1 }, actualMinutes: 20 } as unknown as Task;
  assert.deepEqual(sharedTaskFields(task), { title: 'Publicável' });
});
