import { Module } from '@nestjs/common';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { AnalyticsController } from './controllers/analytics.controller';
import { RevenueAnalyticsService } from './services/revenue-analytics.service';
import { CustomerAnalyticsService } from './services/customer-analytics.service';
import { PipelineAnalyticsService } from './services/pipeline-analytics.service';
import { FinancialAnalyticsService } from './services/financial-analytics.service';
import { LeadAnalyticsService } from './services/lead-analytics.service';
import { PredictiveInsightsService } from './services/predictive-insights.service';

@Module({
  imports: [PrismaModule],
  controllers: [AnalyticsController],
  providers: [
    RevenueAnalyticsService,
    CustomerAnalyticsService,
    PipelineAnalyticsService,
    FinancialAnalyticsService,
    LeadAnalyticsService,
    PredictiveInsightsService,
  ],
  exports: [
    RevenueAnalyticsService,
    CustomerAnalyticsService,
    PipelineAnalyticsService,
    FinancialAnalyticsService,
    LeadAnalyticsService,
    PredictiveInsightsService,
  ],
})
export class AnalyticsModule {}
