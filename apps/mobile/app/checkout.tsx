import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Field, Loading, Screen, shadow } from '@/components/ui';
import { useAddresses, useCart, useCheckout, useCreateAddress } from '@/hooks/queries';
import { API_URL } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { useAuth } from '@/store/auth';

const empty = { title: 'Ev', fullName: '', phone: '', city: '', district: '', addressLine: '', zipCode: '' };

export default function Checkout() {
  const user = useAuth((s) => s.user);
  const { data: cart } = useCart();
  const { data: addresses, isLoading } = useAddresses();
  const createAddress = useCreateAddress();
  const checkout = useCheckout();
  const [selected, setSelected] = useState<string>();
  const [form, setForm] = useState(empty);
  const [adding, setAdding] = useState(false);

  useEffect(() => { if (!user) router.replace({ pathname: '/login', params: { next: '/checkout' } }); }, [user]);
  useEffect(() => { if (!selected && addresses?.length) setSelected((addresses.find((a) => a.isDefault) ?? addresses[0]).id); }, [addresses, selected]);
  useEffect(() => { if (addresses && addresses.length === 0) setAdding(true); }, [addresses]);

  if (isLoading || !cart) return <Loading />;
  const set = (k: keyof typeof form) => (v: string) => setForm((s) => ({ ...s, [k]: v }));
  const formValid = form.fullName && form.phone.length >= 7 && form.city && form.district && form.addressLine.length >= 5;

  const pay = (): void => {
    if (!selected) return;
    // Ödeme sonucu backend'in /payments/return sayfasına döner; WebView bunu yakalar.
    checkout.mutate(
      { addressId: selected, successUrl: `${API_URL}/payments/return?status=success`, cancelUrl: `${API_URL}/payments/return?status=cancel` },
      { onSuccess: (r) => router.replace({ pathname: '/payment', params: { url: r.payment.redirectUrl, orderId: r.order.id } }) },
    );
  };

  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <Text className="mb-2 text-lg font-bold">Teslimat Adresi</Text>
      {addresses?.map((a) => (
        <Pressable key={a.id} onPress={() => setSelected(a.id)} style={shadow} className={`mb-3 rounded-2xl border-2 bg-white p-4 ${selected === a.id ? 'border-brand' : 'border-transparent'}`}>
          <Text className="font-semibold">{a.title} · {a.fullName}</Text>
          <Text className="text-gray-600">{a.addressLine}, {a.district}/{a.city}</Text>
          <Text className="text-gray-500">{a.phone}</Text>
        </Pressable>
      ))}
      {!adding && <Button variant="outline" title="Yeni Adres Ekle" onPress={() => setAdding(true)} />}
      {adding && (
        <View className="mt-2">
          <Field label="Adres Başlığı" value={form.title} onChangeText={set('title')} />
          <Field label="Ad Soyad" value={form.fullName} onChangeText={set('fullName')} autoComplete="name" />
          <Field label="Telefon" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" />
          <Field label="İl" value={form.city} onChangeText={set('city')} />
          <Field label="İlçe" value={form.district} onChangeText={set('district')} />
          <Field label="Açık Adres" value={form.addressLine} onChangeText={set('addressLine')} multiline />
          <Field label="Posta Kodu (opsiyonel)" value={form.zipCode} onChangeText={set('zipCode')} keyboardType="number-pad" />
          <Button title="Adresi Kaydet" disabled={!formValid} loading={createAddress.isPending}
            onPress={() => createAddress.mutate({ ...form, zipCode: form.zipCode || undefined }, { onSuccess: (a) => { setSelected(a.id); setAdding(false); setForm(empty); } })} />
        </View>
      )}
      <View className="my-6 rounded-2xl bg-gray-50 p-4">
        <View className="flex-row justify-between"><Text className="text-gray-600">Ara Toplam ({cart.itemCount} ürün)</Text><Text className="font-semibold">{formatPrice(cart.subtotal)}</Text></View>
        <Text className="mt-1 text-sm text-gray-500">Kargo ücreti ödeme sayfasında hesaplanır (500 ₺ üzeri ücretsiz).</Text>
      </View>
      <Button title="Ödemeye Geç" disabled={!selected || cart.hasIssues} loading={checkout.isPending} onPress={pay} />
    </Screen>
  );
}
