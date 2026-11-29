import { Platform } from 'react-native';

// Native system fonts keep the grimoire available offline without font loading.
export const arcaneTitleFont = Platform.select({ android: 'serif', ios: 'Georgia', default: 'Georgia, serif' });
