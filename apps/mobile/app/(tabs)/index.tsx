import { useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { Empty, Loading, Screen } from '@/components/ui';
import { ProductCard } from '@/components/ProductCard';
import { useProducts } from '@/hooks/queries';

export default function Home() {
  const [q, setQ] = useState('');
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, isRefetching } = useProducts({ q: q.trim() || undefined, sort: 'newest' });
  const items = data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <Screen>
      <View className="px-4 pb-2 pt-2">
        <Text className="mb-2 text-2xl font-bold text-brand">Keşfet</Text>
        <TextInput value={q} onChangeText={setQ} placeholder="Ürün ara…" returnKeyType="search" className="h-11 rounded-xl bg-gray-100 px-4 text-base" />
      </View>
      {isLoading ? <Loading /> : (
        <FlatList
          data={items}
          keyExtractor={(p) => p.id}
          numColumns={2}
          contentContainerClassName="px-2.5 pb-6"
          renderItem={({ item }) => <ProductCard product={item} />}
          onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
          onEndReachedThreshold={0.5}
          refreshing={isRefetching}
          onRefresh={refetch}
          ListEmptyComponent={<Empty title="Ürün bulunamadı." />}
        />
      )}
    </Screen>
  );
}
