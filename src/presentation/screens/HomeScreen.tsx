import { useState, useEffect, useMemo, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, Text, StyleSheet, Pressable, FlatList, ActivityIndicator, ScrollView, TextInput, Keyboard, PanResponder } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Task, TaskStatus, CreateTaskDTO, UpdateTaskDTO, Project } from '../../domain/entities/task';
import { calculateProjectProgress, getAllCategoriesProgress } from '../../domain/services/projectService';
import { useTasks } from '../hooks/useTasks';
import { TaskCard } from '../components/TaskCard';
import { TaskFormModal } from '../components/TaskFormModal';
import { ProjectModal } from '../components/ProjectModal';
import { FilterBar } from '../components/FilterBar';
import { EmptyState } from '../components/EmptyState';
import { ArchivedTasksModal } from '../components/ArchivedTasksModal';
import { getHeaderDateBr, getTodayDateString } from '../../shared/utils/dateUtils';
import { colors } from '../theme/colors';
import { ThemeProvider, useColors, useThemeStyles, useNightMode } from '../theme/ThemeProvider';
import { ProductivityModal } from '../components/ProductivityModal';
import { CompletionModal } from '../components/CompletionModal';
import { Action, Field, ProgressRing } from '../components/ProductivityControls';
import { DateTimeField } from '../components/DateTimeField';
import { isSampleTask, taskRepository } from '../../infrastructure/repositories/taskRepository';
import { achievements, arcaneTitleForLevel, completionReward, sessionMinutes, XP_PER_LEVEL } from '../../domain/services/productivity';
import * as Linking from 'expo-linking';
import { CaptureModal } from '../components/CaptureModal';
import { SharingModal } from '../components/SharingModal';
import { TaskCalendar } from '../components/TaskCalendar';
import { MobileModal, ModalHeader } from '../components/MobileModal';
import { InsightsModal } from '../components/InsightsModal';
import { KanbanBoard } from '../components/KanbanBoard';
import { ArcaneJourney } from '../components/ArcaneJourney';
import { ArcaneSigil } from '../components/ArcaneSigil';
import { arcaneTitleFont } from '../theme/typography';
import { ArcaneGuide, ArcaneHeading } from '../components/ArcaneLanguage';
import { WelcomeOnboardingModal } from '../components/WelcomeOnboardingModal';

