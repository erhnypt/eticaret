import { FlatList, Image, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Empty, Loading, Screen, shadow } from '@/components/ui';
import { useCart, useRemoveFromCart, useSetQuantity } from '@/hooks/queries';
import { formatPrice } from '@/lib/format';
import { useAuth } from '@/store/auth';

export default function Cart() {
  const { data: cart, isLoading } = useCart();
  const setQty = useSetQuantity();
  const remove = useRemoveFromCart();
  const user = useAuth((s) => s.user);

  if (isLoading) return <Screen><Loading /></Screen>;
  if (!cart || cart.items.length === 0) return <Screen><Empty title="Sepetiniz boş." action={<Button title="Alışverişe Başla" onPress={() => router.push('/(tabs)')} />} /></Screen>;

  return (
    <Screen>
      <Text className="px-4 pb-2 pt-2 text-2xl font-bold text-brand">Sepetim</Text>
      <FlatList
        data={cart.items}
        keyExtractor={(i) => i.variantId}
        contentContainerClassName="px-4 pb-4"
        renderItem={({ item }) => (
          <View style={shadow} className="mb-3 flex-row rounded-2xl bg-white p-3">
            {item.imageUrl ? <Image source={{ uri: item.imageUrl }} className="h-20 w-20 rounded-xl bg-gray-100" /> : <View className="h-20 w-20 rounded-xl bg-gray-100" />}
            <View className="ml-3 flex-1">
              <Text numberOfLines={1} className="font-semibold text-gray-900">{item.productTitle}</Text>
              <Text className="text-sm text-gray-500">{item.variantName}</Text>
              {item.issue && <Text className="text-sm text-red-600">{item.issue === 'OUT_OF_STOCK' ? 'Stokta yok' : `Stokta yalnızca ${item.stock} adet var`}</Text>}
              <View className="mt-2 flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <Pressable android_ripple={{ color: '#0002', borderless: true }} hitSlop={8} className="h-8 w-8 items-center justify-center rounded-full bg-gray-100"
                    onPress={() => (item.quantity > 1 ? setQty.mutate({ variantId: item.variantId, quantity: item.quantity - 1 }) : remove.mutate(item.variantId))}>
                    <Text className="text-lg">−</Text>
                  </Pressable>
                  <Text className="mx-3 w-5 text-center font-semibold">{item.quantity}</Text>
                  <Pressable android_ripple={{ color: '#0002', borderless: true }} hitSlop={8} className="h-8 w-8 items-center justify-center rounded-full bg-gray-100"
                    onPress={() => setQty.mutate({ variantId: item.variantId, quantity: item.quantity + 1 })}>
                    <Text className="text-lg">+</Text>
                  </Pressable>
                </View>
                <Text className="font-bold text-brand">{formatPrice(item.lineTotal)}</Text>
              </View>
            </View>
            <Pressable hitSlop={8} onPress={() => remove.mutate(item.variantId)}><Text className="text-gray-400">✕</Text></Pressable>
          </View>
        )}
      />
      <View style={shadow} className="rounded-t-3xl bg-white p-4">
        <View className="mb-3 flex-row justify-between"><Text className="text-gray-600">Ara Toplam</Text><Text className="text-lg font-bold">{formatPrice(cart.subtotal)}</Text></View>
        <Button
          title={user ? 'Ödemeye Geç' : 'Giriş Yap ve Öde'}
          disabled={cart.hasIssues}
          onPress={() => router.push(user ? '/checkout' : { pathname: '/login', params: { next: '/checkout' } })}
        />
      </View>
    </Screen>
  );
}
