import { Pressable, ScrollView, Text, View } from 'react-native';
import { useColors } from '../theme/ThemeProvider';

/** Keep navigation available while the selected section scrolls. */
export function SectionTabs<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  const c = useColors();
  return <View style={{ borderBottomWidth: 1, borderColor: c.line, backgroundColor: c.cardPaper }}>
    <ScrollView horizontal accessibilityLabel={label} showsHorizontalScrollIndicator contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}>
      {options.map(([key, title]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: key === value }} onPress={() => onChange(key)} style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: key === value ? c.gold : c.line, backgroundColor: key === value ? c.plum : c.cardPaper, opacity: pressed ? 0.7 : 1 })}>
        <Text style={{ color: key === value ? c.goldLight : c.ink, fontSize: 14, fontWeight: '700' }}>{title}</Text>
      </Pressable>)}
    </ScrollView>
  </View>;
}
