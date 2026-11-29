import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
} from 'react-native';
import { MobileModal as Modal } from './MobileModal';
import { Task } from '../../domain/entities/task';
import { colors } from '../theme/colors';
import { TaskCard } from './TaskCard';
import { EmptyState } from './EmptyState';
import { useColors, useThemeStyles } from '../theme/ThemeProvider';
import { Field } from './ProductivityControls';
import { arcaneTitleFont } from '../theme/typography';
import { ArcaneHeading } from './ArcaneLanguage';

interface ArchivedTasksModalProps {
  visible: boolean;
  archivedTasks: Task[];
  onClose: () => void;
  onRestore: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ArchivedTasksModal({
  visible,
  archivedTasks,
  onClose,
  onRestore,
  onDelete,
}: ArchivedTasksModalProps) {
  const styles = useThemeStyles(baseStyles);
  const colors = useColors();
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const filtered = archivedTasks.filter(t => t.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const perform = async (action: () => Promise<void>) => {
    setError(null);
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível salvar a alteração.'); }
  };
  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetEyebrow}>MEMÓRIA DOS RITUAIS</Text>
              <Text style={styles.sheetTitle}>
                Crônicas · Arquivo ({archivedTasks.length})
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar arquivo" onPress={onClose} style={styles.closePressable}>
              <Text style={styles.closeIcon}>✕</Text>
            </Pressable>
          </View>

          <Text style={styles.sheetSubtitle}>
            Tarefas arquivadas ficam guardadas fora da sua visão diária.
            Você pode restaurar qualquer tarefa para trazê-la de volta à atividade.
          </Text>

          {error && <Text accessibilityRole="alert" style={{ color: colors.crimson }}>{error}</Text>}
          <ArcaneHeading term="archive" />
          {!!archivedTasks.length && <Field label="Buscar no arquivo pelo título" value={query} onChange={setQuery} />}
          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {archivedTasks.length === 0 ? (
              <EmptyState type="no-archived" />
            ) : !filtered.length ? <EmptyState type="filtered-empty" onAction={() => setQuery('')} /> : (
              filtered.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggleStatus={() => {}}
                  onRestore={id => void perform(() => onRestore(id))}
                  onDelete={id => void perform(() => onDelete(id))}
                  isArchiveView={true}
                />
              ))
            )}
          </ScrollView>

          <View style={styles.sheetFooter}>
            <Pressable style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>Voltar ao Grimório</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const baseStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.paper,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    flex: 1,
    backgroundColor: colors.paper,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    borderWidth: 0,
    borderBottomWidth: 0,
    borderColor: colors.gold,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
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
  sheetSubtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 16,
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
  scrollArea: {
    flex: 1,
  },
  sheetFooter: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginTop: 10,
  },
  closeButton: {
    backgroundColor: colors.plum,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    ...Platform.select({ web: { cursor: 'pointer' as const } }),
  },
  closeButtonText: {
    color: colors.goldLight,
    fontWeight: '800',
    fontSize: 13,
  },
});
