import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AddressDto, CartDto, CategoryNode, CheckoutResult, CreateAddressRequest, OrderDto, ProductDetail, ProductListItem, ProductQuery } from '@eticaret/shared-types';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';

export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: () => api.get<CategoryNode[]>('/categories'), staleTime: 5 * 60_000 });

export const useProducts = (filters: Omit<ProductQuery, 'page'>) =>
  useInfiniteQuery({
    queryKey: ['products', filters],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.page<ProductListItem>('/products', { ...filters, page: pageParam, limit: 20 }),
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
  });

export const useProduct = (slug: string) => useQuery({ queryKey: ['product', slug], queryFn: () => api.get<ProductDetail>(`/products/${slug}`) });

export const useCart = () => {
  const userId = useAuth((s) => s.user?.id);
  return useQuery({ queryKey: ['cart', userId ?? 'guest'], queryFn: () => api.get<CartDto>('/cart') });
};

function useCartMutation<V>(fn: (v: V) => Promise<CartDto>) {
  const qc = useQueryClient();
  const userId = useAuth((s) => s.user?.id);
  return useMutation({ mutationFn: fn, onSuccess: (cart) => qc.setQueryData(['cart', userId ?? 'guest'], cart) });
}
export const useAddToCart = () => useCartMutation((v: { variantId: string; quantity: number }) => api.post<CartDto>('/cart/items', v));
export const useSetQuantity = () => useCartMutation((v: { variantId: string; quantity: number }) => api.patch<CartDto>(`/cart/items/${v.variantId}`, { quantity: v.quantity }));
export const useRemoveFromCart = () => useCartMutation((variantId: string) => api.delete<CartDto>(`/cart/items/${variantId}`));

export const useAddresses = () => {
  const user = useAuth((s) => s.user);
  return useQuery({ queryKey: ['addresses'], queryFn: () => api.get<AddressDto[]>('/addresses'), enabled: !!user });
};
export const useCreateAddress = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (a: CreateAddressRequest) => api.post<AddressDto>('/addresses', a), onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }) });
};

export const useCheckout = () => useMutation({ mutationFn: (v: { addressId: string; successUrl: string; cancelUrl: string }) => api.post<CheckoutResult>('/orders/checkout', v) });

export const useOrders = () => {
  const user = useAuth((s) => s.user);
  return useQuery({ queryKey: ['orders'], queryFn: () => api.page<OrderDto>('/orders', { limit: 50 }), enabled: !!user });
};
export const useOrder = (id: string) =>
  useQuery({
    queryKey: ['order', id],
    queryFn: () => api.get<OrderDto>(`/orders/${id}`),
    // Webhook gecikebilir: ödeme beklerken sorgula.
    refetchInterval: (q) => (q.state.data?.status === 'PENDING_PAYMENT' ? 3000 : false),
  });
