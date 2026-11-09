import { NativeModules, Platform } from 'react-native';

interface DeepFocusModule { requestAccess(): Promise<boolean>; enable(minutes: number): Promise<boolean>; disable(): Promise<boolean>; pinScreen(): Promise<boolean> }
function native(): DeepFocusModule {
  if (Platform.OS !== 'android' || !NativeModules.GrimorioDeepFocus) throw new Error('Foco profundo requer o APK Android atualizado.');
  return NativeModules.GrimorioDeepFocus as DeepFocusModule;
}
export const requestDeepFocusAccess = () => native().requestAccess();
export const enableDeepFocus = (minutes: number) => native().enable(minutes);
export const pinFocusScreen = () => native().pinScreen();
export async function disableDeepFocus() {
  if (Platform.OS === 'android' && NativeModules.GrimorioDeepFocus) await native().disable();
}
