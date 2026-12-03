import { createMMKV } from 'react-native-mmkv';
import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';

/** MMKV şifreleme anahtarı Keychain/Keystore'da (SecureStore) tutulur. */
function encryptionKey(): string {
  const name = 'mmkv_encryption_key';
  let key = SecureStore.getItem(name);
  if (!key) {
    key = randomUUID().replace(/-/g, '');
    SecureStore.setItem(name, key);
  }
  return key;
}

export const storage = createMMKV({ id: 'eticaret', encryptionKey: encryptionKey() });

export const getGuestSessionId = (): string => {
  let id = storage.getString('guestSessionId');
  if (!id) {
    id = randomUUID();
    storage.set('guestSessionId', id);
  }
  return id;
};
