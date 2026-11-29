import { useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, Text, View, useWindowDimensions } from 'react-native';
import type { Task, TaskStatus } from '../../domain/entities/task';
import { useColors } from '../theme/ThemeProvider';

const columns: { status: TaskStatus; title: string }[] = [{ status: 'todo', title: 'A fazer' }, { status: 'in_progress', title: 'Em andamento' }, { status: 'done', title: 'Concluído' }];
export function KanbanBoard({ tasks, renderTask, onMove, onDragging }: { tasks: Task[]; renderTask: (task: Task) => ReactNode; onMove: (id: string, status: TaskStatus) => void; onDragging: (dragging: boolean) => void }) {
  const c = useColors(), { width } = useWindowDimensions();
  const [column, setColumn] = useState<TaskStatus>('todo'), [dragging, setDragging] = useState<string>();
  const targets = useRef(new Map<TaskStatus, View>());
  const bounds = useRef(new Map<TaskStatus, { x: number; y: number; w: number; h: number }>());
  const start = (id: string) => {
    bounds.current.clear(); setDragging(id); onDragging(true);
    targets.current.forEach((view, status) => view.measureInWindow((x, y, w, h) => bounds.current.set(status, { x, y, w, h })));
  };
  const drop = (task: Task, x: number, y: number) => {
    setDragging(undefined); onDragging(false);
    for (const [status, b] of bounds.current) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h && status !== task.status) { onMove(task.id, status); break; }
  };
  return <View>
    <Text style={{ color: c.muted, marginVertical: 10 }}>Arraste pela alça ⠿ e solte no cabeçalho de destino. Os botões do cartão também movem a tarefa.</Text>
    <View style={{ flexDirection: 'row', gap: 6 }}>{columns.map(item => <View key={item.status} ref={view => { if (view) targets.current.set(item.status, view); else targets.current.delete(item.status); }} collapsable={false} style={{ flex: 1 }}>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: column === item.status }} onPress={() => setColumn(item.status)} style={{ minHeight: 64, padding: 8, justifyContent: 'center', backgroundColor: dragging ? c.gold : column === item.status ? c.plum : c.line, borderRadius: 10 }}><Text style={{ color: !dragging && column === item.status ? c.goldLight : c.ink, textAlign: 'center' }}>{item.title} ({tasks.filter(t => t.status === item.status).length})</Text></Pressable>
    </View>)}</View>
    <View style={{ flexDirection: 'row', gap: 10 }}>{columns.filter(item => width >= 900 || column === item.status).map(item => <View key={item.status} style={{ flex: 1, paddingTop: 12 }}>
      {tasks.filter(t => t.status === item.status).map(task => <DraggableCard key={task.id} task={task} onStart={() => start(task.id)} onDrop={(x, y) => drop(task, x, y)}>{renderTask(task)}</DraggableCard>)}
      {!tasks.some(t => t.status === item.status) && <Text style={{ color: c.muted, padding: 16 }}>Nenhum ritual nesta coluna.</Text>}
    </View>)}</View>
  </View>;
}
function DraggableCard({ task, children, onStart, onDrop }: { task: Task; children: ReactNode; onStart: () => void; onDrop: (x: number, y: number) => void }) {
  const c = useColors(); const [offset, setOffset] = useState({ x: 0, y: 0 });
  const callbacks = useRef({ onStart, onDrop }); callbacks.current = { onStart, onDrop };
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => callbacks.current.onStart(),
    onPanResponderMove: (_, g) => setOffset({ x: g.dx, y: g.dy }),
    onPanResponderRelease: (_, g) => { setOffset({ x: 0, y: 0 }); callbacks.current.onDrop(g.moveX, g.moveY); },
    onPanResponderTerminate: () => { setOffset({ x: 0, y: 0 }); callbacks.current.onDrop(-1, -1); },
  }), []);
  return <View style={{ transform: [{ translateX: offset.x }, { translateY: offset.y }], zIndex: offset.x || offset.y ? 100 : 0 }}>
    <View {...responder.panHandlers} accessibilityLabel={`Alça para arrastar ${task.title}`} style={{ padding: 12, minHeight: 48, backgroundColor: c.line }}><Text style={{ color: c.ink }}>⠿ Arrastar {task.title}</Text></View>
    {children}
  </View>;
}
