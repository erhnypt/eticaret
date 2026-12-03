import '../global.css';
import { useEffect } from 'react';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiClientError } from '@/lib/api';
import { registerPushToken } from '@/lib/push';
import { useAuth } from '@/store/auth';
import { useToast } from '@/store/toast';
import { ToastHost } from '@/components/ui';

// Hata yönetimi: tüm query/mutation hataları kullanıcı dostu toast olarak gösterilir.
const onError = (e: unknown): void => useToast.getState().show(e instanceof ApiClientError ? e.message : 'Bir hata oluştu.');
const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

export default function RootLayout() {
  const userId = useAuth((s) => s.user?.id);
  useEffect(() => {
    if (userId) void registerPushToken();
  }, [userId]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerBackTitle: 'Geri' }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="products" options={{ title: 'Ürünler' }} />
          <Stack.Screen name="product/[slug]" options={{ title: 'Ürün Detayı' }} />
          <Stack.Screen name="login" options={{ title: 'Giriş', presentation: 'modal' }} />
          <Stack.Screen name="checkout" options={{ title: 'Ödeme' }} />
          <Stack.Screen name="payment" options={{ title: 'Güvenli Ödeme', gestureEnabled: false }} />
          <Stack.Screen name="orders/index" options={{ title: 'Siparişlerim' }} />
          <Stack.Screen name="orders/[id]" options={{ title: 'Sipariş Detayı' }} />
        </Stack>
        <ToastHost />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
