import { Platform } from 'react-native';
import * as Calendar from 'expo-calendar/legacy';
import type { BusyInterval } from '../../domain/services/scheduling';

export async function readBusyIntervals(start: Date, end: Date): Promise<BusyInterval[]> {
  if (Platform.OS === 'web') throw new Error('A leitura da agenda do dispositivo está disponível no Android.');
  if (!(await Calendar.requestCalendarPermissionsAsync()).granted) throw new Error('Acesso à agenda não concedido.');
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  if (!calendars.length) return [];
  const events = await Calendar.getEventsAsync(calendars.map(c => c.id), start, end);
  return events.map(e => ({ start: +new Date(e.startDate), end: +new Date(e.endDate) }));
}
