import type { Recurrence } from '../entities/task';
import { formatToDateString } from '../../shared/utils/dateUtils';

// Calculate from the series anchor, never from completion/rescheduling time.
// Clamping February does not turn a series anchored on the 31st into a 28th series.
export function nextOccurrence(rule: Recurrence, after: string): string | undefined {
  const [y, m, d] = rule.anchorDate.split('-').map(Number);
  const anchor = new Date(0); anchor.setFullYear(y, m - 1, d); anchor.setHours(12, 0, 0, 0);
  const [afterYear, afterMonth, afterDay] = after.split('-').map(Number);
  const afterDate = new Date(0); afterDate.setFullYear(afterYear, afterMonth - 1, afterDay); afterDate.setHours(12, 0, 0, 0);
  const months = (afterYear - y) * 12 + afterMonth - m;
  const units = rule.frequency === 'yearly' ? months / 12 : rule.frequency === 'monthly' ? months : (afterDate.getTime() - anchor.getTime()) / 86400000 / (rule.frequency === 'weekly' ? 7 : 1);
  const start = Math.max(1, Math.floor(units / rule.interval) - 1);
  const excluded = new Set(rule.excludedDates);
  for (let n = start; n <= start + excluded.size + 5; n++) {
    const date = new Date(anchor);
    if (rule.frequency === 'monthly' || rule.frequency === 'yearly') {
      const months = n * rule.interval * (rule.frequency === 'yearly' ? 12 : 1);
      date.setDate(1); date.setMonth(m - 1 + months);
      const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
      date.setDate(Math.min(d, last));
    } else date.setDate(d + n * rule.interval * (rule.frequency === 'weekly' ? 7 : 1));
    const value = formatToDateString(date);
    if (date.getFullYear() > 9999 || (rule.until && value > rule.until)) return undefined;
    if (value > after && !excluded.has(value)) return value;
  }
  throw new Error('Não foi possível calcular a próxima ocorrência.');
}
