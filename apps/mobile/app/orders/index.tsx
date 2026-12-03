import { FlatList, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Empty, Loading, Screen, shadow } from '@/components/ui';
import { useOrders } from '@/hooks/queries';
import { formatPrice, STATUS_LABELS } from '@/lib/format';

export default function Orders() {
  const { data, isLoading, refetch, isRefetching } = useOrders();
  if (isLoading) return <Loading />;
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <FlatList
        data={data?.items}
        keyExtractor={(o) => o.id}
        contentContainerClassName="p-4"
        refreshing={isRefetching}
        onRefresh={refetch}
        ListEmptyComponent={<Empty title="Henüz siparişiniz yok." />}
        renderItem={({ item: o }) => (
          <Pressable android_ripple={{ color: '#0001' }} style={shadow} className="mb-3 rounded-2xl bg-white p-4" onPress={() => router.push({ pathname: '/orders/[id]', params: { id: o.id } })}>
            <View className="flex-row justify-between"><Text className="font-semibold">{o.orderNumber}</Text><Text className="text-brand">{STATUS_LABELS[o.status]}</Text></View>
            <Text className="mt-1 text-gray-500">{new Date(o.createdAt).toLocaleDateString('tr-TR')} · {o.items.length} kalem</Text>
            <Text className="mt-1 font-bold">{formatPrice(o.totalAmount)}</Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}
