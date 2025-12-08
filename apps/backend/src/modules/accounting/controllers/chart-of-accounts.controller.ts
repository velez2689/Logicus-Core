import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpStatus,
  HttpCode,
  Query,
} from '@nestjs/common';
import { ChartOfAccountsService } from '../services/chart-of-accounts.service';
import { SupabaseAuthGuard } from '../../../common/auth/supabase.guard';
import {
  CreateAccountDto,
  UpdateAccountDto,
  AccountResponse,
} from '../services/chart-of-accounts.service';

@Controller('api/accounting/:tenantId/chart-of-accounts')
@UseGuards(SupabaseAuthGuard)
export class ChartOfAccountsController {
  constructor(private readonly chartOfAccountsService: ChartOfAccountsService) {}

  /**
   * Create a new account in the chart of accounts
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createAccount(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateAccountDto,
  ): Promise<{ message: string; data: AccountResponse }> {
    const account = await this.chartOfAccountsService.createAccount(tenantId, dto);
    return {
      message: 'Account created successfully',
      data: account,
    };
  }

  /**
   * Get account by ID
   */
  @Get(':accountId')
  async getAccount(
    @Param('tenantId') tenantId: string,
    @Param('accountId') accountId: string,
  ): Promise<{ message: string; data: AccountResponse }> {
    const account = await this.chartOfAccountsService.getAccount(tenantId, accountId);
    return {
      message: 'Account retrieved successfully',
      data: account,
    };
  }

  /**
   * Get account by code
   */
  @Get('code/:code')
  async getAccountByCode(
    @Param('tenantId') tenantId: string,
    @Param('code') code: string,
  ): Promise<{ message: string; data: AccountResponse }> {
    const account = await this.chartOfAccountsService.getAccountByCode(tenantId, code);
    return {
      message: 'Account retrieved successfully',
      data: account,
    };
  }

  /**
   * Get all accounts with optional filtering
   */
  @Get()
  async getAccounts(
    @Param('tenantId') tenantId: string,
    @Query('type') type?: string,
    @Query('includeInactive') includeInactive?: boolean,
  ): Promise<{ message: string; data: AccountResponse[] }> {
    const accounts = await this.chartOfAccountsService.getAccounts(
      tenantId,
      type,
      true,
      includeInactive,
    );
    return {
      message: 'Accounts retrieved successfully',
      data: accounts,
    };
  }

  /**
   * Get accounts by type
   */
  @Get('type/:type')
  async getAccountsByType(
    @Param('tenantId') tenantId: string,
    @Param('type') type: string,
  ): Promise<{ message: string; data: AccountResponse[] }> {
    const accounts = await this.chartOfAccountsService.getAccountsByType(tenantId, type);
    return {
      message: 'Accounts retrieved successfully',
      data: accounts,
    };
  }

  /**
   * Get account hierarchy (full chart of accounts tree)
   */
  @Get('hierarchy')
  async getAccountHierarchy(
    @Param('tenantId') tenantId: string,
  ): Promise<{ message: string; data: AccountResponse[] }> {
    const hierarchy = await this.chartOfAccountsService.getAccountHierarchy(tenantId);
    return {
      message: 'Account hierarchy retrieved successfully',
      data: hierarchy,
    };
  }

  /**
   * Get account balance (total debits, credits, and balance)
   */
  @Get(':accountId/balance')
  async getAccountBalance(
    @Param('tenantId') tenantId: string,
    @Param('accountId') accountId: string,
  ): Promise<{
    message: string;
    data: {
      accountId: string;
      code: string;
      name: string;
      normalBalance: string;
      totalDebits: number;
      totalCredits: number;
      balance: number;
    };
  }> {
    const balance = await this.chartOfAccountsService.getAccountBalance(
      tenantId,
      accountId,
    );
    return {
      message: 'Account balance retrieved successfully',
      data: balance,
    };
  }

  /**
   * Get all account balances for a tenant
   */
  @Get('balances')
  async getAllAccountBalances(
    @Param('tenantId') tenantId: string,
  ): Promise<{
    message: string;
    data: Array<{
      accountId: string;
      code: string;
      name: string;
      normalBalance: string;
      totalDebits: number;
      totalCredits: number;
      balance: number;
    }>;
  }> {
    const balances = await this.chartOfAccountsService.getAllAccountBalances(tenantId);
    return {
      message: 'Account balances retrieved successfully',
      data: balances,
    };
  }

  /**
   * Get account summary with balance and entry count
   */
  @Get(':accountId/summary')
  async getAccountSummary(
    @Param('tenantId') tenantId: string,
    @Param('accountId') accountId: string,
  ): Promise<{
    message: string;
    data: {
      account: AccountResponse;
      balance: number;
      totalDebits: number;
      totalCredits: number;
      entryCount: number;
    };
  }> {
    const summary = await this.chartOfAccountsService.getAccountSummary(
      tenantId,
      accountId,
    );
    return {
      message: 'Account summary retrieved successfully',
      data: summary,
    };
  }

  /**
   * Update account
   */
  @Put(':accountId')
  async updateAccount(
    @Param('tenantId') tenantId: string,
    @Param('accountId') accountId: string,
    @Body() dto: UpdateAccountDto,
  ): Promise<{ message: string; data: AccountResponse }> {
    const account = await this.chartOfAccountsService.updateAccount(
      tenantId,
      accountId,
      dto,
    );
    return {
      message: 'Account updated successfully',
      data: account,
    };
  }

  /**
   * Deactivate account
   */
  @Put(':accountId/deactivate')
  async deactivateAccount(
    @Param('tenantId') tenantId: string,
    @Param('accountId') accountId: string,
  ): Promise<{ message: string; data: AccountResponse }> {
    const account = await this.chartOfAccountsService.deactivateAccount(
      tenantId,
      accountId,
    );
    return {
      message: 'Account deactivated successfully',
      data: account,
    };
  }

  /**
   * Delete account (soft delete by deactivating)
   */
  @Delete(':accountId')
  @HttpCode(HttpStatus.OK)
  async deleteAccount(
    @Param('tenantId') tenantId: string,
    @Param('accountId') accountId: string,
  ): Promise<{ message: string }> {
    await this.chartOfAccountsService.deactivateAccount(tenantId, accountId);
    return {
      message: 'Account deleted successfully',
    };
  }
}
