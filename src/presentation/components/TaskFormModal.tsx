import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MobileModal as Modal } from './MobileModal';
import { FormSection } from './FormSection';
import { DateTimeField } from './DateTimeField';
import {
  Task,
  TaskPriority,
  TaskCategory,
  TaskStatus,
  CreateTaskDTO,
  UpdateTaskDTO,
  Project,
  SubtaskInput,
  TaskDetails,
} from '../../domain/entities/task';
import type { Goal } from '../../domain/entities/productivity';
import { refineEstimateFromHistory } from '../../domain/services/productivity';
import { TaskDetailsFields } from './TaskDetailsFields';
import { Action, Choices, Field } from './ProductivityControls';
import { useColors, useThemeStyles } from '../theme/ThemeProvider';
import { AttachmentFields } from './AttachmentFields';
import type { Attachment } from '../../domain/entities/capture';
import {
  VALID_PRIORITIES,
  VALID_CATEGORIES,
  validateCreateTaskInput,
  validateUpdateTaskInput,
} from '../../domain/services/taskValidation';
import {
  getTodayDateString,
  formatToDateString,
} from '../../shared/utils/dateUtils';
import { colors } from '../theme/colors';
import { arcaneTitleFont } from '../theme/typography';

interface TaskFormModalProps {
  defaultAuthor?: string;
  initialValues?: CreateTaskDTO;
  shared?: boolean;
  goals?: Goal[];
  history?: Task[];
  onSaveTemplate?: (task: Task) => Promise<void>;
  onSkip?: (task: Task) => Promise<void>;
  projects?: Project[];
  initialProjectId?: string;
  visible: boolean;
  taskToEdit?: Task | null;
  onClose: () => void;
  onSubmit: (dto: CreateTaskDTO | UpdateTaskDTO) => Promise<void>;
}

