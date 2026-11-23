import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useColors } from '../theme/ThemeProvider';
import { arcaneTitleFont } from '../theme/typography';

export function FormSection({ title, description, children, initiallyOpen = false }: { title: string; description: string; children: React.ReactNode; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const c = useColors();
  return <View style={{ borderTopWidth: 1, borderColor: c.lineHighlight, marginTop: 8 }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: 64, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}><Text style={{ color: c.ink, fontFamily: arcaneTitleFont, fontSize: 20 }}>{title}</Text><Text style={{ color: c.muted, fontSize: 13, marginTop: 4, lineHeight: 19 }}>{description}</Text></View>
      <Text style={{ color: c.goldDark, fontSize: 24 }}>{open ? '−' : '+'}</Text>
    </Pressable>
    {/* Keep drafts and active recordings mounted while a section is collapsed. */}
    <View style={open ? { paddingBottom: 12 } : { display: 'none' }}>{children}</View>
  </View>;
}
