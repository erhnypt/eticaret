import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { CategoryNode } from '@eticaret/shared-types';
import { Loading, Screen } from '@/components/ui';
import { useCategories } from '@/hooks/queries';

function Node({ node, depth }: { node: CategoryNode; depth: number }) {
  return (
    <View>
      <Pressable
        android_ripple={{ color: '#0001' }}
        onPress={() => router.push({ pathname: '/products', params: { category: node.slug, title: node.name } })}
        style={{ paddingLeft: 16 + depth * 20 }}
        className="border-b border-gray-100 py-4 pr-4"
      >
        <Text className={depth === 0 ? 'text-lg font-semibold text-brand' : 'text-base text-gray-700'}>{node.name}</Text>
      </Pressable>
      {node.children.map((c) => <Node key={c.id} node={c} depth={depth + 1} />)}
    </View>
  );
}

export default function Categories() {
  const { data, isLoading } = useCategories();
  return (
    <Screen>
      <Text className="px-4 pb-2 pt-2 text-2xl font-bold text-brand">Kategoriler</Text>
      {isLoading ? <Loading /> : <ScrollView>{data?.map((n) => <Node key={n.id} node={n} depth={0} />)}</ScrollView>}
    </Screen>
  );
}
