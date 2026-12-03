import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import type { CreateAddressRequest, UpdateAddressRequest } from '@eticaret/shared-types';

export class CreateAddressDto implements CreateAddressRequest {
  @IsString() @MinLength(1) @MaxLength(50) title: string;
  @IsString() @MinLength(1) @MaxLength(150) fullName: string;
  @IsString() @MinLength(7) @MaxLength(30) phone: string;
  @IsString() @MinLength(1) @MaxLength(80) city: string;
  @IsString() @MinLength(1) @MaxLength(80) district: string;
  @IsString() @MinLength(5) @MaxLength(300) addressLine: string;
  @IsOptional() @IsString() @MaxLength(10) zipCode?: string;
  @IsOptional() @IsBoolean() isDefault?: boolean;
}

export class UpdateAddressDto implements UpdateAddressRequest {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(50) title?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(150) fullName?: string;
  @IsOptional() @IsString() @MinLength(7) @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) city?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) district?: string;
  @IsOptional() @IsString() @MinLength(5) @MaxLength(300) addressLine?: string;
  @IsOptional() @IsString() @MaxLength(10) zipCode?: string;
  @IsOptional() @IsBoolean() isDefault?: boolean;
}
