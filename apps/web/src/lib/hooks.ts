'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AddressDto, CartDto, CheckoutResult, CreateAddressRequest, OrderDto } from '@eticaret/shared-types';
import { api } from './client';
import { useAuth } from './auth-store';

export const useCart = () => {
  const uid = useAuth((s) => s.user?.id);
  return useQuery({ queryKey: ['cart', uid ?? 'guest'], queryFn: () => api.get<CartDto>('/cart') });
};
function useCartMutation<V>(fn: (v: V) => Promise<CartDto>) {
  const qc = useQueryClient();
  const uid = useAuth((s) => s.user?.id);
  return useMutation({ mutationFn: fn, onSuccess: (c) => qc.setQueryData(['cart', uid ?? 'guest'], c) });
}
export const useAddToCart = () => useCartMutation((v: { variantId: string; quantity: number }) => api.post<CartDto>('/cart/items', v));
export const useSetQuantity = () => useCartMutation((v: { variantId: string; quantity: number }) => api.patch<CartDto>(`/cart/items/${v.variantId}`, { quantity: v.quantity }));
export const useRemoveItem = () => useCartMutation((id: string) => api.delete<CartDto>(`/cart/items/${id}`));

export const useAddresses = () => {
  const user = useAuth((s) => s.user);
  return useQuery({ queryKey: ['addresses'], queryFn: () => api.get<AddressDto[]>('/addresses'), enabled: !!user });
};
export const useCreateAddress = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (a: CreateAddressRequest) => api.post<AddressDto>('/addresses', a), onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }) });
};
export const useCheckout = () => useMutation({ mutationFn: (addressId: string) => api.post<CheckoutResult>('/orders/checkout', { addressId }) });
export const useOrders = () => {
  const user = useAuth((s) => s.user);
  return useQuery({ queryKey: ['orders'], queryFn: () => api.page<OrderDto>('/orders', { limit: 50 }), enabled: !!user });
};
export const useOrder = (id: string) =>
  useQuery({ queryKey: ['order', id], queryFn: () => api.get<OrderDto>(`/orders/${id}`), refetchInterval: (q) => (q.state.data?.status === 'PENDING_PAYMENT' ? 3000 : false) });
