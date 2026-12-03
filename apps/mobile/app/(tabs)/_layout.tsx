import type { ColorValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useCart } from '@/hooks/queries';

export default function TabsLayout() {
  const { data: cart } = useCart();
  const icon = (name: keyof typeof Ionicons.glyphMap) => ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={name} color={color as string} size={size} />;
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#f97316' }}>
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="categories" options={{ title: 'Kategoriler', tabBarIcon: icon('grid-outline') }} />
      <Tabs.Screen name="cart" options={{ title: 'Sepetim', tabBarIcon: icon('cart-outline'), tabBarBadge: cart?.itemCount || undefined }} />
      <Tabs.Screen name="account" options={{ title: 'Hesabım', tabBarIcon: icon('person-outline') }} />
    </Tabs>
  );
}
