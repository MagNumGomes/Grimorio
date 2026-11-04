import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useColors } from '../theme/ThemeProvider';

export function FormSection({ title, description, children, initiallyOpen = false }: { title: string; description: string; children: React.ReactNode; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const c = useColors();
  return <View style={{ borderTopWidth: 1, borderColor: c.line, marginTop: 8 }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: 64, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}><Text style={{ color: c.ink, fontWeight: '700', fontSize: 16 }}>{title}</Text><Text style={{ color: c.muted, fontSize: 13, marginTop: 4 }}>{description}</Text></View>
      <Text style={{ color: c.goldDark, fontSize: 24 }}>{open ? '−' : '+'}</Text>
    </Pressable>
    {/* Keep drafts and active recordings mounted while a section is collapsed. */}
    <View style={open ? { paddingBottom: 12 } : { display: 'none' }}>{children}</View>
  </View>;
}
