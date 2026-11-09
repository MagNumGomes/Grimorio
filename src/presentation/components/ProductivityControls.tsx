import { View, Text, TextInput, Pressable } from 'react-native';
import { useColors } from '../theme/ThemeProvider';

export function Field({ label, value, onChange, multiline = false, secure = false, numeric = false }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; secure?: boolean; numeric?: boolean }) {
  const c = useColors();
  return <View style={{ marginBottom: 14 }}><Text style={{ color: c.ink, fontWeight: '600', fontSize: 14, marginBottom: 7 }}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} multiline={multiline} secureTextEntry={secure} keyboardType={numeric ? 'numeric' : 'default'} autoCapitalize="none" placeholderTextColor={c.muted} style={{ color: c.ink, backgroundColor: c.cardPaper, borderColor: c.line, borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 16, minHeight: multiline ? 104 : 48, textAlignVertical: multiline ? 'top' : 'center' }} /></View>;
}
export function Action({ label, onPress, selected = false, disabled = false }: { label: string; onPress: () => void; selected?: boolean; disabled?: boolean }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ backgroundColor: selected ? c.plum : c.line, borderRadius: 12, minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10, marginBottom: 6, opacity: disabled ? 0.4 : pressed ? 0.65 : 1 })}><Text style={{ color: selected ? c.goldLight : c.ink, fontWeight: '600', fontSize: 14 }}>{label}</Text></Pressable>;
}
export function Choices<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  const c = useColors();
  return <View style={{ marginBottom: 12 }}><Text style={{ color: c.ink, fontWeight: '600', marginBottom: 6 }}>{label}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{options.map(([key, title]) => <Action key={key} label={title} selected={value === key} onPress={() => onChange(key)} />)}</View></View>;
}
export function FormattedNotes({ value }: { value: string }) {
  const c = useColors();
  return <View>{value.split('\n').map((line, i) => <Text key={i} style={{ color: c.ink, marginVertical: 2, fontSize: line.startsWith('# ') ? 17 : 13, fontWeight: line.startsWith('# ') ? '700' : '400' }}>{line.replace(/^# /, '').replace(/^- /, '• ').split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, j) => {
    const bold = /^\*\*[^*]+\*\*$/.test(part), italic = /^\*[^*]+\*$/.test(part), code = /^`[^`]+`$/.test(part);
    return <Text key={j} style={bold ? { fontWeight: 'bold' } : italic ? { fontStyle: 'italic' } : code ? { fontFamily: 'monospace', backgroundColor: c.line } : undefined}>{bold ? part.slice(2, -2) : italic || code ? part.slice(1, -1) : part}</Text>;
  })}</Text>)}</View>;
}

export function ProgressRing({
  percent,
  label,
  subtitle,
  color,
  size = 68,
}: {
  percent: number;
  label: string;
  subtitle?: string;
  color?: string;
  size?: number;
}) {
  const c = useColors();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const activeColor = color ?? c.gold;
  const stroke = Math.max(6, Math.round(size * 0.11));
  const innerSize = size - stroke * 2;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`${label}: ${clamped}% concluído`}
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      style={{ alignItems: 'center', width: Math.max(size + 24, 92), marginVertical: 4 }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: stroke,
          borderColor: c.line,
          borderTopColor: clamped >= 15 ? activeColor : c.line,
          borderRightColor: clamped >= 40 ? activeColor : c.line,
          borderBottomColor: clamped >= 65 ? activeColor : c.line,
          borderLeftColor: clamped >= 90 ? activeColor : c.line,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: c.cardPaper,
        }}
      >
        <View
          style={{
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: c.ink, fontSize: 13, fontWeight: '800' }}>{clamped}%</Text>
        </View>
      </View>
      <Text numberOfLines={1} style={{ color: c.ink, fontSize: 12, fontWeight: '700', marginTop: 4, textAlign: 'center' }}>
        {label}
      </Text>
      {!!subtitle && (
        <Text numberOfLines={1} style={{ color: c.muted, fontSize: 11, textAlign: 'center' }}>
          {subtitle}
        </Text>
      )}
    </View>
  );
}
