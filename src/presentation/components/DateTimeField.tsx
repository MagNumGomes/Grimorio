import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { formatToDateString } from '../../shared/utils/dateUtils';
import { useColors } from '../theme/ThemeProvider';

export function DateTimeField({ label, value, onChange, mode = 'date', allowClear = false }: { label: string; value: string; onChange: (value: string) => void; mode?: 'date' | 'time'; allowClear?: boolean }) {
  const c = useColors();
  const style = { minHeight: 48, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12, backgroundColor: c.cardPaper };
  const open = () => {
    const date = new Date();
    if (mode === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-').map(Number);
      date.setFullYear(year, month - 1, day);
    } else if (mode === 'time' && /^\d{2}:\d{2}$/.test(value)) {
      const [hours, minutes] = value.split(':').map(Number);
      date.setHours(hours, minutes);
    }
    DateTimePickerAndroid.open({ value: date, mode, is24Hour: true, onValueChange: (_event, selected) => {
      onChange(mode === 'date' ? formatToDateString(selected) : `${String(selected.getHours()).padStart(2, '0')}:${String(selected.getMinutes()).padStart(2, '0')}`);
    } });
  };
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ flex: 1 }}>
    {Platform.OS !== 'android' ? <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={mode === 'date' ? 'AAAA-MM-DD' : 'HH:MM'} placeholderTextColor={c.muted} style={[style, { color: c.ink, fontSize: 16 }]} /> : <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value || 'não definido'}`} onPress={open} style={({ pressed }) => [style, { justifyContent: 'center', opacity: pressed ? 0.6 : 1 }]}>
    <Text style={{ color: value ? c.ink : c.muted, fontSize: 16 }}>{value ? mode === 'date' ? value.split('-').reverse().join('/') : value : 'Selecionar'}</Text>
    </Pressable>}
  </View>{allowClear && !!value && <Pressable accessibilityRole="button" accessibilityLabel={`Limpar ${label.toLowerCase()}`} onPress={() => onChange('')} style={{ minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: c.line, borderRadius: 12 }}><Text style={{ color: c.ink, fontSize: 20 }}>×</Text></Pressable>}</View>;
}
