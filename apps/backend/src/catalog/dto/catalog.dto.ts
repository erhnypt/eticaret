import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, IsUUID, IsUrl, Matches, Max, Min, MinLength, ValidateNested } from 'class-validator';
import type { CreateCategoryRequest, CreateProductRequest, CreateVariantRequest, ProductQuery, ProductSort, UpdateCategoryRequest, UpdateProductRequest, UpdateVariantRequest } from '@eticaret/shared-types';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_MSG = 'slug yalnızca küçük harf, rakam ve tire içerebilir';

export class ProductQueryDto implements ProductQuery {
  @IsOptional() @IsString() category?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) minPrice?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) maxPrice?: number;
  @IsOptional() @IsIn(['newest', 'price_asc', 'price_desc']) sort?: ProductSort;
  @IsOptional() @IsString() q?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class CreateCategoryDto implements CreateCategoryRequest {
  @IsString() @MinLength(1) name: string;
  @Matches(SLUG, { message: SLUG_MSG }) slug: string;
  @IsOptional() @IsUrl() imageUrl?: string;
  @IsOptional() @IsUUID() parentId?: string;
}

export class UpdateCategoryDto implements UpdateCategoryRequest {
  @IsOptional() @IsString() @MinLength(1) name?: string;
  @IsOptional() @Matches(SLUG, { message: SLUG_MSG }) slug?: string;
  @IsOptional() @IsUrl() imageUrl?: string;
  @IsOptional() @IsUUID() parentId?: string;
}

export class CreateVariantDto implements CreateVariantRequest {
  @IsString() @MinLength(1) sku: string;
  @IsString() @MinLength(1) name: string;
  @IsObject() attributes: Record<string, string>;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) price: number;
  @Type(() => Number) @IsInt() @Min(0) stock: number;
}

export class UpdateVariantDto implements UpdateVariantRequest {
  @IsOptional() @IsString() @MinLength(1) sku?: string;
  @IsOptional() @IsString() @MinLength(1) name?: string;
  @IsOptional() @IsObject() attributes?: Record<string, string>;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) price?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) stock?: number;
}

export class CreateProductDto implements CreateProductRequest {
  @IsString() @MinLength(1) title: string;
  @Matches(SLUG, { message: SLUG_MSG }) slug: string;
  @IsString() description: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) basePrice: number;
  @IsUUID() categoryId: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => CreateVariantDto) variants: CreateVariantDto[];
  @IsOptional() @IsArray() @IsUrl({}, { each: true }) imageUrls?: string[];
}

export class UpdateProductDto implements UpdateProductRequest {
  @IsOptional() @IsString() @MinLength(1) title?: string;
  @IsOptional() @Matches(SLUG, { message: SLUG_MSG }) slug?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) basePrice?: number;
  @IsOptional() @IsUUID() categoryId?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
