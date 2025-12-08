import { Module } from '@nestjs/common';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { SupabaseModule } from '../../common/supabase/supabase.module';

// Services
import { AccountService } from './services/account.service';
import { LeadService } from './services/lead.service';
import { OpportunityService } from './services/opportunity.service';
import { ContactService } from './services/contact.service';
import { ActivityService } from './services/activity.service';
import { TaskService } from './services/task.service';
import { SegmentService } from './services/segment.service';
import { Customer360Service } from './services/customer-360.service';

// Controllers
import { AccountController } from './controllers/account.controller';
import { LeadController } from './controllers/lead.controller';
import { OpportunityController } from './controllers/opportunity.controller';
import { ContactController } from './controllers/contact.controller';
import { ActivityController } from './controllers/activity.controller';
import { TaskController } from './controllers/task.controller';
import { SegmentController } from './controllers/segment.controller';
import { Customer360Controller } from './controllers/customer-360.controller';

@Module({
  imports: [PrismaModule, SupabaseModule],
  providers: [
    AccountService,
    LeadService,
    OpportunityService,
    ContactService,
    ActivityService,
    TaskService,
    SegmentService,
    Customer360Service,
  ],
  controllers: [
    AccountController,
    LeadController,
    OpportunityController,
    ContactController,
    ActivityController,
    TaskController,
    SegmentController,
    Customer360Controller,
  ],
  exports: [
    AccountService,
    LeadService,
    OpportunityService,
    ContactService,
    ActivityService,
    TaskService,
    SegmentService,
    Customer360Service,
  ],
})
export class CrmModule {}
