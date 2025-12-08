import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  HttpStatus,
  HttpCode,
  Query,
  Request,
} from '@nestjs/common';
import { JournalEntryService } from '../services/journal-entry.service';
import { SupabaseAuthGuard } from '../../../common/auth/supabase.guard';
import {
  CreateJournalEntryDto,
  JournalEntryResponse,
} from '../services/journal-entry.service';

@Controller('api/accounting/:tenantId/journal-entries')
@UseGuards(SupabaseAuthGuard)
export class JournalEntryController {
  constructor(private readonly journalEntryService: JournalEntryService) {}

  /**
   * Create a new journal entry (in draft status)
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createJournalEntry(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateJournalEntryDto,
  ): Promise<{ message: string; data: JournalEntryResponse }> {
    const entry = await this.journalEntryService.createJournalEntry(tenantId, dto);
    return {
      message: 'Journal entry created successfully',
      data: entry,
    };
  }

  /**
   * Get journal entry by ID
   */
  @Get(':entryId')
  async getJournalEntry(
    @Param('tenantId') tenantId: string,
    @Param('entryId') entryId: string,
  ): Promise<{ message: string; data: JournalEntryResponse }> {
    const entry = await this.journalEntryService.getJournalEntry(tenantId, entryId);
    return {
      message: 'Journal entry retrieved successfully',
      data: entry,
    };
  }

  /**
   * Get all journal entries with optional filtering
   */
  @Get()
  async getJournalEntries(
    @Param('tenantId') tenantId: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ): Promise<{
    message: string;
    data: JournalEntryResponse[];
    pagination: {
      total: number;
      skip: number;
      take: number;
      pages: number;
    };
  }> {
    const skipNum = skip ? parseInt(skip, 10) : 0;
    const takeNum = take ? parseInt(take, 10) : 20;
    const startDateObj = startDate ? new Date(startDate) : undefined;
    const endDateObj = endDate ? new Date(endDate) : undefined;

    const result = await this.journalEntryService.getJournalEntries(
      tenantId,
      status,
      startDateObj,
      endDateObj,
      skipNum,
      takeNum,
    );

    return {
      message: 'Journal entries retrieved successfully',
      data: result.data,
      pagination: {
        total: result.total,
        skip: result.skip,
        take: result.take,
        pages: result.pages,
      },
    };
  }

  /**
   * Post a journal entry (change status from draft to posted)
   */
  @Post(':entryId/post')
  async postJournalEntry(
    @Param('tenantId') tenantId: string,
    @Param('entryId') entryId: string,
    @Request() req: any,
  ): Promise<{ message: string; data: JournalEntryResponse }> {
    const userId = req.user?.sub || 'system';
    const entry = await this.journalEntryService.postJournalEntry(
      tenantId,
      entryId,
      userId,
    );
    return {
      message: 'Journal entry posted successfully',
      data: entry,
    };
  }

  /**
   * Void a journal entry (create reversing entry and mark original as void)
   */
  @Post(':entryId/void')
  async voidJournalEntry(
    @Param('tenantId') tenantId: string,
    @Param('entryId') entryId: string,
  ): Promise<{ message: string; data: JournalEntryResponse }> {
    const entry = await this.journalEntryService.voidJournalEntry(tenantId, entryId);
    return {
      message: 'Journal entry voided successfully',
      data: entry,
    };
  }

  /**
   * Delete a journal entry (only draft entries)
   */
  @Post(':entryId/delete')
  @HttpCode(HttpStatus.OK)
  async deleteJournalEntry(
    @Param('tenantId') tenantId: string,
    @Param('entryId') entryId: string,
  ): Promise<{ message: string }> {
    await this.journalEntryService.deleteJournalEntry(tenantId, entryId);
    return {
      message: 'Journal entry deleted successfully',
    };
  }

  /**
   * Get trial balance (all accounts with balances)
   */
  @Get('reports/trial-balance')
  async getTrialBalance(
    @Param('tenantId') tenantId: string,
  ): Promise<{
    message: string;
    data: {
      date: Date;
      accounts: Array<{
        accountId: string;
        code: string;
        name: string;
        type: string;
        normalBalance: string;
        totalDebits: number;
        totalCredits: number;
        balance: number;
      }>;
      totalDebits: number;
      totalCredits: number;
      totalBalance: number;
    };
  }> {
    const trialBalance = await this.journalEntryService.getTrialBalance(tenantId);
    return {
      message: 'Trial balance retrieved successfully',
      data: trialBalance,
    };
  }

  /**
   * Get general ledger entries for a specific account
   */
  @Get('accounts/:accountId/ledger')
  async getAccountGL(
    @Param('tenantId') tenantId: string,
    @Param('accountId') accountId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<{
    message: string;
    data: Array<{
      entryId: string;
      entryDate: Date;
      description: string;
      reference: string | null;
      debit: any;
      credit: any;
      balance: number;
    }>;
  }> {
    const startDateObj = startDate ? new Date(startDate) : undefined;
    const endDateObj = endDate ? new Date(endDate) : undefined;

    const entries = await this.journalEntryService.getAccountGL(
      tenantId,
      accountId,
      startDateObj,
      endDateObj,
    );

    return {
      message: 'Account general ledger retrieved successfully',
      data: entries,
    };
  }

  /**
   * Get journal entry summary (count by status)
   */
  @Get('summary/statistics')
  async getJournalEntrySummary(
    @Param('tenantId') tenantId: string,
  ): Promise<{
    message: string;
    data: {
      draft: number;
      posted: number;
      void: number;
      total: number;
    };
  }> {
    const summary = await this.journalEntryService.getJournalEntrySummary(tenantId);
    return {
      message: 'Journal entry summary retrieved successfully',
      data: summary,
    };
  }
}
