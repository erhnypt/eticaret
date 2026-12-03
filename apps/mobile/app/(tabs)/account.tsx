import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Screen } from '@/components/ui';
import { api } from '@/lib/api';
import { useToast } from '@/store/toast';

const PRIVACY_URL = `${process.env.EXPO_PUBLIC_WEB_URL ?? 'http://localhost:3000'}/privacy`;
import { useAuth } from '@/store/auth';

export default function Account() {
  const { user, logout } = useAuth();
  const qc = useQueryClient();
  const Row = ({ label, onPress }: { label: string; onPress: () => void }) => (
    <Pressable android_ripple={{ color: '#0001' }} onPress={onPress} className="flex-row justify-between border-b border-gray-100 py-4"><Text className="text-base">{label}</Text><Text className="text-gray-400">›</Text></Pressable>
  );
  return (
    <Screen scroll>
      <Text className="mb-4 text-2xl font-bold text-brand">Hesabım</Text>
      {user ? (
        <View>
          <Text className="text-lg font-semibold">{user.firstName} {user.lastName}</Text>
          <Text className="mb-4 text-gray-500">{user.email}</Text>
          <Row label="Siparişlerim" onPress={() => router.push('/orders')} />
          <Row label="Gizlilik Politikası" onPress={() => void Linking.openURL(PRIVACY_URL)} />
          <View className="mt-6">
            <Button variant="outline" title="Çıkış Yap" onPress={() => { logout(); qc.clear(); }} />
            <View className="h-3" />
            <Button
              variant="outline"
              title="Hesabımı Sil"
              onPress={() => Alert.alert('Hesabı sil', 'Kişisel verileriniz kalıcı olarak silinir. Bu işlem geri alınamaz.', [
                { text: 'Vazgeç', style: 'cancel' },
                { text: 'Sil', style: 'destructive', onPress: () => { api.delete('/auth/account').then(() => { logout(); qc.clear(); useToast.getState().show('Hesabınız silindi', 'success'); }).catch(() => undefined); } },
              ])}
            />
          </View>
        </View>
      ) : (
        <View>
          <Text className="mb-4 text-gray-600">Siparişlerinizi görmek ve hızlı ödeme için giriş yapın.</Text>
          <Button title="Giriş Yap / Kayıt Ol" onPress={() => router.push('/login')} />
          <Row label="Gizlilik Politikası" onPress={() => void Linking.openURL(PRIVACY_URL)} />
        </View>
      )}
    </Screen>
  );
}
