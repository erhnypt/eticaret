import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

interface SeedVariant { sku: string; color: string; size: string; price: number; stock: number }
interface SeedProduct { title: string; slug: string; description: string; basePrice: number; category: string; variants: SeedVariant[] }

const categories: { name: string; slug: string; parent?: string }[] = [
  { name: 'Giyim', slug: 'giyim' },
  { name: 'Erkek Giyim', slug: 'erkek-giyim', parent: 'giyim' },
  { name: 'Kadın Giyim', slug: 'kadin-giyim', parent: 'giyim' },
  { name: 'Ayakkabı', slug: 'ayakkabi' },
  { name: 'Elektronik', slug: 'elektronik' },
];

const sizes = ['S', 'M', 'L'];
const colors: [string, string][] = [['Siyah', 'black'], ['Beyaz', 'white']];
const clothingVariants = (prefix: string, price: number): SeedVariant[] =>
  colors.flatMap(([color, c]) => sizes.map((size) => ({ sku: `${prefix}-${c}-${size}`.toUpperCase(), color, size, price, stock: 25 })));

const products: SeedProduct[] = [
  { title: 'Basic Pamuklu Tişört', slug: 'basic-pamuklu-tisort', description: '%100 pamuklu, rahat kesim tişört.', basePrice: 249.9, category: 'erkek-giyim', variants: clothingVariants('TS-ERK', 249.9) },
  { title: 'Slim Fit Kot Pantolon', slug: 'slim-fit-kot-pantolon', description: 'Esnek kumaşlı slim fit kot.', basePrice: 799.9, category: 'erkek-giyim', variants: clothingVariants('KOT-ERK', 799.9) },
  { title: 'Oversize Sweatshirt', slug: 'oversize-sweatshirt', description: 'İçi şardonlu oversize sweatshirt.', basePrice: 549.9, category: 'kadin-giyim', variants: clothingVariants('SW-KAD', 549.9) },
  { title: 'Midi Elbise', slug: 'midi-elbise', description: 'Günlük kullanıma uygun midi boy elbise.', basePrice: 899.9, category: 'kadin-giyim', variants: clothingVariants('EL-KAD', 899.9) },
  {
    title: 'Koşu Ayakkabısı', slug: 'kosu-ayakkabisi', description: 'Hafif ve nefes alan koşu ayakkabısı.', basePrice: 1499.9, category: 'ayakkabi',
    variants: ['40', '41', '42', '43'].map((size) => ({ sku: `KOSU-${size}`, color: 'Siyah', size, price: 1499.9, stock: 10 })),
  },
  {
    title: 'Kablosuz Kulaklık', slug: 'kablosuz-kulaklik', description: 'Aktif gürültü engelleme, 30 saat pil ömrü.', basePrice: 2199.9, category: 'elektronik',
    variants: [{ sku: 'KULAKLIK-BLK', color: 'Siyah', size: 'Standart', price: 2199.9, stock: 40 }],
  },
];

async function main(): Promise<void> {
  const ids = new Map<string, string>();
  for (const c of categories) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, parentId: c.parent ? ids.get(c.parent) : null },
      create: { name: c.name, slug: c.slug, parentId: c.parent ? ids.get(c.parent) : null },
    });
    ids.set(c.slug, row.id);
  }

  for (const p of products) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: { title: p.title, description: p.description, basePrice: p.basePrice, categoryId: ids.get(p.category)! },
      create: {
        title: p.title, slug: p.slug, description: p.description, basePrice: p.basePrice, categoryId: ids.get(p.category)!,
        images: { create: [{ url: `https://picsum.photos/seed/${p.slug}/800/800`, sortOrder: 0 }] },
      },
    });
    for (const v of p.variants) {
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: { name: `${v.color} / ${v.size}`, attributes: { color: v.color, size: v.size }, price: v.price },
        create: { productId: product.id, sku: v.sku, name: `${v.color} / ${v.size}`, attributes: { color: v.color, size: v.size }, price: v.price, stock: v.stock },
      });
    }
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin12345!';
  await prisma.user.upsert({
    where: { email: 'admin@eticaret.local' },
    update: {},
    create: { email: 'admin@eticaret.local', passwordHash: await bcrypt.hash(adminPassword, 12), firstName: 'Admin', lastName: 'User', role: 'SUPER_ADMIN' },
  });
  console.log(`Seed tamam: ${categories.length} kategori, ${products.length} ürün, admin@eticaret.local`);
}

main().finally(() => prisma.$disconnect());
