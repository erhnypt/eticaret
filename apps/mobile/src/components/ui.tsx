import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, PressableProps, ScrollView, Text, TextInput, TextInputProps, View } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { ReactNode } from 'react';
import { useToast } from '@/store/toast';

/** iOS gölgesi + Android elevation birlikte. */
export const shadow = { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 } as const;

/** Safe area + klavye davranışı (iOS: padding, Android: windowSoftInputMode ile sistem yönetir). */
export function Screen({ children, scroll = false, edges = ['top', 'left', 'right'] }: { children: ReactNode; scroll?: boolean; edges?: Edge[] }) {
  return (
    <SafeAreaView edges={edges} className="flex-1 bg-white">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? <ScrollView contentContainerClassName="p-4 pb-10" keyboardShouldPersistTaps="handled">{children}</ScrollView> : children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Button({ title, loading, variant = 'primary', ...rest }: PressableProps & { title: string; loading?: boolean; variant?: 'primary' | 'outline' }) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: primary ? '#ffffff33' : '#00000011' }}
      disabled={loading || rest.disabled}
      className={`h-12 items-center justify-center rounded-xl px-4 overflow-hidden ${primary ? 'bg-brand' : 'border border-gray-300 bg-white'} ${rest.disabled || loading ? 'opacity-50' : 'active:opacity-80'}`}
      {...rest}
    >
      {loading ? <ActivityIndicator color={primary ? '#fff' : '#111'} /> : <Text className={`text-base font-semibold ${primary ? 'text-white' : 'text-brand'}`}>{title}</Text>}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, ...rest } = props;
  return (
    <View className="mb-3">
      <Text className="mb-1 text-sm text-gray-600">{label}</Text>
      <TextInput className="h-12 rounded-xl border border-gray-300 px-3 text-base text-gray-900" placeholderTextColor="#9ca3af" {...rest} />
    </View>
  );
}

export const Loading = () => <View className="flex-1 items-center justify-center"><ActivityIndicator size="large" color="#111827" /></View>;

export function Empty({ title, action }: { title: string; action?: ReactNode }) {
  return <View className="flex-1 items-center justify-center gap-4 p-8"><Text className="text-center text-base text-gray-500">{title}</Text>{action}</View>;
}

export function ToastHost() {
  const { message, kind, hide } = useToast();
  if (!message) return null;
  return (
    <Pressable onPress={hide} style={shadow} className={`absolute left-4 right-4 top-14 z-50 rounded-xl px-4 py-3 ${kind === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>
      <Text className="text-white">{message}</Text>
    </Pressable>
  );
}
