import type { Task } from '../entities/task';

export function blockers(task: Pick<Task, 'predecessorIds'>, tasks: Task[]): string[] {
  return (task.predecessorIds ?? []).filter(id => tasks.find(t => t.id === id)?.status !== 'done');
}
export function assertDependencyGraph(tasks: Task[]): void {
  const byId = new Map(tasks.map(t => [t.id, t]));
  const visited = new Set<string>(), active = new Set<string>();
  const visit = (id: string) => {
    if (active.has(id)) throw new Error('Dependências não podem conter ciclos.');
    if (visited.has(id)) return;
    const task = byId.get(id);
    if (!task) throw new Error('Predecessora inexistente. Remova o vínculo antes de excluir a tarefa.');
    active.add(id);
    for (const parent of task.predecessorIds ?? []) visit(parent);
    active.delete(id); visited.add(id);
  };
  tasks.forEach(t => visit(t.id));
}
export function assertCanStart(task: Task, tasks: Task[]): void {
  const pending = blockers(task, tasks);
  if (pending.length) throw new Error(`Conclua as predecessoras: ${pending.map(id => tasks.find(t => t.id === id)?.title ?? id).join(', ')}.`);
}
