import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Category } from '@eticaret/database';
import type { CategoryNode } from '@eticaret/shared-types';
import { PrismaService } from '../prisma/prisma.module';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/catalog.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async tree(): Promise<CategoryNode[]> {
    const all = await this.prisma.category.findMany({ orderBy: { name: 'asc' } });
    const nodes = new Map<string, CategoryNode>(all.map((c) => [c.id, { id: c.id, name: c.name, slug: c.slug, imageUrl: c.imageUrl, children: [] }]));
    const roots: CategoryNode[] = [];
    for (const c of all) {
      const node = nodes.get(c.id)!;
      const parent = c.parentId ? nodes.get(c.parentId) : undefined;
      (parent ? parent.children : roots).push(node);
    }
    return roots;
  }

  /** Verilen slug'ın kendisi + tüm alt kategorilerinin id'leri; slug yoksa null. */
  async idsWithDescendants(slug: string): Promise<string[] | null> {
    const all = await this.prisma.category.findMany({ select: { id: true, slug: true, parentId: true } });
    const root = all.find((c) => c.slug === slug);
    if (!root) return null;
    const ids = [root.id];
    for (let i = 0; i < ids.length; i++) for (const c of all) if (c.parentId === ids[i]) ids.push(c.id);
    return ids;
  }

  create(dto: CreateCategoryDto): Promise<Category> {
    return this.prisma.category.create({ data: dto });
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    if (dto.parentId) await this.assertNoCycle(id, dto.parentId);
    return this.prisma.category.update({ where: { id }, data: dto });
  }

  async remove(id: string): Promise<void> {
    const [children, products] = await Promise.all([
      this.prisma.category.count({ where: { parentId: id } }),
      this.prisma.product.count({ where: { categoryId: id } }),
    ]);
    if (children || products) throw new BadRequestException('Alt kategorisi veya ürünü olan kategori silinemez.');
    if (!(await this.prisma.category.findUnique({ where: { id } }))) throw new NotFoundException('Kategori bulunamadı.');
    await this.prisma.category.delete({ where: { id } });
  }

  private async assertNoCycle(id: string, parentId: string): Promise<void> {
    let cur: string | null = parentId;
    while (cur) {
      if (cur === id) throw new BadRequestException('Bir kategori kendi alt kategorisinin altına taşınamaz.');
      cur = (await this.prisma.category.findUnique({ where: { id: cur }, select: { parentId: true } }))?.parentId ?? null;
    }
  }
}
