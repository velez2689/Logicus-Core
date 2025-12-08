import { Injectable, ConflictException, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';

@Injectable()
export class TenantService {
  private readonly logger = new Logger(TenantService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createTenant(dto: CreateTenantDto) {
    this.logger.log(`Creating tenant: ${dto.name}`);

    // Check if slug already exists
    const existingTenant = await this.prisma.tenant.findUnique({
      where: { slug: dto.slug },
    });

    if (existingTenant) {
      throw new ConflictException('Tenant with this slug already exists');
    }

    // Create schema name from slug
    const schemaName = `tenant_${Date.now()}`;

    // Create tenant
    const tenant = await this.prisma.tenant.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        schemaName,
        plan: dto.plan || 'starter',
        status: 'active',
        settings: dto.settings || {},
      },
    });

    // TODO: Create tenant-specific schema in PostgreSQL
    // This will be handled by a separate schema provisioning service

    this.logger.log(`Tenant created: ${tenant.id}`);

    return {
      message: 'Tenant created successfully',
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
        plan: tenant.plan,
        status: tenant.status,
      },
    };
  }

  async getTenantById(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        slug: true,
        plan: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return { tenant };
  }
}
