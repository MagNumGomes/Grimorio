import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Location from 'expo-location';
import * as Calendar from 'expo-calendar/legacy';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Task } from '../../domain/entities/task';
import type { TimeSession } from '../../domain/entities/productivity';
import { taskAlerts } from '../../domain/services/reminderPlanning';
import { suggestReminderTime } from '../../domain/services/productivity';
import { cloudRequest, getSyncSettings } from '../sync/syncService';

const GEOFENCE_TASK = 'grimorio-location-reminders';
let deepFocusBlocked = false;

export function setDeepFocusNotificationBlock(blocked: boolean): void {
  deepFocusBlocked = blocked;
}

export function isDeepFocusNotificationBlocked(): boolean {
  return deepFocusBlocked;
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: !deepFocusBlocked,
      shouldSetBadge: false,
      shouldShowBanner: !deepFocusBlocked,
      shouldShowList: !deepFocusBlocked,
    }),
  });
  TaskManager.defineTask<{ eventType: Location.GeofencingEventType; region: Location.LocationRegion }>(GEOFENCE_TASK, async ({ data, error }) => {
    if (error || !data || data.eventType !== Location.GeofencingEventType.Enter || deepFocusBlocked) return;
    const raw = await AsyncStorage.getItem('@grimorio_state_v2');
    const task: Task | undefined = raw ? JSON.parse(raw).tasks.find((t: Task) => t.id === data.region.identifier) : undefined;
    if (!task || task.status === 'done' || task.archived || !task.locationReminder) return;
    await Notifications.scheduleNotificationAsync({ content: { title: 'Ritual por perto', body: `${task.title} · ${task.locationReminder.label}` }, trigger: null });
  });
}
export async function requestNotifications() {
  if (Platform.OS === 'web') throw new Error('Notificações locais em segundo plano estão disponíveis no aplicativo Android.');
  await Notifications.setNotificationChannelAsync('rituals', { name: 'Rituais e foco', importance: Notifications.AndroidImportance.HIGH });
  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Permissão de notificações não concedida.');
}
let queue: Promise<unknown> = Promise.resolve();
export function reconcileReminders(tasks: Task[], sessions: TimeSession[]): Promise<void> {
  const pending = queue.then(async () => {
    if (Platform.OS === 'web' || !(await Notifications.getPermissionsAsync()).granted) return;
    const desired = taskAlerts(tasks).map(a => ({ id: a.id, at: a.at, title: a.title, body: 'Seu ritual está chegando ao prazo.' }));
    sessions.filter(s => !s.endedAt && s.plannedMinutes).forEach(s => {
      const at = Date.parse(s.startedAt) + s.plannedMinutes! * 60000;
      if (at > Date.now()) desired.push({ id: `session:${s.id}`, at, title: s.kind === 'break' ? 'Pausa concluída' : 'Hora de uma pausa', body: s.kind === 'break' ? 'Retome quando estiver pronto.' : 'Você concluiu seu ciclo de foco. Faça uma pausa de 10 minutos.' });
    });
    sessions.filter(s => !s.endedAt && (s.kind === 'manual' || s.kind === 'focus') && (!s.plannedMinutes || s.plannedMinutes > 50)).forEach(s => {
      const at = Date.parse(s.startedAt) + 50 * 60000;
      if (at > Date.now()) desired.push({ id: `rest:${s.id}`, at, title: '50 minutos de trabalho', body: 'Faça uma pausa de 10 minutos e registre-a no modo de foco.' });
    });
    desired.sort((a, b) => a.at - b.at);
    const scheduled = (await Notifications.getAllScheduledNotificationsAsync()).filter(n => n.content.data?.grimorio === true);
    // Stable IDs avoid duplicate alerts when a task is edited or the app resumes.
    for (const item of desired.slice(0, 100)) {
      const signature = JSON.stringify(item);
      const existing = scheduled.find(n => n.content.data?.key === item.id);
      if (existing?.content.data?.signature === signature) continue;
      await Notifications.scheduleNotificationAsync({ identifier: `grimorio:${item.id}`, content: { title: item.title, body: item.body, sound: 'default', data: { grimorio: true, key: item.id, signature } }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(item.at), channelId: 'rituals' } });
    }
    for (const old of scheduled) if (!desired.slice(0, 100).some(d => d.id === old.content.data?.key)) await Notifications.cancelScheduledNotificationAsync(old.identifier);
    if ((await Location.getBackgroundPermissionsAsync()).granted) {
      const regions = tasks.filter(t => !t.archived && t.status !== 'done' && t.locationReminder).map(t => ({ identifier: t.id, ...t.locationReminder!, notifyOnEnter: true, notifyOnExit: false }));
      if (regions.length > 100) throw new Error('O Android permite até 100 lembretes por localização ativos.');
      if (regions.length) await Location.startGeofencingAsync(GEOFENCE_TASK, regions);
      else if (await Location.hasStartedGeofencingAsync(GEOFENCE_TASK)) await Location.stopGeofencingAsync(GEOFENCE_TASK);
    }
  });
  queue = pending.catch(() => undefined); return pending;
}
export async function currentReminderLocation() {
  if (Platform.OS === 'web') throw new Error('Geofences estão disponíveis no aplicativo Android.');
  if (!(await Location.requestForegroundPermissionsAsync()).granted) throw new Error('Acesso à localização não concedido.');
  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: coords.latitude, longitude: coords.longitude, radius: 200, label: 'Local atual' };
}
export async function enableGeofencing() {
  if (Platform.OS === 'web') throw new Error('Geofences estão disponíveis no aplicativo Android.');
  if (!(await Location.requestForegroundPermissionsAsync()).granted || !(await Location.requestBackgroundPermissionsAsync()).granted) throw new Error('Para avisar ao chegar, permita localização em segundo plano nas configurações do Android.');
}
export async function schedulePush(tasks: Task[], projectId: string) {
  if (!(await getSyncSettings())) throw new Error('Conecte o servidor em Nuvem antes de registrar notificações push.');
  projectId = projectId.trim();
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(projectId)) throw new Error('Informe o UUID do projeto Expo/EAS, não o ID do projeto Firebase.');
  await requestNotifications();
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await sendPushReminders(tasks, token);
  await AsyncStorage.setItem('grimorio-push-token', token);
}
export async function updatePush(tasks: Task[]) {
  const token = await AsyncStorage.getItem('grimorio-push-token');
  if (token && await getSyncSettings()) await sendPushReminders(tasks, token);
}
async function sendPushReminders(tasks: Task[], token: string) {
  await cloudRequest('/reminders', { method: 'POST', body: JSON.stringify({ token, alerts: taskAlerts(tasks).slice(0, 500).map(({ id, at }) => ({ id, at })) }) });
}
export async function contextualReminder(task: Task, history: Task[]) {
  if (Platform.OS === 'web') return suggestReminderTime(task, history, []);
  if (!(await Calendar.requestCalendarPermissionsAsync()).granted) throw new Error('Acesso à agenda não concedido.');
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const start = new Date(), end = new Date(Date.now() + 7 * 86400000);
  const events = await Calendar.getEventsAsync(calendars.map(c => c.id), start, end);
  return suggestReminderTime(task, history, events.map(e => ({ start: new Date(e.startDate).getTime(), end: new Date(e.endDate).getTime() })));
}
