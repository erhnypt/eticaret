import { Module } from '@nestjs/common';
import { CategoryController, ProductController } from './catalog.controller';
import { CategoryService } from './category.service';
import { ProductService } from './product.service';

@Module({ controllers: [CategoryController, ProductController], providers: [CategoryService, ProductService] })
export class CatalogModule {}
