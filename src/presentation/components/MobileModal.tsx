import { Modal, KeyboardAvoidingView, type ModalProps, View, Text, Pressable } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../theme/ThemeProvider';

/** Each native modal has its own window and safe-area measurements. */
export function MobileModal({ children, transparent, ...props }: ModalProps) {
  const c = useColors();
  return <Modal {...props} transparent={transparent} statusBarTranslucent navigationBarTranslucent>
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: transparent ? c.overlay : c.paper }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          {children}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  </Modal>;
}

export function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  const c = useColors();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line }}>
    <Text accessibilityRole="header" style={{ flex: 1, fontSize: 20, fontWeight: '800', color: c.ink }}>{title}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Fechar e voltar" onPress={onClose} style={({ pressed }) => ({ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: c.line, opacity: pressed ? 0.6 : 1 })}>
      <Text style={{ fontSize: 20, color: c.ink }}>×</Text>
    </Pressable>
  </View>;
}
