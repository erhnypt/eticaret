import { Image, Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import type { ProductListItem } from '@eticaret/shared-types';
import { formatPrice } from '@/lib/format';
import { shadow } from './ui';

export function ProductCard({ product }: { product: ProductListItem }) {
  return (
    <Link href={{ pathname: '/product/[slug]', params: { slug: product.slug } }} asChild>
      <Pressable android_ripple={{ color: '#0001' }} style={shadow} className="m-1.5 flex-1 overflow-hidden rounded-2xl bg-white">
        {product.imageUrl ? <Image source={{ uri: product.imageUrl }} className="aspect-square w-full bg-gray-100" /> : <View className="aspect-square w-full bg-gray-100" />}
        <View className="p-3">
          <Text numberOfLines={2} className="text-sm text-gray-800">{product.title}</Text>
          <Text className="mt-1 text-base font-bold text-brand">{formatPrice(product.basePrice)}</Text>
        </View>
      </Pressable>
    </Link>
  );
}
