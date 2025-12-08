// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { AccountService } from '../services/account.service';
import { Customer360Service } from '../services/customer-360.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('crm/accounts')
@UseGuards(AuthGuard('jwt'))
export class AccountController {
  constructor(
    private accountService: AccountService,
    private customer360Service: Customer360Service,
  ) {}

  /**
   * Create a new account
   */
  @Post()
  async create(@Request() req, @Body() createAccountDto: any) {
    return this.accountService.create(req.user.tenantId, createAccountDto);
  }

  /**
   * Get account by ID
   */
  @Get(':id')
  async findOne(@Request() req, @Param('id') id: string) {
    return this.accountService.findOne(req.user.tenantId, id);
  }

  /**
   * Get all accounts with pagination and filtering
   */
  @Get()
  async findAll(
    @Request() req,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('status') status?: string,
    @Query('accountType') accountType?: string,
    @Query('industry') industry?: string,
    @Query('healthScoreTier') healthScoreTier?: string,
  ) {
    const filters = {
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
      ...(status && { status }),
      ...(accountType && { accountType }),
      ...(industry && { industry }),
      ...(healthScoreTier && { healthScoreTier }),
    };

    return this.accountService.findAll(req.user.tenantId, filters);
  }

  /**
   * Update account
   */
  @Put(':id')
  async update(@Request() req, @Param('id') id: string, @Body() updateAccountDto: any) {
    return this.accountService.update(req.user.tenantId, id, updateAccountDto);
  }

  /**
   * Delete account
   */
  @Delete(':id')
  async delete(@Request() req, @Param('id') id: string) {
    await this.accountService.delete(req.user.tenantId, id);
    return { statusCode: HttpStatus.OK, message: 'Account deleted successfully' };
  }

  /**
   * Get complete 360 view of account
   */
  @Get(':id/360')
  async getCustomer360(@Request() req, @Param('id') id: string) {
    return this.customer360Service.getCustomer360(req.user.tenantId, id);
  }

  /**
   * Get account summary
   */
  @Get(':id/summary')
  async getAccountSummary(@Request() req, @Param('id') id: string) {
    return this.customer360Service.getAccountSummary(req.user.tenantId, id);
  }

  /**
   * Get health score details
   */
  @Get(':id/health-score')
  async getHealthScore(@Request() req, @Param('id') id: string) {
    return this.customer360Service.getHealthScore(req.user.tenantId, id);
  }

  /**
   * Calculate or recalculate CLV for account
   */
  @Post(':id/calculate-clv')
  async calculateCLV(@Request() req, @Param('id') id: string) {
    const clv = await this.accountService.calculateLifetimeValue(req.user.tenantId, id);
    return { accountId: id, lifetimeValue: clv };
  }

  /**
   * Calculate or recalculate relationship score
   */
  @Post(':id/calculate-relationship-score')
  async calculateRelationshipScore(@Request() req, @Param('id') id: string) {
    const score = await this.accountService.calculateRelationshipScore(req.user.tenantId, id);
    return { accountId: id, relationshipScore: score };
  }

  /**
   * Calculate or recalculate churn probability
   */
  @Post(':id/calculate-churn')
  async calculateChurnProbability(@Request() req, @Param('id') id: string) {
    const churnProb = await this.accountService.calculateChurnProbability(req.user.tenantId, id);
    return { accountId: id, churnProbability: churnProb };
  }

  /**
   * Get account hierarchy
   */
  @Get(':id/hierarchy')
  async getHierarchy(@Request() req, @Param('id') id: string) {
    return this.accountService.getHierarchy(req.user.tenantId, id);
  }

  /**
   * Get parent accounts
   */
  @Get()
  async getParentAccounts(@Request() req, @Query('parentAccountId') parentAccountId?: string) {
    if (!parentAccountId) {
      return this.accountService.findAll(req.user.tenantId, { parentAccountId: null });
    }
    return this.accountService.findAll(req.user.tenantId, { parentAccountId });
  }
}
