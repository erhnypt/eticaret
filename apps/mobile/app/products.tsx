import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import type { ProductSort } from '@eticaret/shared-types';
import { Empty, Loading, Screen } from '@/components/ui';
import { ProductCard } from '@/components/ProductCard';
import { useProducts } from '@/hooks/queries';

const SORTS: { key: ProductSort; label: string }[] = [
  { key: 'newest', label: 'Yeni' },
  { key: 'price_asc', label: 'Fiyat ↑' },
  { key: 'price_desc', label: 'Fiyat ↓' },
];
const PRICES: { label: string; min?: number; max?: number }[] = [
  { label: 'Tümü' }, { label: '0–500 ₺', max: 500 }, { label: '500–1000 ₺', min: 500, max: 1000 }, { label: '1000 ₺+', min: 1000 },
];

export default function ProductsScreen() {
  const { category, title } = useLocalSearchParams<{ category?: string; title?: string }>();
  const [sort, setSort] = useState<ProductSort>('newest');
  const [price, setPrice] = useState(0);
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useProducts({ category, sort, minPrice: PRICES[price].min, maxPrice: PRICES[price].max });
  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
    <Pressable onPress={onPress} className={`mr-2 rounded-full px-3 py-1.5 ${active ? 'bg-brand' : 'bg-gray-100'}`}>
      <Text className={active ? 'text-white' : 'text-gray-700'}>{label}</Text>
    </Pressable>
  );
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: title ?? 'Ürünler' }} />
      <View className="px-4 pt-3">
        <View className="mb-2 flex-row">{SORTS.map((s) => <Chip key={s.key} label={s.label} active={sort === s.key} onPress={() => setSort(s.key)} />)}</View>
        <View className="mb-1 flex-row flex-wrap">{PRICES.map((p, i) => <Chip key={p.label} label={p.label} active={price === i} onPress={() => setPrice(i)} />)}</View>
      </View>
      {isLoading ? <Loading /> : (
        <FlatList
          data={items}
          keyExtractor={(p) => p.id}
          numColumns={2}
          contentContainerClassName="px-2.5 pb-6"
          renderItem={({ item }) => <ProductCard product={item} />}
          onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
          ListEmptyComponent={<Empty title="Bu filtrelerle ürün bulunamadı." />}
        />
      )}
    </Screen>
  );
}
