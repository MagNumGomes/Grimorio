import { Modal, KeyboardAvoidingView, type ModalProps, View, Text, Pressable } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../theme/ThemeProvider';
import { arcaneTitleFont } from '../theme/typography';

/** Each native modal has its own window and safe-area measurements. */
export function MobileModal({ children, transparent, ...props }: ModalProps) {
  const c = useColors();
  return <Modal {...props} transparent={transparent} statusBarTranslucent navigationBarTranslucent>
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: transparent ? c.overlay : c.paper }}>
        <KeyboardAvoidingView style={{ flex: 1, width: '100%', maxWidth: transparent ? undefined : 960, alignSelf: 'center' }} behavior="padding">
          {children}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  </Modal>;
}

export function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  const c = useColors();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.lineHighlight, backgroundColor: c.cardPaper }}>
    <Text accessible={false} style={{ color: c.goldDark, fontSize: 22 }}>✧</Text>
    <Text accessibilityRole="header" style={{ flex: 1, fontSize: 22, fontFamily: arcaneTitleFont, color: c.ink }}>{title}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Fechar e voltar" onPress={onClose} style={({ pressed }) => ({ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: c.line, opacity: pressed ? 0.6 : 1 })}>
      <Text style={{ fontSize: 20, color: c.ink }}>×</Text>
    </Pressable>
  </View>;
}
