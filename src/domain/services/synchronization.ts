import type { Snapshot, SyncConflict } from '../entities/productivity';

export const collections = ['tasks', 'projects', 'templates', 'sessions', 'goals'] as const;
const stamp = (record: { updatedAt?: string; createdAt?: string }) => record.updatedAt ?? record.createdAt ?? '';
const canonical = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  return JSON.stringify(value);
};
export function mergeSnapshots(local: Snapshot, remote: Snapshot): { state: Snapshot; conflicts: SyncConflict[] } {
  const state = JSON.parse(JSON.stringify(local)) as Snapshot;
  const conflicts: SyncConflict[] = [];
  const completions = new Map((local.completionHistory ?? []).map(r => [r.id, r]));
  for (const incoming of remote.completionHistory ?? []) {
    const current = completions.get(incoming.id);
    if (!current || incoming.updatedAt > current.updatedAt || (incoming.updatedAt === current.updatedAt && canonical(incoming) > canonical(current))) completions.set(incoming.id, incoming);
  }
  state.completionHistory = [...completions.values()].sort((a, b) => a.id.localeCompare(b.id));
  for (const [key, time] of Object.entries(remote.tombstones)) state.tombstones[key] = [state.tombstones[key] ?? '', time].sort().at(-1)!;
  for (const collection of collections) {
    const records = new Map(local[collection].map(e => [e.id, e]));
    for (const incoming of remote[collection]) {
      const current = records.get(incoming.id);
      if (!current) records.set(incoming.id, incoming);
      else if (canonical(current) !== canonical(incoming)) {
        const winner = stamp(current) > stamp(incoming) || (stamp(current) === stamp(incoming) && canonical(current) > canonical(incoming)) ? current : incoming;
        records.set(incoming.id, winner);
        conflicts.push({ id: `${collection}:${incoming.id}:${stamp(current)}:${stamp(incoming)}`, collection, entityId: incoming.id, local: current, remote: incoming, resolvedAt: new Date().toISOString() });
      }
    }
    const values = [...records.values()].filter(e => (state.tombstones[`${collection}:${e.id}`] ?? '') < stamp(e));
    // Each collection is merged independently, preserving its record type.
    (state as unknown as Record<string, unknown>)[collection] = values;
  }
  if (remote.preferences.updatedAt > local.preferences.updatedAt || (remote.preferences.updatedAt === local.preferences.updatedAt && canonical(remote.preferences) > canonical(local.preferences))) state.preferences = remote.preferences;
  const projectIds = new Set(state.projects.map(p => p.id));
  const goalIds = new Set(state.goals.map(g => g.id));
  state.tasks.forEach(t => {
    if (t.projectId && !projectIds.has(t.projectId)) delete t.projectId;
    if (t.projectIds) t.projectIds = t.projectIds.filter(id => projectIds.has(id));
    if (t.goalId && !goalIds.has(t.goalId)) t.goalId = null;
  });
  state.goals.forEach(g => { if (g.parentId && !goalIds.has(g.parentId)) delete g.parentId; });
  // Concurrent moves of a goal can introduce a cycle. Break it deterministically.
  [...state.goals].sort((a, b) => a.id.localeCompare(b.id)).forEach(g => {
    const seen = new Set([g.id]); let parent = g.parentId;
    while (parent) { if (seen.has(parent)) { delete g.parentId; break; } seen.add(parent); parent = state.goals.find(p => p.id === parent)?.parentId; }
  });
  return { state, conflicts };
}