const EFFORT_PRESETS = [15, 30, 45, 60, 90, 120];
const makeSubId = () => `subtask-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export function TaskFormModal({
  defaultAuthor,
  initialValues, shared = false,
  goals = [], history = [], onSaveTemplate, onSkip,
  projects = [],
  initialProjectId,
  visible,
  taskToEdit,
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const styles = useThemeStyles(baseStyles);
  const colors = useColors();
  const [details, setDetails] = useState<TaskDetails>(() => taskToEdit ? { notes: taskToEdit.notes, comments: taskToEdit.comments, commentEntries: taskToEdit.commentEntries, tags: taskToEdit.tags, energy: taskToEdit.energy, context: taskToEdit.context, important: taskToEdit.important, urgent: taskToEdit.urgent, folder: taskToEdit.folder, projectIds: taskToEdit.projectIds, recurrence: taskToEdit.recurrence, reminderMinutes: taskToEdit.reminderMinutes, locationReminder: taskToEdit.locationReminder, actualMinutes: taskToEdit.actualMinutes, difficulty: taskToEdit.difficulty, goalId: taskToEdit.goalId } : {});
  const isEditing = Boolean(taskToEdit);
  const [attachments, setAttachments] = useState<Attachment[]>(taskToEdit?.attachments ?? initialValues?.attachments ?? []);
  const [captureBusy, setCaptureBusy] = useState(false);

  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [subtasks, setSubtasks] = useState<SubtaskInput[]>([]);
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [subtaskDueDate, setSubtaskDueDate] = useState('');
  const [subtaskParentId, setSubtaskParentId] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Média');
  const [category, setCategory] = useState<TaskCategory>('Estudos');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(30);
  const [customEffort, setCustomEffort] = useState('');
  const [isCustomEffort, setIsCustomEffort] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setAttachments(taskToEdit?.attachments ?? initialValues?.attachments ?? []);
    setDetails(taskToEdit ? { predecessorIds: taskToEdit.predecessorIds, earliestDate: taskToEdit.earliestDate, relativePriority: taskToEdit.relativePriority, delayReason: taskToEdit.delayReason, notes: taskToEdit.notes, comments: taskToEdit.comments, commentEntries: taskToEdit.commentEntries, tags: taskToEdit.tags, energy: taskToEdit.energy, context: taskToEdit.context, important: taskToEdit.important, urgent: taskToEdit.urgent, folder: taskToEdit.folder, projectIds: taskToEdit.projectIds, recurrence: taskToEdit.recurrence, reminderMinutes: taskToEdit.reminderMinutes, locationReminder: taskToEdit.locationReminder, actualMinutes: taskToEdit.actualMinutes, difficulty: taskToEdit.difficulty, goalId: taskToEdit.goalId } : {});
    setProjectId(taskToEdit?.projectId ?? initialProjectId ?? null);
    setSubtasks(
      taskToEdit?.subtasks.map(s => ({ ...s, id: s.id ?? makeSubId() })) ??
      (initialValues?.subtasks ?? []).map(s => ({ ...s, id: s.id ?? makeSubId() }))
    );
    setSubtaskTitle('');
    setSubtaskDueDate('');
    setSubtaskParentId('');
    if (taskToEdit) {
      setTitle(taskToEdit.title);
      setDescription(taskToEdit.description || '');
      setDueDate(taskToEdit.dueDate || '');
      setDueTime(taskToEdit.dueTime || '');
      setPriority(taskToEdit.priority);
      setCategory(taskToEdit.category);
      setEstimatedMinutes(taskToEdit.estimatedMinutes);
      if (EFFORT_PRESETS.includes(taskToEdit.estimatedMinutes)) {
        setIsCustomEffort(false);
        setCustomEffort('');
      } else {
        setIsCustomEffort(true);
        setCustomEffort(String(taskToEdit.estimatedMinutes));
      }
    } else {
      const initCat = initialValues?.category ?? 'Estudos';
      const initPrio = initialValues?.priority ?? 'Média';
      const refined = refineEstimateFromHistory(history, initCat, initPrio, initialValues?.estimatedMinutes ?? 30);
      const defaultMins = initialValues?.estimatedMinutes ?? refined.suggestedMinutes;
      setTitle(initialValues?.title ?? '');
      setDescription(initialValues?.description ?? '');
      setDueDate(initialValues?.dueDate ?? getTodayDateString());
      setDueTime(initialValues?.dueTime ?? '18:00');
      setPriority(initPrio);
      setCategory(initCat);
      setEstimatedMinutes(defaultMins);
      if (EFFORT_PRESETS.includes(defaultMins)) {
        setIsCustomEffort(false);
        setCustomEffort('');
      } else {
        setIsCustomEffort(true);
        setCustomEffort(String(defaultMins));
      }
    }
    setErrors({});
    setGeneralError(null);
  }, [taskToEdit, visible, initialProjectId, initialValues]);

  const setQuickDate = (daysAhead: number | null) => {
    if (daysAhead === null) {
      setDueDate('');
      setDueTime('');
      return;
    }
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    setDueDate(formatToDateString(d));
    if (errors.dueDate) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.dueDate;
        return next;
      });
    }
  };

  const handleEffortSelect = (minutes: number) => {
    setIsCustomEffort(false);
    setEstimatedMinutes(minutes);
    setCustomEffort('');
    if (errors.estimatedMinutes) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.estimatedMinutes;
        return next;
      });
    }
  };

  const handleCustomEffortChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    setCustomEffort(cleaned);
    const parsed = parseInt(cleaned, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setEstimatedMinutes(parsed);
      if (errors.estimatedMinutes) {
        setErrors((prev) => {
          const next = { ...prev };
          delete next.estimatedMinutes;
          return next;
        });
      }
    }
  };

  const refinedSuggestion = refineEstimateFromHistory(history, category, priority, 30);

  const cycleSubtaskStatus = (current?: TaskStatus, completed?: boolean): { status: TaskStatus; completed: boolean } => {
    const st = current ?? (completed ? 'done' : 'todo');
    const next: TaskStatus = st === 'todo' ? 'in_progress' : st === 'in_progress' ? 'done' : 'todo';
    return { status: next, completed: next === 'done' };
  };

  const handleSubmit = async () => {
    setGeneralError(null);
    if (captureBusy) { setGeneralError('Finalize a gravação ou o anexo antes de salvar.'); return; }

    const minutes = isCustomEffort ? parseInt(customEffort, 10) : estimatedMinutes;

    const finalSubtasks: SubtaskInput[] = subtaskTitle.trim()
      ? [
          ...subtasks,
          {
            id: makeSubId(),
            title: subtaskTitle.trim(),
            completed: false,
            status: 'todo',
            dueDate: subtaskDueDate.trim() || undefined,
            parentId: subtaskParentId || undefined,
          },
        ]
      : subtasks;

    const payload: CreateTaskDTO | UpdateTaskDTO = {
      ...details,
      attachments,
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate.trim(),
      dueTime: dueTime.trim(),
      projectId: projectId ?? (isEditing ? null : undefined),
      subtasks: finalSubtasks,
      priority,
      category,
      estimatedMinutes: minutes,
    };

    const validation = isEditing
      ? validateUpdateTaskInput(payload)
      : validateCreateTaskInput(payload as CreateTaskDTO);

    if (!validation.isValid) {
      setErrors(validation.errors);
      setGeneralError(Object.values(validation.errors).join('\n'));
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit(payload);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar o ritual.';
      setGeneralError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.overlay}>
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetEyebrow}>
                  {isEditing ? 'SEU GRIMÓRIO' : 'UM NOVO PASSO'}
                </Text>
                <Text style={styles.sheetTitle}>
                  {isEditing ? 'Editar tarefa · Ritual' : 'Nova tarefa · Ritual'}
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar formulário" disabled={submitting} onPress={onClose} style={styles.closePressable}>
                <Text style={styles.closeIcon}>✕</Text>
              </Pressable>
            </View>

            {generalError ? (
              <View style={styles.errorBanner}>
                <Text accessibilityRole="alert" style={styles.errorBannerText}>{generalError}</Text>
              </View>
            ) : null}

            {visible && <ScrollView
              style={styles.formScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Título do Ritual <Text style={styles.requiredMark}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, errors.title && styles.inputError]}
                  value={title}
                  onChangeText={(val) => {
                    setTitle(val);
                    if (errors.title) {
                      setErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.title;
                        return copy;
                      });
                    }
                  }}
                  accessibilityLabel="Título do ritual"
                  placeholder="O que você quer realizar?"
                  placeholderTextColor={colors.muted}
                  maxLength={120}
                />
                {errors.title ? (
                  <Text style={styles.fieldErrorText}>{errors.title}</Text>
                ) : null}
              </View>

              <FormSection title="Descrição" description="Detalhes e anotações sobre o ritual" initiallyOpen={!!taskToEdit?.description || !!initialValues?.description}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Descrição ou Anotações (opcional)</Text>
                <TextInput
                  style={[styles.input, styles.inputMultiline]}
                  accessibilityLabel="Descrição do ritual"
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Detalhes adicionais, requisitos ou materiais necessários..."
                  placeholderTextColor={colors.muted}
                  multiline
                  numberOfLines={3}
                  maxLength={500}
                />
                {errors.description ? (
                  <Text style={styles.fieldErrorText}>{errors.description}</Text>
                ) : null}
              </View>
              </FormSection>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Nível de Prioridade <Text style={styles.requiredMark}>*</Text>
                </Text>
                <View style={styles.priorityRow}>
                  {VALID_PRIORITIES.map((p) => {
                    const isSelected = priority === p;
                    return (
                      <Pressable
                        key={p}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: isSelected }}
                        style={[
                          styles.priorityPill,
                          isSelected && styles.priorityPillActive,
                          isSelected && p === 'Alta' && styles.priorityAlta,
                          isSelected && p === 'Média' && styles.priorityMedia,
                          isSelected && p === 'Baixa' && styles.priorityBaixa,
                        ]}
                        onPress={() => setPriority(p)}
                      >
                        <Text
                          style={[
                            styles.priorityPillText,
                            isSelected && styles.priorityPillTextActive,
                          ]}
                        >
                          {p}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {errors.priority ? (
                  <Text style={styles.fieldErrorText}>{errors.priority}</Text>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Círculo / Categoria <Text style={styles.requiredMark}>*</Text>
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                  {VALID_CATEGORIES.map((cat) => {
                    const isSelected = category === cat;
                    return (
                      <Pressable
                        key={cat}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: isSelected }}
                        style={[
                          styles.categoryPill,
                          isSelected && styles.categoryPillActive,
                        ]}
                        onPress={() => setCategory(cat)}
                      >
                        <Text
                          style={[
                            styles.categoryPillText,
                            isSelected && styles.categoryPillTextActive,
                          ]}
                        >
                          {cat}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Prazo e Horário</Text>

                <View style={styles.quickDateRow}>
                  <Pressable
                    style={[
                      styles.quickDateChip,
                      dueDate === getTodayDateString() && styles.quickDateChipActive,
                    ]}
                    onPress={() => setQuickDate(0)}
                  >
                    <Text
                      style={[
                        styles.quickDateChipText,
                        dueDate === getTodayDateString() && styles.quickDateChipTextActive,
                      ]}
                    >
                      Hoje
                    </Text>
                  </Pressable>
                  <Pressable style={styles.quickDateChip} onPress={() => setQuickDate(1)}>
                    <Text style={styles.quickDateChipText}>Amanhã</Text>
                  </Pressable>
                  <Pressable style={styles.quickDateChip} onPress={() => setQuickDate(3)}>
                    <Text style={styles.quickDateChipText}>+3 dias</Text>
                  </Pressable>
                  <Pressable style={styles.quickDateChip} onPress={() => setQuickDate(7)}>
                    <Text style={styles.quickDateChipText}>+1 sem</Text>
                  </Pressable>
                  <Pressable style={styles.quickDateChip} onPress={() => setQuickDate(null)}>
                    <Text style={styles.quickDateChipText}>Sem data</Text>
                  </Pressable>
                </View>

                <View style={styles.dateTimeRow}>
                  <View style={styles.dateCol}>
                    <Text style={styles.subLabel}>Data</Text>
                    <DateTimeField label="Data do prazo"
                      value={dueDate}
                      onChange={(val) => {
                        setDueDate(val);
                        if (errors.dueDate) {
                          setErrors((prev) => {
                            const copy = { ...prev };
                            delete copy.dueDate;
                            return copy;
                          });
                        }
                      }}
                    />
                    {errors.dueDate ? (
                      <Text style={styles.fieldErrorText}>{errors.dueDate}</Text>
                    ) : null}
                  </View>

                  <View style={styles.timeCol}>
                    <Text style={styles.subLabel}>Horário</Text>
                    <DateTimeField label="Horário do prazo" mode="time"
                      value={dueTime}
                      onChange={(val) => {
                        setDueTime(val);
                        if (errors.dueTime) {
                          setErrors((prev) => {
                            const copy = { ...prev };
                            delete copy.dueTime;
                            return copy;
                          });
                        }
                      }}
                    />
                    {errors.dueTime ? (
                      <Text style={styles.fieldErrorText}>{errors.dueTime}</Text>
                    ) : null}
                  </View>
                </View>
              </View>

              <FormSection title="Projeto e passos" description={`${subtasks.length} subtarefas · status e prazos próprios`} initiallyOpen={!!initialValues?.subtasks?.length}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Projeto</Text>
                <View style={styles.effortRow}>
                  {[{ id: '', name: 'Sem projeto' }, ...projects].map(project => (
                    <Pressable key={project.id} accessibilityRole="button" onPress={() => setProjectId(project.id || null)} style={[styles.effortPill, (projectId ?? '') === project.id && styles.effortPillActive]}>
                      <Text style={[styles.effortPillText, (projectId ?? '') === project.id && styles.effortPillTextActive]}>{project.name}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Subtarefas e Checklist</Text>
                {subtasks.map((subtask, index) => {
                  const st = subtask.status ?? (subtask.completed ? 'done' : 'todo');
                  const parentSub = subtask.parentId ? subtasks.find(s => s.id === subtask.parentId) : undefined;
                  return (
                    <View key={subtask.id ?? `new-${index}`} style={{ marginBottom: 10, paddingLeft: parentSub ? 14 : 0, borderLeftWidth: parentSub ? 2 : 0, borderLeftColor: colors.line }}>
                      {parentSub && <Text style={styles.subLabel}>↳ Subtarefa de: {parentSub.title}</Text>}
                      <View style={styles.dateTimeRow}>
                        <Pressable
                          style={styles.smallControl}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: !!subtask.completed }}
                          accessibilityLabel={`Alternar status de ${subtask.title}`}
                          onPress={() =>
                            setSubtasks(items =>
                              items.map((s, i) => (i === index ? { ...s, ...cycleSubtaskStatus(s.status, s.completed) } : s))
                            )
                          }
                        >
                          <Text style={styles.label}>{st === 'done' ? '✓' : st === 'in_progress' ? '◐' : '○'}</Text>
                        </Pressable>
                        <TextInput
                          accessibilityLabel={`Título da subtarefa ${index + 1}`}
                          style={[styles.input, { flex: 1 }]}
                          maxLength={120}
                          value={subtask.title}
                          onChangeText={value => setSubtasks(items => items.map((s, i) => (i === index ? { ...s, title: value } : s)))}
                        />
                        <Pressable
                          style={styles.smallControl}
                          accessibilityRole="button"
                          accessibilityLabel={`Remover ${subtask.title}`}
                          onPress={() => {
                            const removedId = subtask.id;
                            setSubtasks(items => items.filter((s, i) => i !== index && (!removedId || s.parentId !== removedId)));
                          }}
                        >
                          <Text style={styles.label}>×</Text>
                        </Pressable>
                      </View>
                      <View style={[styles.dateTimeRow, { marginTop: 4, alignItems: 'center' }]}>
                        <View style={{ flex: 1 }}>
                          <DateTimeField
                            label={`Prazo de ${subtask.title}`}
                            allowClear
                            value={subtask.dueDate ?? ''}
                            onChange={val => setSubtasks(items => items.map((s, i) => (i === index ? { ...s, dueDate: val || undefined } : s)))}
                          />
                        </View>
                        <Text style={styles.subLabel}>
                          Status: {st === 'done' ? 'Concluído' : st === 'in_progress' ? 'Fazendo' : 'A fazer'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
                <TextInput accessibilityLabel="Nova subtarefa" placeholder="Nova subtarefa" placeholderTextColor={colors.muted} value={subtaskTitle} maxLength={120} style={styles.input} onChangeText={setSubtaskTitle} />
                <View style={{ marginTop: 8 }}>
                  <Text style={styles.subLabel}>Prazo da nova subtarefa (opcional)</Text>
                  <DateTimeField label="Prazo da subtarefa" value={subtaskDueDate} onChange={setSubtaskDueDate} allowClear />
                </View>
                {subtasks.length > 0 && (
                  <View style={{ marginTop: 8 }}>
                    <Choices
                      label="Aninhar dentro de outra subtarefa (opcional)"
                      value={subtaskParentId}
                      options={[['', 'Nível raiz (principal)'], ...subtasks.filter(s => s.id).map(s => [s.id!, s.title] as const)]}
                      onChange={setSubtaskParentId}
                    />
                  </View>
                )}
                <Pressable
                  style={{ minHeight: 48, justifyContent: 'center' }}
                  accessibilityRole="button"
                  disabled={!subtaskTitle.trim()}
                  onPress={() => {
                    setSubtasks(items => [
                      ...items,
                      {
                        id: makeSubId(),
                        title: subtaskTitle.trim(),
                        completed: false,
                        status: 'todo',
                        dueDate: subtaskDueDate.trim() || undefined,
                        parentId: subtaskParentId || undefined,
                      },
                    ]);
                    setSubtaskTitle('');
                    setSubtaskDueDate('');
                    setSubtaskParentId('');
                  }}
                >
                  <Text style={styles.label}>+ Adicionar subtarefa</Text>
                </Pressable>
                {errors.subtasks && <Text style={styles.fieldErrorText}>{errors.subtasks}</Text>}
              </View>
              </FormSection>
              <FormSection title="Tempo estimado" description={`${estimatedMinutes} minutos planejados`}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Esforço Estimado (minutos) <Text style={styles.requiredMark}>*</Text>
                </Text>
                {refinedSuggestion.sampleCount > 0 && (
                  <View style={{ marginBottom: 10 }}>
                    <Text style={styles.subLabel}>✦ {refinedSuggestion.explanation}</Text>
                    {refinedSuggestion.suggestedMinutes !== estimatedMinutes && (
                      <Action
                        label={`Aplicar estimativa refinada (${refinedSuggestion.suggestedMinutes} min)`}
                        onPress={() => {
                          if (EFFORT_PRESETS.includes(refinedSuggestion.suggestedMinutes)) {
                            handleEffortSelect(refinedSuggestion.suggestedMinutes);
                          } else {
                            setIsCustomEffort(true);
                            handleCustomEffortChange(String(refinedSuggestion.suggestedMinutes));
                          }
                        }}
                      />
                    )}
                  </View>
                )}
                <View style={styles.effortRow}>
                  {EFFORT_PRESETS.map((mins) => {
                    const isSelected = !isCustomEffort && estimatedMinutes === mins;
                    return (
                      <Pressable
                        key={mins}
                        style={[
                          styles.effortPill,
                          isSelected && styles.effortPillActive,
                        ]}
                        onPress={() => handleEffortSelect(mins)}
                      >
                        <Text
                          style={[
                            styles.effortPillText,
                            isSelected && styles.effortPillTextActive,
                          ]}
                        >
                          {mins}m
                        </Text>
                      </Pressable>
                    );
                  })}
                  <Pressable
                    style={[styles.effortPill, isCustomEffort && styles.effortPillActive]}
                    onPress={() => setIsCustomEffort(true)}
                  >
                    <Text
                      style={[
                        styles.effortPillText,
                        isCustomEffort && styles.effortPillTextActive,
                      ]}
                    >
                      Outro
                    </Text>
                  </Pressable>
                </View>

                {isCustomEffort && (
                  <View style={styles.customEffortWrap}>
                    <TextInput
                      style={[styles.input, errors.estimatedMinutes && styles.inputError]}
                      value={customEffort}
                      onChangeText={handleCustomEffortChange}
                      placeholder="Ex.: 45"
                      placeholderTextColor={colors.muted}
                      keyboardType="numeric"
                      maxLength={4}
                    />
                    <Text style={styles.customEffortSuffix}>minutos</Text>
                  </View>
                )}
                {errors.estimatedMinutes ? (
                  <Text style={styles.fieldErrorText}>{errors.estimatedMinutes}</Text>
                ) : null}
              </View>
              </FormSection>
              {shared ? <Field label="Notas compartilhadas" multiline value={details.notes ?? ''} onChange={notes => setDetails(previous => ({ ...previous, notes }))} /> : <TaskDetailsFields key={`${taskToEdit?.id ?? 'new'}:${visible}`} defaultAuthor={defaultAuthor} value={details} onChange={setDetails} dueDate={dueDate} projects={projects} goals={goals} history={history} task={{ ...taskToEdit, ...details, id: taskToEdit?.id ?? 'draft', title, description, dueDate, dueTime, estimatedMinutes, priority, category, status: taskToEdit?.status ?? 'todo', archived: false, createdAt: taskToEdit?.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString(), subtasks: taskToEdit?.subtasks ?? [] }} />}
              <FormSection title="Arquivos e notas de voz" description={captureBusy ? 'Gravação ou importação em andamento' : `${attachments.length} anexos · imagens, documentos e áudio`} initiallyOpen={!!attachments.length}>
                <AttachmentFields attachments={attachments} onChange={setAttachments} onBusyChange={setCaptureBusy} />
              </FormSection>
              {taskToEdit && onSaveTemplate && <Action label="Salvar versão gravada como modelo" onPress={() => { void onSaveTemplate(taskToEdit).then(() => setGeneralError('Modelo salvo.')).catch(e => setGeneralError(e.message)); }} />}
              {taskToEdit?.recurrence && taskToEdit.status !== 'done' && onSkip && <Action label="Pular esta ocorrência" onPress={() => { void onSkip(taskToEdit).then(onClose).catch(e => setGeneralError(e.message)); }} />}
            </ScrollView>}

            <View style={styles.sheetActions}>
              <Pressable
                onPress={onClose}
                style={styles.cancelBtn}
                disabled={submitting || captureBusy}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmit}
                style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
                disabled={submitting || captureBusy}
              >
                <Text style={styles.submitBtnText}>
                  {submitting
                    ? 'Salvando…'
                    : isEditing
                    ? 'Salvar alterações'
                    : 'Criar ritual'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const baseStyles = StyleSheet.create({
  smallControl: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center' },
  keyboardContainer: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  sheetContainer: {
    flex: 1,
    backgroundColor: colors.paper,
    padding: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  sheetEyebrow: {
    color: colors.gold,
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  sheetTitle: {
    color: colors.ink,
    fontSize: 24,
    fontFamily: arcaneTitleFont,
  },
  closePressable: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.line,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  closeIcon: {
    fontSize: 14,
    color: colors.ink,
    fontWeight: '700',
  },
  errorBanner: {
    backgroundColor: colors.crimsonLight,
    borderLeftWidth: 3,
    borderLeftColor: colors.crimson,
    padding: 10,
    borderRadius: 6,
    marginBottom: 12,
  },
  errorBannerText: {
    color: colors.crimson,
    fontSize: 12,
    fontWeight: '600',
  },
  formScroll: {
    flex: 1,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 6,
  },
  subLabel: {
    fontSize: 13,
    color: colors.muted,
    marginBottom: 4,
    fontWeight: '600',
  },
  requiredMark: {
    color: colors.crimson,
  },
  input: {
    minHeight: 48,
    backgroundColor: colors.cardPaper,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.ink,
  },
  inputMultiline: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: colors.crimson,
    backgroundColor: '#fff4f4',
  },
  fieldErrorText: {
    color: colors.crimson,
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityPill: {
    minHeight: 48,
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cardPaper,
    alignItems: 'center',
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  priorityPillActive: {
    borderColor: colors.plum,
    borderWidth: 1.5,
  },
  priorityAlta: {
    backgroundColor: '#faebe6',
    borderColor: '#a13b28',
  },
  priorityMedia: {
    backgroundColor: '#fbf3de',
    borderColor: '#936a19',
  },
  priorityBaixa: {
    backgroundColor: '#ebf4eb',
    borderColor: colors.sageDark,
  },
  priorityPillText: {
    fontSize: 14,
    color: colors.muted,
    fontWeight: '700',
  },
  priorityPillTextActive: {
    color: colors.ink,
    fontWeight: '900',
  },
  categoryScroll: {
    flexDirection: 'row',
  },
  categoryPill: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cardPaper,
    marginRight: 8,
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  categoryPillActive: {
    backgroundColor: colors.plum,
    borderColor: colors.plum,
  },
  categoryPillText: {
    fontSize: 14,
    color: colors.ink,
    fontWeight: '600',
  },
  categoryPillTextActive: {
    color: colors.goldLight,
    fontWeight: '800',
  },
  quickDateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  quickDateChip: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#ede6d8',
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  quickDateChipActive: {
    backgroundColor: colors.gold,
  },
  quickDateChipText: {
    fontSize: 13,
    color: colors.ink,
    fontWeight: '600',
  },
  quickDateChipTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dateCol: {
    flex: 3,
  },
  timeCol: {
    flex: 2,
  },
  effortRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  effortPill: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cardPaper,
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  effortPillActive: {
    backgroundColor: colors.plum,
    borderColor: colors.plum,
  },
  effortPillText: {
    fontSize: 14,
    color: colors.ink,
    fontWeight: '600',
  },
  effortPillTextActive: {
    color: colors.goldLight,
    fontWeight: '800',
  },
  customEffortWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  customEffortSuffix: {
    fontSize: 12,
    color: colors.muted,
  },
  sheetActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  cancelBtn: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 12,
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  cancelBtnText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    minHeight: 48,
    justifyContent: 'center',
    backgroundColor: colors.plum,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: colors.goldLight,
    fontWeight: '800',
    fontSize: 13,
  },
});
