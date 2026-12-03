import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { Href, router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { AuthResult } from '@eticaret/shared-types';
import { Button, Field, Screen } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_IOS = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const GOOGLE_ANDROID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
const GOOGLE_WEB = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const googleConfigured = Boolean(GOOGLE_IOS || GOOGLE_ANDROID || GOOGLE_WEB);

function GoogleButton({ onToken }: { onToken: (idToken: string) => void }) {
  const [request, response, prompt] = Google.useIdTokenAuthRequest({ iosClientId: GOOGLE_IOS, androidClientId: GOOGLE_ANDROID, webClientId: GOOGLE_WEB });
  useEffect(() => {
    if (response?.type === 'success' && response.params.id_token) onToken(response.params.id_token);
  }, [response, onToken]);
  return <Button variant="outline" title="Google ile devam et" disabled={!request} onPress={() => void prompt()} />;
}

export default function Login() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const setSession = useAuth((s) => s.setSession);
  const qc = useQueryClient();
  const [register, setRegister] = useState(false);
  const [f, setF] = useState({ email: '', password: '', firstName: '', lastName: '' });
  const [appleAvailable, setAppleAvailable] = useState(false);
  useEffect(() => { if (Platform.OS === 'ios') void AppleAuthentication.isAvailableAsync().then(setAppleAvailable); }, []);

  const done = (r: AuthResult): void => {
    setSession(r);
    void qc.invalidateQueries(); // sepet misafirden üyeye birleşti
    if (next) router.replace(next as Href); else router.back();
  };
  const submit = useMutation({
    mutationFn: () => api.post<AuthResult>(register ? '/auth/register' : '/auth/login', register ? f : { email: f.email, password: f.password }),
    onSuccess: done,
  });
  const social = useMutation({ mutationFn: (v: { provider: 'apple' | 'google'; body: object }) => api.post<AuthResult>(`/auth/oauth/${v.provider}`, v.body), onSuccess: done });

  const apple = async (): Promise<void> => {
    try {
      const c = await AppleAuthentication.signInAsync({ requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL] });
      if (c.identityToken) social.mutate({ provider: 'apple', body: { idToken: c.identityToken, firstName: c.fullName?.givenName ?? undefined, lastName: c.fullName?.familyName ?? undefined } });
    } catch (e) {
      if ((e as { code?: string }).code !== 'ERR_REQUEST_CANCELED') throw e;
    }
  };

  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  const valid = f.email && f.password.length >= 8 && (!register || (f.firstName && f.lastName));

  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <Text className="mb-4 text-2xl font-bold text-brand">{register ? 'Kayıt Ol' : 'Giriş Yap'}</Text>
      {register && (<><Field label="Ad" value={f.firstName} onChangeText={set('firstName')} autoComplete="given-name" /><Field label="Soyad" value={f.lastName} onChangeText={set('lastName')} autoComplete="family-name" /></>)}
      <Field label="E-posta" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Şifre (en az 8 karakter)" value={f.password} onChangeText={set('password')} secureTextEntry autoComplete={register ? 'new-password' : 'current-password'} />
      <Button title={register ? 'Kayıt Ol' : 'Giriş Yap'} disabled={!valid} loading={submit.isPending} onPress={() => submit.mutate()} />
      <Text onPress={() => setRegister((r) => !r)} className="my-4 text-center text-brand underline">{register ? 'Hesabım var, giriş yap' : 'Hesabın yok mu? Kayıt ol'}</Text>
      <View className="gap-3">
        {appleAvailable && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={12}
            style={{ height: 48 }}
            onPress={() => void apple()}
          />
        )}
        {googleConfigured && <GoogleButton onToken={(idToken) => social.mutate({ provider: 'google', body: { idToken } })} />}
      </View>
    </Screen>
  );
}
