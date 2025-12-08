import {
  Controller,
  Get,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { Customer360Service } from '../services/customer-360.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('crm/customer-360')
@UseGuards(AuthGuard('jwt'))
export class Customer360Controller {
  constructor(private customer360Service: Customer360Service) {}

  /**
   * Get complete 360° view of a customer
   */
  @Get('accounts/:accountId')
  async getCustomer360(@Request() req, @Param('accountId') accountId: string) {
    return this.customer360Service.getCustomer360(req.user.tenantId, accountId);
  }

  /**
   * Get account summary
   */
  @Get('accounts/:accountId/summary')
  async getAccountSummary(@Request() req, @Param('accountId') accountId: string) {
    return this.customer360Service.getAccountSummary(req.user.tenantId, accountId);
  }

  /**
   * Get health score details with recommendations
   */
  @Get('accounts/:accountId/health-score')
  async getHealthScore(@Request() req, @Param('accountId') accountId: string) {
    return this.customer360Service.getHealthScore(req.user.tenantId, accountId);
  }

  /**
   * Get relationship insights (score, engagement, revenue, opportunities)
   */
  @Get('accounts/:accountId/insights')
  async getRelationshipInsights(@Request() req, @Param('accountId') accountId: string) {
    const customer360 = await this.customer360Service.getCustomer360(req.user.tenantId, accountId);
    return customer360.insights;
  }
}
