import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'E-Ticaret',
  slug: 'eticaret',
  version: '1.0.0',
  scheme: 'myapp',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: 'com.eticaret.app',
    supportsTablet: true,
    usesAppleSignIn: true, // App Store Guideline 4.8: sosyal giriş varsa Apple ile giriş zorunlu
    associatedDomains: ['applinks:example.com'], // Universal Links: gerçek alan adıyla değiştirin
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: 'com.eticaret.app',
    intentFilters: [
      { action: 'VIEW', autoVerify: true, data: [{ scheme: 'https', host: 'example.com', pathPrefix: '/product' }], category: ['BROWSABLE', 'DEFAULT'] },
    ],
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-web-browser',
    'expo-apple-authentication',
    ['expo-notifications', { color: '#111827' }],
  ],
  experiments: { typedRoutes: true },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    eas: { projectId: process.env.EAS_PROJECT_ID },
  },
};

export default config;