export default function HomeScreen() {
  const data = useTasks();
  return <SafeAreaProvider><ThemeProvider preferences={data.preferences}><HomeContent data={data} /></ThemeProvider></SafeAreaProvider>;
}
function HomeContent({ data }: { data: ReturnType<typeof useTasks> }) {
  const styles = useThemeStyles(baseStyles);
  const colors = useColors();
  const night = useNightMode();
  const [moreOpen, setMoreOpen] = useState(false);
  const [onboardingManualOpen, setOnboardingManualOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [kanbanDragging, setKanbanDragging] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const [view, setView] = useState<'list' | 'kanban' | 'projects' | 'matrix' | 'calendar'>('list');
  const [captureOpen, setCaptureOpen] = useState(false);
  const [sharing, setSharing] = useState<{ selectedIds: string[]; invitation?: string } | null>(null);
  const [initialValues, setInitialValues] = useState<CreateTaskDTO>();
  useEffect(() => {
    const receive = ({ url }: { url: string }) => {
      if (url.includes('#invite=')) {
        setSharing({ selectedIds: [], invitation: url });
      } else if (url.startsWith('grimorio://capture')) {
        if (url.includes('quick=1')) {
          const title = `Tarefa rápida · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
          void data.createTask({ title, dueDate: getTodayDateString(), priority: 'Média', category: 'Outros', estimatedMinutes: 15 }).then(created => {
            setMessage(`Tarefa rápida "${created.title}" adicionada com 1 toque!`);
            openEdit(created);
          }).catch(() => setCaptureOpen(true));
        } else {
          setCaptureOpen(true);
        }
      }
    };
    void Linking.getInitialURL().then(url => { if (url) receive({ url }); });
    const subscription = Linking.addEventListener('url', receive); return () => subscription.remove();
  }, []);
  const [productivityOpen, setProductivityOpen] = useState(false);
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
  const [completion, setCompletion] = useState<Task | null>(null);
  const [showArchivedProjects, setShowArchivedProjects] = useState(false);
  const customFolders = data.preferences.folders ?? [];
  const [newFolderName, setNewFolderName] = useState('');
  const folderViews = useRef(new Map<string, View>());
  const folderBounds = useRef(new Map<string, { x: number; y: number; width: number; height: number }>());
  const measureFolders = () => folderViews.current.forEach((view, name) => view.measureInWindow((x, y, width, height) => folderBounds.current.set(name, { x, y, width, height })));
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  useEffect(() => { setView(data.preferences.layout); }, [data.preferences.layout]);
  const [formOpen, setFormOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [initialProjectId, setInitialProjectId] = useState<string>();
  const [projectOpen, setProjectOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = async (operation: () => Promise<unknown>, success = 'Alteração salva no grimório.') => {
    setActionError(null);
    try { await operation(); setMessage(success); }
    catch (error) { setMessage(null); setActionError(error instanceof Error ? error.message : 'Não foi possível salvar. Tente novamente.'); }
  };
  const openCreate = (projectId?: string) => { setInitialValues(undefined); setTaskToEdit(null); setInitialProjectId(projectId); setFormOpen(true); };
  const openEdit = (task: Task) => { setInitialValues(undefined); setTaskToEdit(task); setInitialProjectId(undefined); setFormOpen(true); };
  const openDraft = (draft: CreateTaskDTO) => { setTaskToEdit(null); setInitialProjectId(undefined); setInitialValues(draft); setCaptureOpen(false); setFormOpen(true); };
  const openFullScreen = (task: Task) => { setFocusedTaskId(task.id); setProductivityOpen(true); };
  const toggle = (id: string) => { const task = data.tasks.find(t => t.id === id); if (task && task.status !== 'done') setCompletion(task); else void run(() => data.toggleStatus(id)); };
  const move = (id: string, status: TaskStatus) => { if (data.tasks.find(t => t.id === id)?.status === status) return; if (status === 'done') toggle(id); else void run(() => data.moveTask(id, status)); };
  const submitTask = async (dto: CreateTaskDTO | UpdateTaskDTO) => {
    if (taskToEdit) await data.updateTask(taskToEdit.id, dto);
    else await data.createTask(dto as CreateTaskDTO);
    setMessage('Ritual salvo no grimório.');
  };
  const showProject = (projectId: string, target: 'list' | 'kanban') => {
    data.clearFilters(); data.setProjectFilter(projectId); setView(target);
  };
  const renderTask = (task: Task) => (
    <TaskCard task={task} projectName={data.projects.find(p => p.id === task.projectId)?.name}
      onToggleStatus={toggle}
      onToggleSubtask={(id, subId) => void run(() => data.toggleSubtask(id, subId))}
      onMove={move}
      onFocusFullScreen={openFullScreen}
      onEdit={openEdit} onShare={task => setSharing({ selectedIds: [task.id] })} onArchive={id => void run(() => data.archiveTask(id), 'Ritual arquivado.')} />
  );
  const todayTasks = data.activeTasks.filter(task => task.dueDate === getTodayDateString());
  const todayCompleted = todayTasks.filter(task => task.status === 'done').length;
  const todayPercent = todayTasks.length ? Math.round(todayCompleted / todayTasks.length * 100) : 0;
  const sampleTasksCount = useMemo(() => data.tasks.filter(isSampleTask).length, [data.tasks]);
  const currentStats = useMemo(() => achievements(data.tasks, new Date(), data.state?.sessions ?? []), [data.tasks, data.state?.sessions]);
  const onboardingVisible = onboardingManualOpen || (!data.loading && !data.error && !!data.state && !data.preferences.onboardingCompleted);

  const categoriesProgress = useMemo(() => getAllCategoriesProgress(data.tasks), [data.tasks]);
  const allFolders = useMemo(() => {
    const set = new Set<string>(customFolders);
    data.projects.forEach(p => { if (p.folder?.trim()) set.add(p.folder.trim()); });
    data.activeTasks.forEach(t => { if (t.folder?.trim()) set.add(t.folder.trim()); });
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [customFolders, data.projects, data.activeTasks]);

  const header = (
    <View>
      {view === 'list' && <View style={styles.summary}>
        <ArcaneSigil size={64} color={colors.goldLight} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.goldLight, fontSize: 10, letterSpacing: 2, marginBottom: 6 }}>A PÁGINA DE HOJE · SUAS TAREFAS</Text>
          <Text style={styles.summaryTitle}>Um ritual, uma tarefa de cada vez.</Text>
          <Text style={styles.summaryText}>{todayTasks.length ? `${todayCompleted} de ${todayTasks.length} rituais com prazo hoje concluídos` : 'Seu próximo capítulo começa com um novo ritual.'}</Text>
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: todayPercent }} style={styles.track}><View style={[styles.fill, { width: `${todayPercent}%` }]} /></View>
        </View>
      </View>}
      {view === 'list' && !data.loading && !data.error && (
        <ArcaneJourney
          tasks={data.tasks}
          sessions={data.state?.sessions ?? []}
          dailyGoal={data.preferences.dailyGoal}
          userName={data.preferences.userName}
          onEditProfile={() => setOnboardingManualOpen(true)}
        />
      )}
      {view === 'list' && sampleTasksCount > 0 && (
        <View style={[styles.notice, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }]}>
          <Text style={[styles.text, { flex: 1 }]}>
            ● Você está vendo {sampleTasksCount} {sampleTasksCount === 1 ? 'atividade de exemplo' : 'atividades de exemplo'} para testar o Grimório.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remover atividades de exemplo"
            onPress={() => void run(() => data.clearSampleTasks(), 'Atividades de exemplo removidas. Seu Grimório está pronto!')}
          >
            <Text style={{ color: colors.plum, fontWeight: '800', fontSize: 13 }}>✕ Limpar exemplos</Text>
          </Pressable>
        </View>
      )}
      {!['projects', 'calendar'].includes(view) && <View style={styles.segments}>
        {([{ key: 'list', label: 'Lista' }, { key: 'kanban', label: 'Quadro' }, { key: 'matrix', label: 'Matriz' }] as const).map(tab => (
          <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected: view === tab.key }} style={[styles.tab, view === tab.key && styles.selected]} onPress={() => { setView(tab.key); if (tab.key === 'kanban') data.setStatusFilter('all'); }}>
            <Text style={[styles.tabText, view === tab.key && styles.selectedText]}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>}
      {(actionError || message) && <Pressable accessibilityRole="button" accessibilityLabel="Fechar mensagem" onPress={() => { setActionError(null); setMessage(null); }} style={[styles.notice, actionError ? styles.error : undefined]}><Text accessibilityRole="alert" style={styles.text}>{actionError ?? message} ×</Text></Pressable>}
      {view !== 'projects' && <>
        <TextInput accessibilityLabel="Buscar em tarefas, notas, comentários e tags" placeholder="Buscar nos seus rituais…" placeholderTextColor={colors.muted} value={data.extraFilters.searchQuery ?? ''} onChangeText={searchQuery => data.setExtraFilters({ ...data.extraFilters, searchQuery })} returnKeyType="search" style={styles.search} />
        <FilterBar additionalFiltersCount={Object.values(data.extraFilters).filter(Boolean).length + Number(data.todayOnly)} statusFilter={data.statusFilter} onStatusChange={data.setStatusFilter} categoryFilter={data.categoryFilter} onCategoryChange={data.setCategoryFilter} priorityFilter={data.priorityFilter} onPriorityChange={data.setPriorityFilter} projectFilter={data.projectFilter} onProjectChange={data.setProjectFilter} projects={data.projects} sortOrder={data.sortOrder} onSortChange={data.setSortOrder} onClearFilters={data.clearFilters} hasActiveFilters={data.hasActiveFilters} totalResultsCount={data.processedTasks.length}>
        <View>
          <View style={styles.row}>{[...new Map(data.tasks.flatMap(t => t.tags ?? []).map(t => [t.name, t])).values()].map(tag => <Pressable key={tag.name} accessibilityRole="button" accessibilityState={{ selected: data.extraFilters.tag === tag.name }} onPress={() => data.setExtraFilters({ ...data.extraFilters, tag: data.extraFilters.tag === tag.name ? undefined : tag.name })} style={{ minHeight: 48, justifyContent: 'center', borderColor: tag.color, borderWidth: 2, borderRadius: 12, padding: 10, backgroundColor: data.extraFilters.tag === tag.name ? colors.line : colors.cardPaper }}><Text style={{ color: colors.ink }}>● {tag.name}</Text></Pressable>)}</View>
          <Field label="Pasta" value={data.extraFilters.folder ?? ''} onChange={folder => data.setExtraFilters({ ...data.extraFilters, folder })} />
          {([['createdFrom', 'Criadas de'], ['createdTo', 'Criadas até'], ['dueFrom', 'Vencimento de'], ['dueTo', 'Vencimento até']] as const).map(([key, title]) => (
            <View key={key} style={{ marginBottom: 12 }}>
              <Text style={{ color: colors.ink, fontWeight: '600', fontSize: 14, marginBottom: 6 }}>{title}</Text>
              <DateTimeField label={title} value={data.extraFilters[key] ?? ''} onChange={value => data.setExtraFilters({ ...data.extraFilters, [key]: value || undefined })} allowClear />
            </View>
          ))}
        </View>
        </FilterBar>
        <Text style={styles.subtitle}>{data.processedTasks.length} {data.processedTasks.length === 1 ? 'ritual listado' : 'rituais listados'}{data.todayOnly ? ' · vencimento hoje' : ''}</Text>
      </>}
      {data.loading && <ActivityIndicator color={colors.plum} style={{ margin: 20 }} />}
      {data.error && <View style={[styles.notice, styles.error]}><Text style={styles.text}>{data.error}</Text><Pressable accessibilityRole="button" onPress={() => void data.reload()}><Text style={styles.link}>Tentar novamente</Text></Pressable></View>}
    </View>
  );

  const projectCard = (project: Project) => {
    const progress = calculateProjectProgress(project, data.tasks);
    const expanded = expandedProject === project.id;
    const tasks = data.activeTasks.filter(t => t.projectId === project.id || t.projectIds?.includes(project.id));
    return <View style={[styles.project, { borderLeftColor: project.color ?? colors.gold }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>CAPÍTULO · PROJETO · {project.folder || 'Sem pasta'}</Text>
          <Text style={styles.heading}>{project.icon || '◈'} {project.name}</Text>
          {!!project.description && <Text style={styles.subtitle}>{project.description}</Text>}
          <Text style={styles.subtitle}>{progress.completedTasks}/{progress.totalTasks} concluídos · {progress.progressPercent}%</Text>
        </View>
        <ProgressRing symbol={project.icon || '◈'} percent={progress.progressPercent} label="Sigilo do projeto" subtitle={`${progress.completedTasks}/${progress.totalTasks}`} color={project.color ?? colors.gold} size={60} />
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: progress.progressPercent }} style={styles.projectTrack}><View style={[styles.fill, { width: `${progress.progressPercent}%`, backgroundColor: project.color ?? colors.gold }]} /></View>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" onPress={() => setExpandedProject(expanded ? null : project.id)}><Text style={styles.link}>{expanded ? '− Ocultar' : '+ Tarefas'}</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => openCreate(project.id)}><Text style={styles.link}>+ Ritual</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => showProject(project.id, 'list')}><Text style={styles.link}>Lista</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => showProject(project.id, 'kanban')}><Text style={styles.link}>Kanban</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => void run(() => data.mutate(() => taskRepository.updateProject(project.id, { archived: !project.archived })))}><Text style={styles.link}>{project.archived ? 'Restaurar' : 'Arquivar'}</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Excluir projeto ${project.name}`} onPress={() => void run(() => data.deleteProject(project.id), 'Projeto excluído; tarefas preservadas e desvinculadas.')}><Text style={[styles.link, { color: colors.crimson }]}>Excluir</Text></Pressable>
      </View>
      {expanded && <ProjectFolder project={project} onSave={folder => run(() => data.mutate(() => taskRepository.updateProject(project.id, { folder })))} />}
      {expanded && tasks.map(task => <Pressable key={task.id} accessibilityRole="checkbox" accessibilityState={{ checked: task.status === 'done' }} accessibilityLabel={task.title} onPress={() => toggle(task.id)}><Text style={styles.projectTask}>{task.status === 'done' ? '✓' : '○'} {task.title}</Text></Pressable>)}
      {expanded && tasks.length === 0 && <Text style={styles.subtitle}>Este projeto ainda não tem rituais.</Text>}
    </View>;
  };

  const projectsHeader = (
    <View>
      {header}
      <View style={styles.project}>
        <ArcaneHeading term="chapter" />
        <Text style={styles.subtitle}>Percentual de tarefas concluídas por projeto e por categoria</Text>
        {data.projects.filter(p => !p.archived).length > 0 && (
          <>
            <Text style={[styles.eyebrow, { marginTop: 8 }]}>PROJETOS ATIVOS</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 6 }}>
              {data.projects.filter(p => !p.archived).map(proj => {
                const prog = calculateProjectProgress(proj, data.tasks);
                return (
                  <ProgressRing
                    key={proj.id}
                    percent={prog.progressPercent}
                    label={proj.name}
                    subtitle={`${prog.completedTasks}/${prog.totalTasks}`}
                    color={proj.color ?? colors.gold}
                  />
                );
              })}
            </ScrollView>
          </>
        )}
        <Text style={[styles.eyebrow, { marginTop: 12 }]}>CATEGORIAS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 6 }}>
          {categoriesProgress.map(cat => (
            <ProgressRing
              key={cat.category}
              percent={cat.progressPercent}
              label={cat.category}
              subtitle={`${cat.completedTasks}/${cat.totalTasks}`}
              color={colors.plum}
            />
          ))}
        </ScrollView>
      </View>

      <View style={styles.project}>
        <Text style={styles.heading}>Organizar por pastas</Text>
        <Text style={styles.subtitle}>
          Crie pastas e arraste uma tarefa (ou selecione-a abaixo e solte na pasta de destino) para reorganizar suas atividades.
        </Text>
        <Field label="Nova pasta" value={newFolderName} onChange={setNewFolderName} />
        <Action
          label="+ Criar pasta"
          disabled={!newFolderName.trim()}
          onPress={() => {
            const trimmed = newFolderName.trim();
            if (trimmed && !customFolders.includes(trimmed)) void run(() => data.mutate(() => taskRepository.updatePreferences({ folders: [...customFolders, trimmed] })), 'Pasta salva.');
            setNewFolderName('');
            setMessage(`Pasta "${trimmed}" adicionada.`);
          }}
        />
        {draggingTaskId && (
          <View style={styles.notice}>
            <Text style={styles.text}>
              Movendo ritual: "{data.tasks.find(t => t.id === draggingTaskId)?.title}". Toque ou solte na pasta de destino abaixo:
            </Text>
          </View>
        )}
        <View style={[styles.row, { marginVertical: 8 }]}>
          {['', ...allFolders].map(folderName => {
            const label = folderName || 'Sem pasta';
            const folderTasks = data.activeTasks.filter(t => (t.folder ?? '') === folderName);
            return (
              <View
                key={label}
                ref={view => { if (view) folderViews.current.set(folderName, view); else folderViews.current.delete(folderName); }}
                collapsable={false}
                style={{
                  flex: 1,
                  minWidth: 220,
                  backgroundColor: colors.paper,
                  borderWidth: draggingTaskId ? 2 : 1,
                  borderColor: draggingTaskId ? colors.gold : colors.line,
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Soltar tarefa na pasta ${label}`}
                  onPress={() => {
                    if (draggingTaskId) {
                      const targetId = draggingTaskId;
                      setDraggingTaskId(null);
                      void run(() => data.moveTaskToFolder(targetId, folderName || undefined), `Tarefa movida para "${label}".`);
                    }
                  }}
                >
                  <Text style={styles.heading}>📁 {label} ({folderTasks.length})</Text>
                  {draggingTaskId && <Text style={{ color: colors.goldDark, fontSize: 12, fontWeight: '700' }}>⇣ Soltar aqui</Text>}
                </Pressable>
                {folderTasks.map(t => (
                  <DraggableFolderTaskItem
                    key={t.id}
                    task={t}
                    isDragging={draggingTaskId === t.id}
                    onDropAt={(x, y) => {
                      const target = [...folderBounds.current].find(([, b]) => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height);
                      setDraggingTaskId(null);
                      if (target) void run(() => data.moveTaskToFolder(t.id, target[0] || undefined));
                    }}
                    onStartDrag={() => { measureFolders(); setDraggingTaskId(draggingTaskId === t.id ? null : t.id); }}

                  />
                ))}
                {folderTasks.length === 0 && <Text style={styles.subtitle}>Nenhuma tarefa nesta pasta.</Text>}
              </View>
            );
          })}
        </View>
      </View>

      <Action label={showArchivedProjects ? 'Ver projetos ativos' : 'Ver projetos arquivados'} onPress={() => setShowArchivedProjects(!showArchivedProjects)} />
    </View>
  );

  const empty = !data.loading && !data.error ? <EmptyState type={data.hasActiveFilters ? 'filtered-empty' : 'no-tasks'} onAction={data.hasActiveFilters ? data.clearFilters : () => openCreate()} /> : null;
  return <SafeAreaView style={styles.container}>
    <StatusBar style={night ? 'light' : 'dark'} />
    <View style={styles.header}>
      <View style={{ flex: 1 }}><Text style={styles.eyebrow}>✦ GRIMÓRIO{data.preferences.userName ? ` DE ${data.preferences.userName.toUpperCase()}` : ''} · {getHeaderDateBr()}</Text><Text accessibilityRole="header" style={styles.title}>{view === 'projects' ? 'Capítulos · Projetos' : view === 'calendar' ? 'Calendário' : data.todayOnly ? 'Seu dia' : 'Rituais · Tarefas'}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Abrir foco, metas e preferências" onPress={() => { setFocusedTaskId(null); setProductivityOpen(true); }} style={styles.focusButton}><Text style={styles.link}>◷ Foco</Text></Pressable>
    </View>
    {view === 'list' && <FlatList data={data.processedTasks} keyExtractor={item => item.task.id} contentContainerStyle={styles.content} ListHeaderComponent={header} ListEmptyComponent={empty}
      renderItem={({ item, index }) => <TaskCard task={item.task} projectName={data.projects.filter(p => p.id === item.task.projectId || item.task.projectIds?.includes(p.id)).map(p => p.name).join(', ')} prioritizedTask={data.sortOrder === 'suggested' ? item : undefined} rank={index + 1} onToggleStatus={toggle} onToggleSubtask={(id, subId) => void run(() => data.toggleSubtask(id, subId))} onMove={move} onFocusFullScreen={openFullScreen} onEdit={openEdit} onShare={task => setSharing({ selectedIds: [task.id] })} onArchive={id => void run(() => data.archiveTask(id))} />} />}
    {view === 'calendar' && <FlatList data={[0]} keyExtractor={String} contentContainerStyle={styles.content} ListHeaderComponent={header} renderItem={() => <TaskCalendar tasks={data.processedTasks.map(t => t.task)} renderTask={renderTask} onCreate={dueDate => openDraft({ title: '', dueDate, priority: 'Média', category: 'Outros', estimatedMinutes: 30 })} />} />}
    {view === 'projects' && <FlatList scrollEnabled={!draggingTaskId} data={data.projects.filter(p => !!p.archived === showArchivedProjects).sort((a, b) => (a.folder ?? '').localeCompare(b.folder ?? '') || a.name.localeCompare(b.name))} keyExtractor={p => p.id} contentContainerStyle={styles.content} ListHeaderComponent={projectsHeader} renderItem={({ item }) => projectCard(item)} ListEmptyComponent={!data.loading && !data.error ? <View style={styles.project}><Text style={styles.heading}>Nenhum projeto nesta visualização.</Text><Text style={styles.subtitle}>Crie um projeto e organize-o em uma pasta.</Text></View> : null} />}
    {view === 'matrix' && <FlatList data={(['11', '01', '10', '00'] as const)} keyExtractor={String} contentContainerStyle={styles.content} ListHeaderComponent={header} renderItem={({ item }) => <View style={styles.project}><Text style={styles.heading}>{{ '11': 'Fazer · Urgente e importante', '01': 'Planejar · Importante, não urgente', '10': 'Delegar · Urgente, não importante', '00': 'Reavaliar · Nem urgente nem importante' }[item]}</Text>{data.processedTasks.filter(({ task }) => `${task.urgent ? 1 : 0}${task.important ? 1 : 0}` === item).map(({ task }) => <View key={task.id}>{renderTask(task)}</View>)}</View>} />}
    {view === 'kanban' && <FlatList scrollEnabled={!kanbanDragging} data={[0]} keyExtractor={String} contentContainerStyle={styles.content} ListHeaderComponent={header} renderItem={() => <KanbanBoard tasks={data.processedTasks.map(t => t.task)} renderTask={renderTask} onMove={move} onDragging={setKanbanDragging} />} />}
    {!keyboardVisible && <><View style={styles.createBar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Capturar tarefa por voz ou texto" style={styles.captureButton} onPress={() => setCaptureOpen(true)}><Text style={styles.link}>✦ Capturar</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!data.error || data.loading }} style={[styles.button, (!!data.error || data.loading) && { opacity: 0.4 }]} disabled={!!data.error || data.loading} onPress={() => view === 'projects' ? setProjectOpen(true) : openCreate(data.projectFilter === 'all' ? undefined : data.projectFilter)}><Text style={styles.buttonText}>{view === 'projects' ? '+ Novo projeto' : '+ Nova tarefa'}</Text></Pressable>
    </View>
    <View style={styles.navigation}>
      {[
        { label: 'Hoje', icon: '⌂', active: data.todayOnly && view === 'list', press: () => { data.clearFilters(); data.setTodayOnly(true); setView('list'); } },
        { label: 'Tarefas', icon: '☷', active: !(data.todayOnly && view === 'list') && ['list', 'kanban', 'matrix'].includes(view), press: () => { data.clearFilters(); setView('list'); } },
        { label: 'Agenda', icon: '▦', active: view === 'calendar', press: () => { data.setTodayOnly(false); setView('calendar'); } },
        { label: 'Projetos', icon: '◈', active: view === 'projects', press: () => setView('projects') },
        { label: 'Mais', icon: '···', active: moreOpen, press: () => setMoreOpen(true) },
      ].map(item => <Pressable key={item.label} accessibilityRole="tab" accessibilityState={{ selected: item.active }} onPress={item.press} style={[styles.navItem, item.active && styles.navActive]}><Text style={[styles.navIcon, item.active && styles.navSelected]}>{item.icon}</Text><Text style={[styles.navLabel, item.active && styles.navSelected]}>{item.label}</Text></Pressable>)}
    </View></>}
    <MobileModal visible={moreOpen} animationType="slide" onRequestClose={() => setMoreOpen(false)}>
      <ModalHeader title="Seu grimório · Ferramentas" onClose={() => setMoreOpen(false)} />
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={styles.subtitle}>Ferramentas para organizar, compartilhar e acompanhar seu progresso.</Text>
        <Action label="◈ Relatórios, planejamento, importação e apresentação" onPress={() => { setMoreOpen(false); setInsightsOpen(true); }} />
        <Action label="◷ Foco, histórico, metas e preferências" onPress={() => { setMoreOpen(false); setFocusedTaskId(null); setProductivityOpen(true); }} />
        <Action label="↗ Listas compartilhadas e convites" onPress={() => { setMoreOpen(false); setSharing({ selectedIds: data.processedTasks.map(t => t.task.id) }); }} />
        <Action label={`☷ Arquivo · ${data.archivedTasks.length} rituais`} onPress={() => { setMoreOpen(false); setArchiveOpen(true); }} />
        <Action label={`✧ Boas-vindas e perfil (${data.preferences.userName || 'Definir nome'})`} onPress={() => { setMoreOpen(false); setOnboardingManualOpen(true); }} />
        <Text style={[styles.heading, { marginTop: 24 }]}>Últimas alterações</Text>
        <Action label="↶ Desfazer" disabled={!data.state?.undo.length} onPress={() => { setMoreOpen(false); void run(() => data.mutate(() => taskRepository.undo()), 'Ação desfeita.'); }} />
        <Action label="↷ Refazer" disabled={!data.state?.redo.length} onPress={() => { setMoreOpen(false); void run(() => data.mutate(() => taskRepository.redo()), 'Ação refeita.'); }} />
        <ArcaneGuide />
        <Text style={[styles.heading, { marginTop: 24 }]}>Continuidade</Text><Text style={styles.subtitle}>{data.syncStatus}</Text>
      </ScrollView>
    </MobileModal>
    {onboardingVisible && (
      <WelcomeOnboardingModal
        visible
        initialUserName={data.preferences.userName ?? ''}
        hasSampleTasks={sampleTasksCount > 0}
        onComplete={async ({ userName, clearSamples }) => {
          await data.mutate(() => taskRepository.updatePreferences({ userName, onboardingCompleted: true }));
          if (clearSamples) await data.clearSampleTasks();
          setOnboardingManualOpen(false);
          setMessage(`Boas-vindas ao seu Grimório, ${userName}!`);
        }}
      />
    )}
    {formOpen && <TaskFormModal key={taskToEdit?.id ?? 'create'} visible defaultAuthor={data.preferences.userName} taskToEdit={taskToEdit} initialValues={initialValues} projects={data.projects.filter(p => !p.archived)} goals={data.state?.goals} history={data.tasks} initialProjectId={initialProjectId} onClose={() => setFormOpen(false)} onSubmit={submitTask} onSaveTemplate={async task => { await data.mutate(() => taskRepository.saveTemplate(task.id, task.title)); }} onSkip={async task => { await data.mutate(() => taskRepository.skipOccurrence(task.id)); }} />}
    {captureOpen && <CaptureModal onClose={() => setCaptureOpen(false)} onReview={openDraft} onCreateAutomatic={async draft => { await data.createTask(draft); setMessage('Ritual criado automaticamente pelo assistente!'); }} />}
    {insightsOpen && <InsightsModal data={data} onClose={() => setInsightsOpen(false)} />}
    {sharing && <SharingModal tasks={data.tasks} selectedIds={sharing.selectedIds} initialInvitation={sharing.invitation} defaultOwnerName={data.preferences.userName} onClose={() => setSharing(null)} />}
    <ProductivityModal visible={productivityOpen} initialFocusedTaskId={focusedTaskId} onClose={() => { setProductivityOpen(false); setFocusedTaskId(null); }} data={data} onEdit={id => { const task = data.tasks.find(t => t.id === id); if (task) openEdit(task); }} />
    {completion && <CompletionModal task={completion} currentXp={currentStats.xp} minutes={(completion.actualMinutes ?? 0) + (data.state?.sessions ?? []).filter(s => s.taskId === completion.id && !s.endedAt && s.kind !== 'background' && s.kind !== 'break').reduce((sum, s) => sum + sessionMinutes(s), 0)} onClose={() => setCompletion(null)} onComplete={async (actualMinutes, difficulty) => {
      const reward = completionReward(completion, new Date());
      const prevLevel = Math.floor(currentStats.xp / XP_PER_LEVEL) + 1;
      const nextLevel = Math.floor((currentStats.xp + reward.total) / XP_PER_LEVEL) + 1;
      await data.updateTask(completion.id, { status: 'done', actualMinutes, difficulty });
      setMessage(nextLevel > prevLevel ? `✦ Subida de Nível! Você alcançou o Nível ${nextLevel} · ${arcaneTitleForLevel(nextLevel)}!` : 'Ritual concluído. Progresso registrado!');
    }} />}
    <ProjectModal visible={projectOpen} onClose={() => setProjectOpen(false)} onSubmit={async dto => { await data.createProject(dto); setMessage('Projeto criado.'); }} />
    <ArchivedTasksModal visible={archiveOpen} archivedTasks={data.archivedTasks} onClose={() => setArchiveOpen(false)} onRestore={async id => { await data.restoreTask(id); }} onDelete={async id => { await data.deleteTask(id); }} />
  </SafeAreaView>;
}

function DraggableFolderTaskItem({
  task,
  isDragging,
  onDropAt,
  onStartDrag,
}: {
  task: Task;
  isDragging: boolean;
  onStartDrag: () => void;
  onDropAt: (x: number, y: number) => void;
}) {
  const c = useColors();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const handlers = useRef({ onStartDrag, onDropAt }); handlers.current = { onStartDrag, onDropAt };
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 12,
    onPanResponderGrant: () => handlers.current.onStartDrag(),
    onPanResponderMove: (_, gesture) => setOffset({ x: gesture.dx, y: gesture.dy }),
    onPanResponderRelease: (_, gesture) => { setOffset({ x: 0, y: 0 }); handlers.current.onDropAt(gesture.moveX, gesture.moveY); },
    onPanResponderTerminate: () => { setOffset({ x: 0, y: 0 }); handlers.current.onDropAt(-1, -1); },
  }), []);

  return (
    <View
      {...panResponder.panHandlers}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 10,
        marginVertical: 4,
        borderRadius: 8,
        backgroundColor: isDragging ? c.line : c.cardPaper,
        borderWidth: 1,
        borderColor: isDragging ? c.gold : c.line,
        zIndex: isDragging ? 100 : 0, elevation: isDragging ? 12 : 0,
        transform: [{ translateX: offset.x }, { translateY: offset.y }],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Arrastar ou mover tarefa ${task.title} de pasta`}
        onPress={onStartDrag}
      >
        <Text style={{ color: c.ink, fontSize: 13, fontWeight: '600' }}>⠿ {task.title}</Text>
      </Pressable>
    </View>
  );
}

function ProjectFolder({ project, onSave }: { project: Project; onSave: (folder: string) => Promise<void> }) {
  const [folder, setFolder] = useState(project.folder ?? '');
  return <View><Field label="Mover projeto para a pasta" value={folder} onChange={setFolder} /><Action label="Salvar pasta" onPress={() => void onSave(folder)} /></View>;
}
const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, paddingTop: 8, paddingBottom: 96, width: '100%', maxWidth: 900, alignSelf: 'center' },
  header: { paddingHorizontal: 20, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.lineHighlight, marginBottom: 8 },
  eyebrow: { fontSize: 11, letterSpacing: 0.8, fontWeight: '700', color: colors.goldDark, marginBottom: 4 },
  title: { fontSize: 32, fontFamily: arcaneTitleFont, color: colors.plum, letterSpacing: 0.3 },
  subtitle: { fontSize: 13, color: colors.muted, lineHeight: 20, marginBottom: 10 },
  heading: { fontSize: 20, fontFamily: arcaneTitleFont, color: colors.ink, marginBottom: 8 },
  summary: { backgroundColor: colors.plumDark, padding: 20, borderRadius: 18, borderWidth: 1, borderColor: colors.gold, flexDirection: 'row', gap: 16, alignItems: 'center', marginBottom: 16 },
  summarySymbol: { color: colors.goldLight, fontSize: 38 },
  summaryTitle: { color: colors.goldLight, fontSize: 24, fontFamily: arcaneTitleFont },
  summaryText: { color: colors.cardPaper, fontSize: 12, lineHeight: 19, marginTop: 6 },
  track: { height: 5, borderRadius: 4, backgroundColor: colors.plumLight, marginTop: 12, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.gold },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' },
  segments: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 16, backgroundColor: colors.line, marginBottom: 12 },
  tab: { flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderRadius: 12, backgroundColor: colors.line },
  selected: { backgroundColor: colors.plum },
  tabText: { color: colors.plum, fontWeight: '700', fontSize: 14, textAlign: 'center' },
  selectedText: { color: colors.goldLight },
  button: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.plum, borderWidth: 1, borderColor: colors.gold, padding: 12, borderRadius: 12 },
  buttonText: { color: colors.goldLight, fontWeight: '800', fontSize: 15 },
  createBar: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  captureButton: { minHeight: 52, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.cardPaper },
  focusButton: { minHeight: 48, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.line, justifyContent: 'center' },
  search: { minHeight: 48, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cardPaper, borderRadius: 14, paddingHorizontal: 16, fontSize: 16, color: colors.ink, marginBottom: 8 },
  notice: { backgroundColor: colors.sageLight, padding: 14, borderRadius: 8, marginBottom: 12 },
  error: { backgroundColor: colors.crimsonLight, borderWidth: 1, borderColor: colors.crimson },
  text: { color: colors.ink, fontSize: 13 },
  link: { color: colors.plum, fontWeight: '700', fontSize: 14, paddingVertical: 12, minHeight: 48 },
  project: { padding: 18, marginBottom: 16, borderRadius: 12, backgroundColor: colors.cardPaper, borderWidth: 1, borderColor: colors.line, borderLeftWidth: 4 },
  projectTrack: { height: 7, backgroundColor: colors.line, borderRadius: 4, overflow: 'hidden', marginVertical: 10 },
  projectTask: { color: colors.ink, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.line },
  board: { flexDirection: 'row', gap: 16, marginTop: 14 },
  column: { flex: 1, minWidth: 0, backgroundColor: colors.line, padding: 10, borderRadius: 10 },
  navigation: { flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 6, backgroundColor: colors.cardPaper, borderTopWidth: 1, borderTopColor: colors.lineHighlight },
  navItem: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingVertical: 4 },
  navActive: { backgroundColor: colors.line },
  navIcon: { fontSize: 23, color: colors.muted },
  navLabel: { fontSize: 11, fontWeight: '600', color: colors.muted, marginTop: 2 },
  navSelected: { color: colors.plum, fontWeight: '800' },
});
