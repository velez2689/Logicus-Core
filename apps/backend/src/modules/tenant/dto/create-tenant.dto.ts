import { IsString, MinLength, MaxLength, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTenantDto {
  @ApiProperty({
    description: 'Tenant name',
    example: 'Acme Corporation',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name: string;

  @ApiProperty({
    description: 'Unique slug for tenant (lowercase, no spaces)',
    example: 'acme-corporation',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(63)
  slug: string;

  @ApiProperty({
    description: 'Subscription plan',
    example: 'starter',
    required: false,
  })
  @IsOptional()
  @IsString()
  plan?: string;

  @ApiProperty({
    description: 'Tenant settings (JSON)',
    example: { theme: 'light', language: 'en' },
    required: false,
  })
  @IsOptional()
  @IsObject()
  settings?: Record<string, any>;
}
