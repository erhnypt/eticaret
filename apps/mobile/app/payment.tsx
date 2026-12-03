import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, View } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/store/toast';

/** Ödeme sayfası: Stripe Checkout / İyzico formu WebView içinde açılır; sonuç /payments/return ile yakalanır. */
export default function Payment() {
  const { url, orderId } = useLocalSearchParams<{ url: string; orderId: string }>();
  const ref = useRef<React.ComponentRef<typeof WebView>>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const handled = useRef(false);
  const qc = useQueryClient();

  const finish = (status: string | null): void => {
    if (handled.current) return;
    handled.current = true;
    void qc.invalidateQueries({ queryKey: ['cart'] });
    void qc.invalidateQueries({ queryKey: ['orders'] });
    if (status === 'success') router.replace({ pathname: '/orders/[id]', params: { id: orderId } });
    else { useToast.getState().show('Ödeme tamamlanmadı.'); router.replace('/(tabs)/cart'); }
  };

  // Android geri tuşu: önce WebView geçmişi, sonra iptal onayı.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack) { ref.current?.goBack(); return true; }
      Alert.alert('Ödemeyi iptal et?', 'Ödeme işlemi yarım kalacak.', [{ text: 'Devam', style: 'cancel' }, { text: 'İptal Et', style: 'destructive', onPress: () => finish('cancel') }]);
      return true;
    });
    return () => sub.remove();
  }, [canGoBack]);

  const check = (nav: { url: string }): boolean => {
    if (nav.url.includes('/payments/return')) {
      finish(new URL(nav.url).searchParams.get('status'));
      return false;
    }
    return true;
  };

  return (
    <View className="flex-1 bg-white">
      <WebView
        ref={ref}
        source={{ uri: url }}
        onShouldStartLoadWithRequest={check}
        onNavigationStateChange={(n: WebViewNavigation) => setCanGoBack(n.canGoBack)}
        startInLoadingState
        renderLoading={() => <View className="absolute inset-0 items-center justify-center"><ActivityIndicator size="large" /></View>}
        originWhitelist={['https://*', 'http://*']}
      />
    </View>
  );
}
