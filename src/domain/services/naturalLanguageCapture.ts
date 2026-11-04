import type { CaptureProposal } from '../entities/capture';
import { formatToDateString } from '../../shared/utils/dateUtils';
import { isValidDateFormat, isValidTimeFormat } from './taskValidation';

const normalized = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const days = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
function subtasksFor(text: string): string[] {
  const plain = normalized(text);
  if (/relatorio|apresenta|seminario/.test(plain)) return ['Reunir informações e referências', 'Preparar o conteúdo', 'Revisar e ensaiar a apresentação'];
  if (/estud|revisar|prova|ler|leitura/.test(plain)) return ['Separar o material', 'Estudar os tópicos principais', 'Revisar e registrar dúvidas'];
  if (/reuniao|reunir/.test(plain)) return ['Definir a pauta', 'Preparar os materiais', 'Registrar decisões e próximos passos'];
  if (/comprar|compra|mercado/.test(plain)) return ['Preparar a lista', 'Conferir orçamento e disponibilidade', 'Realizar a compra'];
  return ['Preparar o necessário', 'Executar a atividade', 'Conferir o resultado'];
}
// Local calendar time, deterministic suggestions; the caller always presents a review.
export function interpretTaskText(input: string, reference = new Date()): CaptureProposal {
  const original = input.trim();
  if (!original || original.length > 2000) throw new Error('Descreva a tarefa em até 2000 caracteres.');
  const plain = normalized(original), warnings: string[] = [];
  let date: Date | undefined, dueTime: string | undefined;
  const matched: Array<[number, number]> = [];
  const mark = (match: RegExpMatchArray) => matched.push([match.index!, match.index! + match[0].length]);
  const time = plain.match(/\b(?:as\s+)?([01]?\d|2[0-3])(?:h([0-5]\d)?|:([0-5]\d))\b/);
  const spokenTime = !time ? plain.match(/\bas\s+([01]?\d|2[0-3])(?:\s+horas)?\b/) : null;
  if (time) { dueTime = `${time[1].padStart(2, '0')}:${(time[2] ?? time[3] ?? '00').padStart(2, '0')}`; mark(time); }
  else if (spokenTime) { dueTime = `${spokenTime[1].padStart(2, '0')}:00`; mark(spokenTime); }
  const explicit = plain.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{4})?)\b/);
  if (explicit) {
    let value = explicit[1];
    if (value.includes('/')) { const [day, month, year] = value.split('/'); value = `${year ?? reference.getFullYear()}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`; }
    if (isValidDateFormat(value)) { const [y, m, d] = value.split('-').map(Number); date = new Date(0); date.setFullYear(y, m - 1, d); date.setHours(12, 0, 0, 0); mark(explicit); }
    else warnings.push('A data informada não existe. Corrija-a antes de salvar.');
  } else {
    const relative = plain.match(/\b(depois de amanha|amanha|hoje|em\s+(\d+)\s+dias?)\b/);
    const weekday = plain.match(/\b(?:(proxima?|nesta|nessa|na|no)\s+)?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?\b/);
    if (relative) {
      const offset = relative[1] === 'hoje' ? 0 : relative[1] === 'amanha' ? 1 : relative[1] === 'depois de amanha' ? 2 : Number(relative[2]);
      if (offset <= 3650) { date = new Date(reference); date.setDate(date.getDate() + offset); mark(relative); }
      else warnings.push('O intervalo informado é muito longo. Confira a data.');
    } else if (weekday) {
      date = new Date(reference); const target = days.indexOf(weekday[2]);
      let offset = (target - reference.getDay() + 7) % 7;
      if (offset === 0 && (weekday[1]?.startsWith('proxim') || (dueTime && dueTime <= `${String(reference.getHours()).padStart(2, '0')}:${String(reference.getMinutes()).padStart(2, '0')}`))) offset = 7;
      date.setDate(date.getDate() + offset); mark(weekday);
    }
  }
  if (dueTime && !date) warnings.push('Horário reconhecido sem dia: escolha a data no formulário.');
  let title = original;
  for (const [start, end] of matched.sort((a, b) => b[0] - a[0])) title = title.slice(0, start) + title.slice(end);
  title = title.replace(/\s+/g, ' ').replace(/(?:\s+(?:na|no|em|para|as|às))?[\s,.!?]*$/i, '').trim();
  if (!title) title = original;
  if (title.length > 120) warnings.push('O título excede 120 caracteres; ajuste-o no formulário.');
  const dueDate = date ? formatToDateString(date) : undefined;
  if (dueDate && dueDate < formatToDateString(reference)) warnings.push('A data indicada está no passado.');
  return { original, title, dueDate, dueTime: dueTime && isValidTimeFormat(dueTime) ? dueTime : undefined, subtasks: subtasksFor(title), warnings, explanation: dueDate ? `Prazo proposto: ${dueDate}${dueTime ? ` às ${dueTime}` : ''}. Dias da semana usam a próxima ocorrência, incluindo hoje quando o horário ainda não passou.` : 'Nenhuma data reconhecida. Você pode defini-la na revisão.' };
}
