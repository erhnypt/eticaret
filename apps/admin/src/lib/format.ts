const tl = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
export const formatPrice = (n: number): string => tl.format(n);
export const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: 'Ödeme Bekleniyor', PAID: 'Ödendi', PREPARING: 'Hazırlanıyor', SHIPPED: 'Kargoya Verildi',
  DELIVERED: 'Teslim Edildi', CANCELLED: 'İptal Edildi', REFUNDED: 'İade Edildi',
};
/** Backend durum makinesiyle aynı: izin verilen sonraki durumlar. */
export const NEXT_STATUS: Record<string, string[]> = {
  PENDING_PAYMENT: ['CANCELLED'], PAID: ['PREPARING', 'CANCELLED', 'REFUNDED'], PREPARING: ['SHIPPED', 'CANCELLED', 'REFUNDED'],
  SHIPPED: ['DELIVERED'], DELIVERED: ['REFUNDED'], CANCELLED: [], REFUNDED: [],
};
