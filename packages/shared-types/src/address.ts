export interface AddressDto {
  id: string;
  title: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  addressLine: string;
  zipCode: string | null;
  isDefault: boolean;
}
export type CreateAddressRequest = Omit<AddressDto, 'id' | 'zipCode' | 'isDefault'> & { zipCode?: string; isDefault?: boolean };
export type UpdateAddressRequest = Partial<CreateAddressRequest>;
