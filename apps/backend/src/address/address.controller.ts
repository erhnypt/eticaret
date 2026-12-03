import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import type { AddressDto } from '@eticaret/shared-types';
import { CurrentUser, JwtUser } from '../common/decorators';
import { PrismaService } from '../prisma/prisma.module';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

@Controller('addresses')
export class AddressController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@CurrentUser() u: JwtUser): Promise<AddressDto[]> {
    return this.prisma.address.findMany({ where: { userId: u.id }, orderBy: [{ isDefault: 'desc' }, { title: 'asc' }], omit: { userId: true } });
  }

  @Post()
  async create(@CurrentUser() u: JwtUser, @Body() dto: CreateAddressDto): Promise<AddressDto> {
    const first = (await this.prisma.address.count({ where: { userId: u.id } })) === 0;
    return this.prisma.$transaction(async (tx) => {
      const isDefault = dto.isDefault || first;
      if (isDefault) await tx.address.updateMany({ where: { userId: u.id }, data: { isDefault: false } });
      return tx.address.create({ data: { ...dto, isDefault, userId: u.id }, omit: { userId: true } });
    });
  }

  @Patch(':id')
  async update(@CurrentUser() u: JwtUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAddressDto): Promise<AddressDto> {
    await this.owned(u.id, id);
    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) await tx.address.updateMany({ where: { userId: u.id }, data: { isDefault: false } });
      return tx.address.update({ where: { id }, data: dto, omit: { userId: true } });
    });
  }

  @Delete(':id') @HttpCode(200)
  async remove(@CurrentUser() u: JwtUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.owned(u.id, id);
    await this.prisma.address.delete({ where: { id } });
  }

  private async owned(userId: string, id: string): Promise<void> {
    if (!(await this.prisma.address.findFirst({ where: { id, userId }, select: { id: true } }))) throw new NotFoundException('Adres bulunamadı.');
  }
}
