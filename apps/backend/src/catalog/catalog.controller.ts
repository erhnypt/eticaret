import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import type { CategoryNode, ProductDetail, ProductListItem, ProductVariantDto } from '@eticaret/shared-types';
import type { Category } from '@eticaret/database';
import { Public, Roles } from '../common/decorators';
import { Paginated } from '../common/interceptors/response.interceptor';
import { CategoryService } from './category.service';
import { ProductService } from './product.service';
import { CreateCategoryDto, CreateProductDto, CreateVariantDto, ProductQueryDto, UpdateCategoryDto, UpdateProductDto, UpdateVariantDto } from './dto/catalog.dto';

@Controller('categories')
export class CategoryController {
  constructor(private readonly categories: CategoryService) {}

  @Public() @Get()
  tree(): Promise<CategoryNode[]> {
    return this.categories.tree();
  }

  @Roles('ADMIN', 'SUPER_ADMIN') @Post()
  create(@Body() dto: CreateCategoryDto): Promise<Category> {
    return this.categories.create(dto);
  }

  @Roles('ADMIN', 'SUPER_ADMIN') @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCategoryDto): Promise<Category> {
    return this.categories.update(id, dto);
  }

  @Roles('ADMIN', 'SUPER_ADMIN') @Delete(':id') @HttpCode(200)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.categories.remove(id);
  }
}

@Controller('products')
export class ProductController {
  constructor(private readonly products: ProductService) {}

  @Public() @Get()
  list(@Query() query: ProductQueryDto): Promise<Paginated<ProductListItem>> {
    return this.products.list(query);
  }

  @Public() @Get(':slug')
  detail(@Param('slug') slug: string): Promise<ProductDetail> {
    return this.products.getBySlug(slug);
  }

  @Roles('ADMIN', 'SUPER_ADMIN') @Post()
  create(@Body() dto: CreateProductDto): Promise<ProductDetail> {
    return this.products.create(dto);
  }

  @Roles('ADMIN', 'SUPER_ADMIN') @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto): Promise<ProductDetail> {
    return this.products.update(id, dto);
  }

  @Roles('ADMIN', 'SUPER_ADMIN') @Delete(':id') @HttpCode(200)
  deactivate(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.products.deactivate(id);
  }

  @Roles('ADMIN', 'SUPER_ADMIN') @Post(':id/variants')
  addVariant(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateVariantDto): Promise<ProductVariantDto> {
    return this.products.addVariant(id, dto);
  }

  @Roles('ADMIN', 'SUPER_ADMIN') @Patch(':id/variants/:variantId')
  updateVariant(@Param('id', ParseUUIDPipe) id: string, @Param('variantId', ParseUUIDPipe) variantId: string, @Body() dto: UpdateVariantDto): Promise<ProductVariantDto> {
    return this.products.updateVariant(id, variantId, dto);
  }

  @Roles('ADMIN', 'SUPER_ADMIN') @Delete(':id/variants/:variantId') @HttpCode(200)
  removeVariant(@Param('id', ParseUUIDPipe) id: string, @Param('variantId', ParseUUIDPipe) variantId: string): Promise<void> {
    return this.products.removeVariant(id, variantId);
  }
}

@Roles('ADMIN', 'SUPER_ADMIN')
@Controller('admin/products')
export class AdminProductController {
  constructor(private readonly products: ProductService) {}

  @Get()
  list(@Query() query: ProductQueryDto): Promise<Paginated<ProductListItem & { totalStock: number }>> {
    return this.products.listAdmin(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<ProductDetail> {
    return this.products.getAdmin(id);
  }
}
