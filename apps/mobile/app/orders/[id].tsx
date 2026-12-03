import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Loading, Screen } from '@/components/ui';
import { useOrder } from '@/hooks/queries';
import { formatPrice, STATUS_LABELS } from '@/lib/format';

const STEPS = ['PAID', 'PREPARING', 'SHIPPED', 'DELIVERED'];

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: o } = useOrder(id);
  if (!o) return <Loading />;
  const stepIndex = STEPS.indexOf(o.status);
  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <Text className="text-xl font-bold">{o.orderNumber}</Text>
      <Text className="mb-4 text-brand">{STATUS_LABELS[o.status]}{o.status === 'PENDING_PAYMENT' ? ' …' : ''}</Text>
      {stepIndex >= 0 && (
        <View className="mb-4 flex-row">{STEPS.map((s, i) => <View key={s} className="flex-1 items-center"><View className={`h-2 w-full ${i <= stepIndex ? 'bg-brand' : 'bg-gray-200'}`} /><Text className="mt-1 text-xs text-gray-600">{STATUS_LABELS[s]}</Text></View>)}</View>
      )}
      {o.trackingNumber && <Text className="mb-4">Kargo takip no: <Text className="font-semibold">{o.trackingNumber}</Text></Text>}
      {o.items.map((i) => (
        <View key={i.id} className="flex-row justify-between border-b border-gray-100 py-3">
          <View className="flex-1"><Text>{i.productTitle}</Text><Text className="text-sm text-gray-500">{i.variantName} × {i.quantity}</Text></View>
          <Text>{formatPrice(i.unitPrice * i.quantity)}</Text>
        </View>
      ))}
      <View className="mt-4 flex-row justify-between"><Text className="text-gray-600">Kargo</Text><Text>{o.shippingCost ? formatPrice(o.shippingCost) : 'Ücretsiz'}</Text></View>
      <View className="mt-1 flex-row justify-between"><Text className="font-bold">Toplam</Text><Text className="font-bold">{formatPrice(o.totalAmount)}</Text></View>
      <Text className="mb-1 mt-6 font-semibold">Teslimat Adresi</Text>
      <Text className="text-gray-600">{o.shippingAddress.fullName}{'\n'}{o.shippingAddress.addressLine}{'\n'}{o.shippingAddress.district}/{o.shippingAddress.city}</Text>
    </Screen>
  );
}
