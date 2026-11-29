import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SharedList } from '../../domain/entities/sharing';

let queue: Promise<unknown> = Promise.resolve();
export function notifyAssignments(list: SharedList): Promise<void> {
  const pending = queue.then(async () => {
    if (Platform.OS === 'web' || !(await Notifications.getPermissionsAsync()).granted) return;
    const key = `@grimorio_assignments_${list.id}_${list.currentMember.id}`;
    const seen: string[] = JSON.parse(await AsyncStorage.getItem(key) ?? '[]');
    for (const notification of list.notifications ?? []) {
      if (seen.includes(notification.id)) continue;
      await Notifications.scheduleNotificationAsync({ identifier: `assignment:${notification.id}`, content: { title: 'Nova responsabilidade no Grimório', body: notification.text, data: { shareId: list.id, taskId: notification.taskId } }, trigger: null });
      seen.push(notification.id);
    }
    await AsyncStorage.setItem(key, JSON.stringify(seen.slice(-1000)));
  });
  queue = pending.catch(() => undefined); return pending;
}
