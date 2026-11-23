import type { CreateTaskDTO, TaskCategory, TaskPriority } from '../entities/task';
import { validateCreateTaskInput } from './taskValidation';

function csvRows(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else if (quoted || !cell) quoted = !quoted; else throw new Error('Aspas inválidas no CSV.'); }
    else if (c === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((c === '\n' || c === '\r') && !quoted) { row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; if (c === '\r' && text[i + 1] === '\n') i++; }
    else cell += c;
  }
  if (quoted) throw new Error('CSV contém aspas não fechadas.');
  row.push(cell); if (row.some(Boolean)) rows.push(row); return rows;
}
export function parseTaskImport(source: string, format: 'csv' | 'text'): { tasks: CreateTaskDTO[]; errors: string[] } {
  if (source.length > 1000000) throw new Error('Arquivo excede 1 MB de texto.');
  const rows = format === 'csv' ? csvRows(source.replace(/^\uFEFF/, '')) : source.split(/\r?\n/).filter(s => s.trim()).map(s => [s.trim()]);
  const headers = format === 'csv' ? (rows.shift() ?? []).map(h => h.trim()) : ['title'];
  if (!headers.includes('title') || new Set(headers).size !== headers.length || headers.some(h => !['title', 'description', 'dueDate', 'dueTime', 'priority', 'category', 'estimatedMinutes'].includes(h))) throw new Error('Cabeçalho inválido. Use title, description, dueDate, dueTime, priority, category, estimatedMinutes.');
  if (!rows.length || rows.length > 500) throw new Error('Informe entre 1 e 500 tarefas.');
  const tasks: CreateTaskDTO[] = [], errors: string[] = [];
  rows.forEach((row, i) => {
    if (row.length !== headers.length) { errors.push(`Registro ${i + 1}: número de colunas inválido.`); return; }
    const item = Object.fromEntries(headers.map((h, j) => [h, row[j].trim()]));
    const task: CreateTaskDTO = { title: item.title, description: item.description || '', dueDate: item.dueDate || undefined, dueTime: item.dueTime || undefined, priority: (item.priority || 'Média') as TaskPriority, category: (item.category || 'Outros') as TaskCategory, estimatedMinutes: item.estimatedMinutes ? Number(item.estimatedMinutes) : 30 };
    const result = validateCreateTaskInput(task);
    if (!result.isValid) errors.push(`Registro ${i + 1}: ${Object.values(result.errors).join(' ')}`); else tasks.push(task);
  });
  return { tasks, errors };
}
