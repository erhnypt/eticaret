import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { api } from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** İzin ister, yerel FCM/APNs cihaz token'ını alır ve backend'e kaydeder. Sessizce başarısız olabilir (simülatör, izin reddi). */
export async function registerPushToken(): Promise<void> {
  if (!Device.isDevice) return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Genel', importance: Notifications.AndroidImportance.DEFAULT });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return;
    const { data } = await Notifications.getDevicePushTokenAsync();
    await api.post('/auth/device-token', { token: String(data), platform: Platform.OS === 'ios' ? 'ios' : 'android' });
  } catch {
    /* push opsiyonel: hata kullanıcıya gösterilmez */
  }
}
