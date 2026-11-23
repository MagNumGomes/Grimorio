import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Task, TaskStatus, Subtask } from '../../domain/entities/task';
import { PrioritizedTask } from '../../domain/services/prioritization';
import { formatDueDisplay, isTaskOverdue } from '../../shared/utils/dateUtils';
import { colors } from '../theme/colors';
import { PriorityScoreBadge } from './PriorityScoreBadge';
import { useColors, useThemeStyles } from '../theme/ThemeProvider';
import { FormattedNotes } from './ProductivityControls';
import { AttachmentItem } from './AttachmentFields';

interface TaskCardProps {
  readOnly?: boolean;
  onShare?: (task: Task) => void;
  onFocusFullScreen?: (task: Task) => void;
  projectName?: string;
  onToggleSubtask?: (id: string, subId: string) => void;
  onMove?: (id: string, status: TaskStatus) => void;
  task: Task;
  prioritizedTask?: PrioritizedTask;
  rank?: number;
  onToggleStatus: (id: string) => void;
  onEdit?: (task: Task) => void;
  onArchive?: (id: string) => void;
  onRestore?: (id: string) => void;
  onDelete?: (id: string) => void;
  isArchiveView?: boolean;
}

function getSubtaskDepth(subtask: Subtask, all: Subtask[]): number {
  let depth = 0;
  let current = subtask.parentId;
  const seen = new Set<string>([subtask.id]);
  while (current && !seen.has(current)) {
    seen.add(current);
    const parent = all.find(s => s.id === current);
    if (!parent) break;
    depth++;
    current = parent.parentId;
  }
  return depth;
}

