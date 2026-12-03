import { useMemo, useState } from 'react';
import { Dimensions, FlatList, Image, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Loading, Screen } from '@/components/ui';
import { useAddToCart, useProduct } from '@/hooks/queries';
import { formatPrice } from '@/lib/format';
import { useToast } from '@/store/toast';

const W = Dimensions.get('window').width;

export default function ProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: p, isLoading } = useProduct(slug);
  const add = useAddToCart();
  const [sel, setSel] = useState<Record<string, string>>({});

  // Varyant seçenekleri (renk/beden...) attribute'lardan türetilir.
  const options = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const v of p?.variants ?? []) for (const [k, val] of Object.entries(v.attributes)) if (!(map[k] ??= []).includes(val)) map[k].push(val);
    return map;
  }, [p]);
  const variant = p?.variants.find((v) => Object.entries(v.attributes).every(([k, val]) => sel[k] === val) && Object.keys(options).every((k) => sel[k]));
  const inStock = (k: string, val: string) => p!.variants.some((v) => v.attributes[k] === val && v.stock > 0 && Object.entries(sel).every(([sk, sv]) => sk === k || v.attributes[sk] === sv));

  if (isLoading || !p) return <Loading />;
  const labels: Record<string, string> = { color: 'Renk', size: 'Beden' };

  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <FlatList horizontal pagingEnabled data={p.images} keyExtractor={(i) => i.id} showsHorizontalScrollIndicator={false} className="-mx-4"
        renderItem={({ item }) => <Image source={{ uri: item.url }} style={{ width: W, height: W }} />} />
      <Text className="mt-4 text-xl font-bold text-gray-900">{p.title}</Text>
      <Text className="mt-1 text-2xl font-bold text-brand">{formatPrice(variant?.price ?? p.basePrice)}</Text>
      {Object.entries(options).map(([k, values]) => (
        <View key={k} className="mt-4">
          <Text className="mb-2 font-semibold text-gray-700">{labels[k] ?? k}</Text>
          <View className="flex-row flex-wrap gap-2">
            {values.map((val) => {
              const active = sel[k] === val;
              const ok = inStock(k, val);
              return (
                <Pressable key={val} disabled={!ok} onPress={() => setSel((s) => ({ ...s, [k]: val }))}
                  className={`rounded-xl border px-4 py-2 ${active ? 'border-brand bg-brand' : 'border-gray-300'} ${ok ? '' : 'opacity-40'}`}>
                  <Text className={active ? 'text-white' : 'text-gray-800'}>{val}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <Text className="mt-4 leading-6 text-gray-600">{p.description}</Text>
      <View className="mt-6">
        <Button
          title={variant ? (variant.stock > 0 ? 'Sepete Ekle' : 'Stokta Yok') : 'Seçenekleri Belirleyin'}
          disabled={!variant || variant.stock <= 0}
          loading={add.isPending}
          onPress={() => add.mutate({ variantId: variant!.id, quantity: 1 }, { onSuccess: () => { useToast.getState().show('Sepete eklendi', 'success'); } })}
        />
        <View className="h-3" />
        <Button variant="outline" title="Sepete Git" onPress={() => router.push('/(tabs)/cart')} />
      </View>
    </Screen>
  );
}
