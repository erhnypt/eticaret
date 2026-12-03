const tl = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
export const formatPrice = (n: number): string => tl.format(n);
export const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: 'Ödeme Bekleniyor', PAID: 'Ödendi', PREPARING: 'Hazırlanıyor', SHIPPED: 'Kargoya Verildi',
  DELIVERED: 'Teslim Edildi', CANCELLED: 'İptal Edildi', REFUNDED: 'İade Edildi',
};
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
