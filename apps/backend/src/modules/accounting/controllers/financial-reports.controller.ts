import {
  Controller,
  Get,
  Query,
  UseGuards,
  Request,
  BadRequestException,
  Response,
} from '@nestjs/common';
import { FinancialReportsService } from '../services/financial-reports.service';
import { AuthGuard } from '@nestjs/passport';
import { AuthenticatedRequest } from '../../../common/auth/supabase.guard';

@Controller('accounting/reports')
@UseGuards(AuthGuard('jwt'))
export class FinancialReportsController {
  constructor(private financialReportsService: FinancialReportsService) {}

  /**
   * Generate Income Statement (P&L)
   */
  @Get('income-statement')
  async getIncomeStatement(
    @Request() req: AuthenticatedRequest,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('format') format: string = 'json',
  ) {
    if (!startDate || !endDate) {
      throw new BadRequestException('startDate and endDate are required');
    }

    const statement = await this.financialReportsService.generateIncomeStatement(
      (req.user as any).tenantId,
      new Date(startDate),
      new Date(endDate),
    );

    if (format === 'csv') {
      return this.financialReportsService.exportToCSV(statement);
    }

    return statement;
  }

  /**
   * Generate Balance Sheet
   */
  @Get('balance-sheet')
  async getBalanceSheet(
    @Request() req: AuthenticatedRequest,
    @Query('asOfDate') asOfDate: string,
    @Query('format') format: string = 'json',
  ) {
    if (!asOfDate) {
      throw new BadRequestException('asOfDate is required');
    }

    const statement = await this.financialReportsService.generateBalanceSheet(
      (req.user as any).tenantId,
      new Date(asOfDate),
    );

    if (format === 'csv') {
      return this.financialReportsService.exportToCSV(statement);
    }

    return statement;
  }

  /**
   * Generate Cash Flow Statement
   */
  @Get('cash-flow')
  async getCashFlowStatement(
    @Request() req: AuthenticatedRequest,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('format') format: string = 'json',
  ) {
    if (!startDate || !endDate) {
      throw new BadRequestException('startDate and endDate are required');
    }

    const statement = await this.financialReportsService.generateCashFlowStatement(
      (req.user as any).tenantId,
      new Date(startDate),
      new Date(endDate),
    );

    if (format === 'csv') {
      return this.financialReportsService.exportToCSV(statement);
    }

    return statement;
  }

  /**
   * Get financial ratios
   */
  @Get('ratios')
  async getFinancialRatios(
    @Request() req: AuthenticatedRequest,
    @Query('asOfDate') asOfDate: string,
  ) {
    if (!asOfDate) {
      throw new BadRequestException('asOfDate is required');
    }

    return this.financialReportsService.calculateFinancialRatios(
      (req.user as any).tenantId,
      new Date(asOfDate),
    );
  }

  /**
   * Get all key financial statements
   */
  @Get('consolidated')
  async getConsolidatedReport(
    @Request() req: AuthenticatedRequest,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('asOfDate') asOfDate?: string,
  ) {
    if (!startDate || !endDate) {
      throw new BadRequestException('startDate and endDate are required');
    }

    const incomeStatement = await this.financialReportsService.generateIncomeStatement(
      (req.user as any).tenantId,
      new Date(startDate),
      new Date(endDate),
    );

    const balanceSheetDate = asOfDate ? new Date(asOfDate) : new Date(endDate);
    const balanceSheet = await this.financialReportsService.generateBalanceSheet(
      (req.user as any).tenantId,
      balanceSheetDate,
    );

    const cashFlowStatement = await this.financialReportsService.generateCashFlowStatement(
      (req.user as any).tenantId,
      new Date(startDate),
      new Date(endDate),
    );

    const ratios = await this.financialReportsService.calculateFinancialRatios(
      (req.user as any).tenantId,
      balanceSheetDate,
    );

    return {
      incomeStatement,
      balanceSheet,
      cashFlowStatement,
      ratios,
      generatedAt: new Date(),
    };
  }
}
