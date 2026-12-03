import { Module } from '@nestjs/common';
import { AdminProductController, CategoryController, ProductController } from './catalog.controller';
import { CategoryService } from './category.service';
import { ProductService } from './product.service';

@Module({ controllers: [CategoryController, ProductController, AdminProductController], providers: [CategoryService, ProductService] })
export class CatalogModule {}