export function TaskCard({
  readOnly = false, onShare, onFocusFullScreen,
  projectName,
  onToggleSubtask,
  onMove,
  task,
  prioritizedTask,
  rank,
  onToggleStatus,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
  isArchiveView = false,
}: TaskCardProps) {
  const styles = useThemeStyles(baseStyles);
  const colors = useColors();
  const [notesOpen, setNotesOpen] = useState(false);
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const isDone = task.status === 'done';
  const overdue = !isDone && isTaskOverdue(task.dueDate, task.dueTime);
  const dueDisplay = formatDueDisplay(task.dueDate, task.dueTime);

  const getPriorityStyle = () => {
    switch (task.priority) {
      case 'Alta':
        return styles.priorityHigh;
      case 'Média':
        return styles.priorityMedium;
      case 'Baixa':
        return styles.priorityLow;
    }
  };

  const getPriorityTextStyle = () => {
    switch (task.priority) {
      case 'Alta':
        return styles.priorityHighText;
      case 'Média':
        return styles.priorityMediumText;
      case 'Baixa':
        return styles.priorityLowText;
    }
  };

  const hasNotesOrComments = Boolean(task.notes || task.comments || (task.commentEntries && task.commentEntries.length > 0));

  return (
    <View style={[styles.card, overdue && styles.cardOverdue, isDone && styles.cardDone]}>
      {!!task.scheduledStart && <Text style={{ color: colors.muted, paddingBottom: 8 }}>Planejado: {new Date(task.scheduledStart).toLocaleString()} — {task.scheduledEnd ? new Date(task.scheduledEnd).toLocaleTimeString() : ''}</Text>}
      {!!task.predecessorIds?.length && <Text style={{ color: colors.muted, paddingBottom: 8 }}>{task.predecessorIds.length} predecessora(s) vinculada(s)</Text>}
      {!!task.relativePriority && <Text style={{ color: colors.muted, paddingBottom: 8 }}>Prioridade relativa: {task.relativePriority}</Text>}
      <View style={styles.mainRow}>
        {!isArchiveView && (
          <Pressable
            style={styles.checkTarget}
            onPress={() => onToggleStatus(task.id)}
            disabled={readOnly}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isDone, disabled: readOnly }}
            accessibilityLabel={`Marcar ${task.title} como ${isDone ? 'pendente' : 'concluída'}`}
          >
            <View style={[styles.checkbox, isDone && styles.checkboxDone]}>{isDone && <Text style={styles.checkmark}>✓</Text>}</View>
          </Pressable>
        )}

        <View style={styles.contentWrap}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, isDone && styles.titleDone]} numberOfLines={2}>
              {task.title}
            </Text>
          </View>

          {task.description ? (
            <Text style={[styles.description, isDone && styles.textMuted]} numberOfLines={2}>
              {task.description}
            </Text>
          ) : null}

          {/* Metadata Chips */}
          <View style={styles.metaChips}>
            {isDone && <View style={[styles.chip, { borderWidth: 1, borderColor: colors.sage }]}><Text style={styles.chipText}>{task.skipped ? '↻ Ocorrência pulada' : '✓ Selo · Concluída'}</Text></View>}
            {task.status === 'in_progress' && <View style={styles.chip}><Text style={styles.chipText}>Em andamento</Text></View>}
            <View style={styles.chip}>
              <Text style={styles.chipText}>{task.category}</Text>
            </View>

            <View style={[styles.chip, getPriorityStyle()]}>
              <Text style={[styles.chipText, getPriorityTextStyle()]}>{task.priority}</Text>
            </View>

            <View style={styles.chip}>
              <Text style={styles.chipText}>{task.estimatedMinutes} min</Text>
            </View>

            <View style={[styles.chip, overdue && styles.chipOverdue]}>
              <Text style={[styles.chipText, overdue && styles.chipOverdueText]}>
                {overdue ? 'Atrasado · ' : 'Prazo · '}
                {dueDisplay}
              </Text>
            </View>
          </View>

          {!!projectName && <Text style={styles.description}>◈ {projectName}</Text>}
          {!!task.folder && <Text style={styles.description}>Pasta: {task.folder}</Text>}
          {!!task.recurrence && <Text style={styles.description}>↻ Recorrente {task.skipped ? '· ocorrência pulada' : ''}</Text>}
          <View style={styles.metaChips}>{task.tags?.map(tag => <View key={tag.name} style={[styles.chip, { borderWidth: 2, borderColor: tag.color, backgroundColor: colors.cardPaper }]}><Text style={styles.chipText}>{tag.name}</Text></View>)}</View>
          {hasNotesOrComments && (
            <>
              <Pressable accessibilityRole="button" onPress={() => setNotesOpen(!notesOpen)}>
                <Text style={styles.actionText}>
                  {notesOpen ? '− Ocultar notas' : `+ Notas e comentários${task.commentEntries?.length ? ` (${task.commentEntries.length})` : ''}`}
                </Text>
              </Pressable>
              {notesOpen && (
                <View>
                  {!!task.notes && <FormattedNotes value={task.notes} />}
                  {task.commentEntries && task.commentEntries.length > 0 ? (
                    <View style={{ marginTop: 6 }}>
                      {task.commentEntries.map(c => (
                        <View key={c.id} style={{ paddingVertical: 4, borderTopWidth: 1, borderTopColor: colors.line }}>
                          <Text style={[styles.chipText, { color: colors.muted }]}>{c.author} · {new Date(c.createdAt).toLocaleString()}</Text>
                          <Text style={styles.description}>{c.text}</Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    !!task.comments && <Text style={styles.description}>{task.comments}</Text>
                  )}
                </View>
              )}
            </>
          )}
          {task.subtasks.length > 0 && (
            <View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Subtarefas de ${task.title}`} onPress={() => setExpanded(!expanded)}>
                <Text style={styles.actionText}>{expanded ? '−' : '+'} {task.subtasks.filter(s => s.completed).length} de {task.subtasks.length} subtarefas</Text>
              </Pressable>
              {expanded && task.subtasks.map(s => {
                const depth = getSubtaskDepth(s, task.subtasks);
                const subStatus = s.status ?? (s.completed ? 'done' : 'todo');
                const statusLabel = subStatus === 'done' ? 'Concluída' : subStatus === 'in_progress' ? 'Fazendo' : 'A fazer';
                return (
                  <Pressable
                    key={s.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: s.completed }}
                    accessibilityLabel={s.title}
                    disabled={isArchiveView || readOnly}
                    onPress={() => onToggleSubtask?.(task.id, s.id)}
                    style={[styles.actionButton, { marginLeft: depth * 16 }]}
                  >
                    <Text style={styles.description}>
                      {depth > 0 ? '↳ ' : ''}{s.completed ? '✓' : subStatus === 'in_progress' ? '◐' : '○'} {s.title}
                      {' '}
                      <Text style={{ fontSize: 11, color: colors.muted }}>
                        [{statusLabel}{s.dueDate ? ` · Prazo: ${s.dueDate}` : ''}]
                      </Text>
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {/* Prioritization suggestion badge */}
          {prioritizedTask && !isDone && !isArchiveView && (
            <PriorityScoreBadge prioritizedTask={prioritizedTask} rank={rank} />
          )}
        </View>
      </View>

      {!!task.attachments?.length && <View><Pressable accessibilityRole="button" onPress={() => setAttachmentsOpen(!attachmentsOpen)}><Text style={styles.actionText}>{attachmentsOpen ? '−' : '+'} Anexos ({task.attachments.length})</Text></Pressable>{attachmentsOpen && task.attachments.map(a => <AttachmentItem key={a.id} attachment={a} />)}</View>}
      {!isArchiveView && !readOnly && onMove && actionsOpen && (
        <View style={styles.metaChips}>
          {task.status !== 'todo' && <Pressable accessibilityRole="button" onPress={() => onMove(task.id, 'todo')}><Text style={styles.actionText}>‹ A Fazer</Text></Pressable>}
          {task.status !== 'in_progress' && <Pressable accessibilityRole="button" onPress={() => onMove(task.id, 'in_progress')}><Text style={styles.actionText}>{isDone ? '↺ Reabrir' : 'Iniciar ›'}</Text></Pressable>}
          {!isDone && <Pressable accessibilityRole="button" onPress={() => onMove(task.id, 'done')}><Text style={styles.actionText}>Concluir ✓</Text></Pressable>}
        </View>
      )}
      {/* Action Footer */}
      {(isArchiveView || !readOnly) && <View style={styles.actionFooter}>
        {isArchiveView ? (
          <View style={styles.archiveActions}>
            {onRestore && (
              <Pressable
                style={styles.actionButton}
                onPress={() => onRestore(task.id)}
                accessibilityRole="button"
                accessibilityLabel="Restaurar ritual"
              >
                <Text style={styles.actionText}>↺ Restaurar</Text>
              </Pressable>
            )}
            {onDelete && (
              <Pressable
                style={[styles.actionButton, styles.deleteButton]}
                onPress={() => onDelete(task.id)}
                accessibilityRole="button"
                accessibilityLabel="Excluir ritual do arquivo"
              >
                <Text style={styles.deleteText}>✕ Excluir</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <View style={styles.normalActions}>
            {onMove && !isDone && <Pressable accessibilityRole="button" style={styles.actionButton} onPress={() => onMove(task.id, task.status === 'todo' ? 'in_progress' : 'done')}><Text style={[styles.actionText, { color: colors.ink }]}>{task.status === 'todo' ? '▷ Iniciar' : '✓ Concluir'}</Text></Pressable>}
            {onEdit && (
              <Pressable
                style={styles.actionButton}
                onPress={() => onEdit(task)}
                accessibilityRole="button"
                accessibilityLabel="Editar ritual"
              >
                <Text style={styles.actionText}>✎ Editar</Text>
              </Pressable>
            )}
            {(onArchive || onShare || onMove || onFocusFullScreen) && <Pressable accessibilityRole="button" accessibilityLabel={`Mais ações para ${task.title}`} accessibilityState={{ expanded: actionsOpen }} style={styles.actionButton} onPress={() => setActionsOpen(!actionsOpen)}><Text style={styles.actionText}>{actionsOpen ? '− Menos' : '··· Mais'}</Text></Pressable>}
            {actionsOpen && onFocusFullScreen && <Pressable accessibilityRole="button" accessibilityLabel={`Ver ${task.title} em tela cheia`} style={styles.actionButton} onPress={() => onFocusFullScreen(task)}><Text style={styles.actionText}>⛶ Tela cheia</Text></Pressable>}
            {actionsOpen && onShare && <Pressable accessibilityRole="button" accessibilityLabel={`Compartilhar ${task.title}`} style={styles.actionButton} onPress={() => onShare(task)}><Text style={styles.actionText}>↗ Compartilhar</Text></Pressable>}
            {actionsOpen && onArchive && (
              <Pressable
                style={styles.actionButton}
                onPress={() => onArchive(task.id)}
                accessibilityRole="button"
                accessibilityLabel="Arquivar ritual"
              >
                <Text style={styles.actionText}>☷ Arquivar</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardPaper,
    borderWidth: 1,
    borderColor: colors.lineHighlight,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.plumLight,
    padding: 16,
    marginBottom: 12,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 1,
  },
  cardDone: {
    backgroundColor: '#f3ede1',
    borderLeftColor: colors.sage,
  },
  cardOverdue: { borderLeftWidth: 3, borderLeftColor: colors.crimson },
  checkTarget: { minWidth: 48, minHeight: 48, alignItems: 'flex-start', justifyContent: 'flex-start', paddingTop: 2 },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 10,
    borderWidth: 1.8,
    borderColor: colors.muted,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
    backgroundColor: colors.paper,
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  checkboxDone: {
    backgroundColor: colors.sage,
    borderColor: colors.sage,
  },
  checkmark: {
    color: '#ffffff',
    fontWeight: '900',
    fontSize: 13,
  },
  contentWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 24,
    flex: 1,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: colors.muted,
  },
  description: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
    opacity: 0.85,
  },
  textMuted: {
    color: colors.muted,
  },
  metaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  chip: {
    backgroundColor: '#ede6d8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  chipText: {
    fontSize: 12,
    color: colors.ink,
    fontWeight: '600',
  },
  chipOverdue: {
    backgroundColor: colors.crimsonLight,
    borderWidth: 1,
    borderColor: '#f2c6c6',
  },
  chipOverdueText: {
    color: colors.crimson,
    fontWeight: '700',
  },
  priorityHigh: {
    backgroundColor: '#fcebe6',
    borderWidth: 1,
    borderColor: '#f3c5b8',
  },
  priorityHighText: {
    color: '#a13b28',
    fontWeight: '800',
  },
  priorityMedium: {
    backgroundColor: '#fcf2dd',
    borderWidth: 1,
    borderColor: '#e8d4a7',
  },
  priorityMediumText: {
    color: '#936a19',
    fontWeight: '700',
  },
  priorityLow: {
    backgroundColor: '#eaf2ea',
    borderWidth: 1,
    borderColor: '#c6dcc5',
  },
  priorityLowText: {
    color: colors.sageDark,
    fontWeight: '700',
  },
  actionFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginTop: 10,
    paddingTop: 8,
  },
  normalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  archiveActions: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: 16,
  },
  actionButton: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    paddingVertical: 2,
    paddingHorizontal: 6,
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  actionText: {
    minHeight: 48,
    textAlignVertical: 'center',
    paddingVertical: 14,
    fontSize: 13,
    color: colors.muted,
    fontWeight: '600',
  },
  deleteButton: {},
  deleteText: {
    fontSize: 14,
    color: colors.crimson,
    fontWeight: '600',
  },
});
