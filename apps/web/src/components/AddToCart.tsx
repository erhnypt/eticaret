'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, cx } from '@eticaret/ui';
import type { ProductVariantDto } from '@eticaret/shared-types';
import { useAddToCart } from '@/lib/hooks';
import { formatPrice } from '@/lib/format';
import { useToast } from '@/lib/toast';

const LABELS: Record<string, string> = { color: 'Renk', size: 'Beden' };

/** Varyant (renk/beden) seçimi + sepete ekleme. Fiyat/stok canlı varyanttan gösterilir. */
export function AddToCart({ variants, basePrice }: { variants: ProductVariantDto[]; basePrice: number }) {
  const [sel, setSel] = useState<Record<string, string>>({});
  const add = useAddToCart();
  const router = useRouter();
  const options = useMemo(() => {
    const m: Record<string, string[]> = {};
    for (const v of variants) for (const [k, val] of Object.entries(v.attributes)) if (!(m[k] ??= []).includes(val)) m[k].push(val);
    return m;
  }, [variants]);
  const complete = Object.keys(options).every((k) => sel[k]);
  const variant = complete ? variants.find((v) => Object.entries(v.attributes).every(([k, val]) => sel[k] === val)) : undefined;
  const available = (k: string, val: string) => variants.some((v) => v.attributes[k] === val && v.stock > 0 && Object.entries(sel).every(([sk, sv]) => sk === k || v.attributes[sk] === sv));

  return (
    <div>
      <p className="text-3xl font-extrabold">{formatPrice(variant?.price ?? basePrice)}</p>
      {Object.entries(options).map(([k, values]) => (
        <div key={k} className="mt-5">
          <p className="mb-2 text-sm font-semibold text-gray-700">{LABELS[k] ?? k}</p>
          <div className="flex flex-wrap gap-2">
            {values.map((val) => (
              <button key={val} type="button" disabled={!available(k, val)} onClick={() => setSel((s) => ({ ...s, [k]: val }))}
                className={cx('rounded-lg border px-4 py-2 text-sm disabled:opacity-40', sel[k] === val ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300')}>{val}</button>
            ))}
          </div>
        </div>
      ))}
      <div className="mt-6 flex gap-3">
        <Button className="h-12 flex-1" disabled={!variant || variant.stock <= 0 || add.isPending}
          onClick={() => add.mutate({ variantId: variant!.id, quantity: 1 }, { onSuccess: () => useToast.getState().show('Sepete eklendi', 'success') })}>
          {variant ? (variant.stock > 0 ? 'Sepete Ekle' : 'Stokta Yok') : 'Seçenekleri Belirleyin'}
        </Button>
        <Button variant="outline" className="h-12" onClick={() => router.push('/cart')}>Sepete Git</Button>
      </div>
      {variant && variant.stock > 0 && variant.stock <= 5 && <p className="mt-2 text-sm text-orange-600">Son {variant.stock} adet!</p>}
    </div>
  );
}
