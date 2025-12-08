import { Module } from '@nestjs/common';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { TenantService } from './tenant.service';
import { TenantController } from './tenant.controller';

@Module({
  imports: [PrismaModule],
  controllers: [TenantController],
  providers: [TenantService],
})
export class TenantModule {}
