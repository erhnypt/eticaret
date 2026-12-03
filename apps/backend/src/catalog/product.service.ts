import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@eticaret/database';
import type { ProductDetail, ProductListItem, ProductVariantDto } from '@eticaret/shared-types';
import { Paginated } from '../common/interceptors/response.interceptor';
import { PrismaService } from '../prisma/prisma.module';
import { CategoryService } from './category.service';
import { CreateProductDto, CreateVariantDto, ProductQueryDto, UpdateProductDto, UpdateVariantDto } from './dto/catalog.dto';

const detailInclude = {
  category: { select: { id: true, name: true, slug: true } },
  variants: { orderBy: { name: 'asc' } },
  images: { orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.ProductInclude;
type ProductWithDetail = Prisma.ProductGetPayload<{ include: typeof detailInclude }>;

const listInclude = { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } satisfies Prisma.ProductInclude;
type ProductWithImage = Prisma.ProductGetPayload<{ include: typeof listInclude }>;

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService, private readonly categories: CategoryService) {}

  async list(query: ProductQueryDto): Promise<Paginated<ProductListItem>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.ProductWhereInput = { isActive: true };

    if (query.category) {
      const ids = await this.categories.idsWithDescendants(query.category);
      where.categoryId = { in: ids ?? [] };
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.basePrice = { gte: query.minPrice, lte: query.maxPrice };
    }
    if (query.q?.trim()) {
      const q = query.q.trim();
      where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }];
    }
    const orderBy: Prisma.ProductOrderByWithRelationInput =
      query.sort === 'price_asc' ? { basePrice: 'asc' } : query.sort === 'price_desc' ? { basePrice: 'desc' } : { createdAt: 'desc' };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({ where, orderBy: [orderBy, { id: 'asc' }], skip: (page - 1) * limit, take: limit, include: listInclude }),
    ]);
    return new Paginated(rows.map((p) => this.toListItem(p)), { page, limit, total, totalPages: Math.ceil(total / limit) });
  }

  /** Admin: pasifler dahil tüm ürünler. */
  async listAdmin(query: ProductQueryDto): Promise<Paginated<ProductListItem & { totalStock: number }>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.ProductWhereInput = query.q?.trim() ? { title: { contains: query.q.trim(), mode: 'insensitive' } } : {};
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit, include: { ...listInclude, variants: { select: { stock: true } } } }),
    ]);
    return new Paginated(rows.map((p) => ({ ...this.toListItem(p), totalStock: p.variants.reduce((n, v) => n + v.stock, 0) })), { page, limit, total, totalPages: Math.ceil(total / limit) });
  }

  async getAdmin(id: string): Promise<ProductDetail> {
    const p = await this.prisma.product.findUnique({ where: { id }, include: detailInclude });
    if (!p) throw new NotFoundException('Ürün bulunamadı.');
    return this.toDetail(p);
  }

  async getBySlug(slug: string): Promise<ProductDetail> {
    const p = await this.prisma.product.findUnique({ where: { slug }, include: detailInclude });
    if (!p || !p.isActive) throw new NotFoundException('Ürün bulunamadı.');
    return this.toDetail(p);
  }

  async create(dto: CreateProductDto): Promise<ProductDetail> {
    const p = await this.prisma.product.create({
      data: {
        title: dto.title,
        slug: dto.slug,
        description: dto.description,
        basePrice: dto.basePrice,
        isActive: dto.isActive ?? true,
        category: { connect: { id: dto.categoryId } },
        variants: { create: dto.variants.map((v) => ({ sku: v.sku, name: v.name, attributes: v.attributes, price: v.price, stock: v.stock })) },
        images: { create: (dto.imageUrls ?? []).map((url, sortOrder) => ({ url, sortOrder })) },
      },
      include: detailInclude,
    });
    return this.toDetail(p);
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductDetail> {
    const { categoryId, ...rest } = dto;
    const p = await this.prisma.product.update({
      where: { id },
      data: { ...rest, ...(categoryId ? { category: { connect: { id: categoryId } } } : {}) },
      include: detailInclude,
    });
    return this.toDetail(p);
  }

  /** Siparişlerde referans verilebildiği için fiziksel silme yerine pasife alınır. */
  async deactivate(id: string): Promise<void> {
    await this.prisma.product.update({ where: { id }, data: { isActive: false } });
  }

  async addVariant(productId: string, dto: CreateVariantDto): Promise<ProductVariantDto> {
    if (!(await this.prisma.product.findUnique({ where: { id: productId }, select: { id: true } }))) throw new NotFoundException('Ürün bulunamadı.');
    return this.toVariant(await this.prisma.productVariant.create({ data: { ...dto, productId } }));
  }

  async updateVariant(productId: string, variantId: string, dto: UpdateVariantDto): Promise<ProductVariantDto> {
    const v = await this.prisma.productVariant.findFirst({ where: { id: variantId, productId }, select: { id: true } });
    if (!v) throw new NotFoundException('Varyant bulunamadı.');
    return this.toVariant(await this.prisma.productVariant.update({ where: { id: variantId }, data: dto }));
  }

  async removeVariant(productId: string, variantId: string): Promise<void> {
    const v = await this.prisma.productVariant.findFirst({ where: { id: variantId, productId }, select: { id: true } });
    if (!v) throw new NotFoundException('Varyant bulunamadı.');
    await this.prisma.productVariant.delete({ where: { id: variantId } });
  }

  private toVariant(v: { id: string; sku: string; name: string; attributes: Prisma.JsonValue; price: Prisma.Decimal; stock: number }): ProductVariantDto {
    return { id: v.id, sku: v.sku, name: v.name, attributes: v.attributes as Record<string, string>, price: Number(v.price), stock: v.stock };
  }

  private toListItem(p: ProductWithImage): ProductListItem {
    return { id: p.id, title: p.title, slug: p.slug, basePrice: Number(p.basePrice), imageUrl: p.images[0]?.url ?? null, categoryId: p.categoryId, isActive: p.isActive };
  }

  private toDetail(p: ProductWithDetail): ProductDetail {
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      basePrice: Number(p.basePrice),
      imageUrl: p.images[0]?.url ?? null,
      categoryId: p.categoryId,
      isActive: p.isActive,
      category: p.category,
      variants: p.variants.map((v) => this.toVariant(v)),
      images: p.images.map((i) => ({ id: i.id, url: i.url, sortOrder: i.sortOrder })),
    };
  }
}
