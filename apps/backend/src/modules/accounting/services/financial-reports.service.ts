import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

export interface FinancialStatement {
  tenantId: string;
  periodStart: Date;
  periodEnd: Date;
  generatedAt: Date;
  currency: string;
  sections: FinancialSection[];
  totals: { [key: string]: Decimal };
}

export interface FinancialSection {
  name: string;
  items: FinancialLineItem[];
  subtotal: Decimal;
}

export interface FinancialLineItem {
  accountName: string;
  accountNumber: string;
  amount: Decimal;
  percentage?: number;
}

export interface IncomeStatement extends FinancialStatement {
  revenue: Decimal;
  costOfRevenue: Decimal;
  grossProfit: Decimal;
  grossMargin: number;
  operatingExpenses: Decimal;
  operatingIncome: Decimal;
  operatingMargin: number;
  otherIncome: Decimal;
  interestExpense: Decimal;
  taxExpense: Decimal;
  netIncome: Decimal;
  netMargin: number;
}

export interface BalanceSheet extends FinancialStatement {
  assets: {
    current: Decimal;
    nonCurrent: Decimal;
    total: Decimal;
  };
  liabilities: {
    current: Decimal;
    nonCurrent: Decimal;
    total: Decimal;
  };
  equity: Decimal;
  totalLiabilitiesAndEquity: Decimal;
}

export interface CashFlowStatement extends FinancialStatement {
  operatingActivities: Decimal;
  investingActivities: Decimal;
  financingActivities: Decimal;
  netCashFlow: Decimal;
  beginningCash: Decimal;
  endingCash: Decimal;
}

@Injectable()
export class FinancialReportsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Generate Income Statement (P&L)
   */
  async generateIncomeStatement(
    tenantId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<IncomeStatement> {
    // Get all revenue accounts (4000-4999)
    const revenueEntries = await this.getAccountBalanceInPeriod(
      tenantId,
      startDate,
      endDate,
      'REVENUE',
    );

    const costOfRevenueEntries = await this.getAccountBalanceInPeriod(
      tenantId,
      startDate,
      endDate,
      'COST_OF_REVENUE',
    );

    const operatingExpenseEntries = await this.getAccountBalanceInPeriod(
      tenantId,
      startDate,
      endDate,
      'OPERATING_EXPENSE',
    );

    const otherIncomeEntries = await this.getAccountBalanceInPeriod(
      tenantId,
      startDate,
      endDate,
      'OTHER_INCOME',
    );

    const interestExpenseEntries = await this.getAccountBalanceInPeriod(
      tenantId,
      startDate,
      endDate,
      'INTEREST_EXPENSE',
    );

    const taxExpenseEntries = await this.getAccountBalanceInPeriod(
      tenantId,
      startDate,
      endDate,
      'TAX_EXPENSE',
    );

    // Calculate totals
    const revenue = this.sumAmount(revenueEntries);
    const costOfRevenue = this.sumAmount(costOfRevenueEntries);
    const grossProfit = revenue.minus(costOfRevenue);
    const operatingExpenses = this.sumAmount(operatingExpenseEntries);
    const operatingIncome = grossProfit.minus(operatingExpenses);
    const otherIncome = this.sumAmount(otherIncomeEntries);
    const interestExpense = this.sumAmount(interestExpenseEntries);
    const pretaxIncome = operatingIncome.plus(otherIncome).minus(interestExpense);
    const taxExpense = this.sumAmount(taxExpenseEntries);
    const netIncome = pretaxIncome.minus(taxExpense);

    const grossMargin = revenue.toNumber() > 0 ? (grossProfit.toNumber() / revenue.toNumber()) * 100 : 0;
    const operatingMargin = revenue.toNumber() > 0 ? (operatingIncome.toNumber() / revenue.toNumber()) * 100 : 0;
    const netMargin = revenue.toNumber() > 0 ? (netIncome.toNumber() / revenue.toNumber()) * 100 : 0;

    return {
      tenantId,
      periodStart: startDate,
      periodEnd: endDate,
      generatedAt: new Date(),
      currency: 'USD',
      sections: [
        {
          name: 'Revenue',
          items: this.formatLineItems(revenueEntries),
          subtotal: revenue,
        },
        {
          name: 'Cost of Revenue',
          items: this.formatLineItems(costOfRevenueEntries),
          subtotal: costOfRevenue,
        },
        {
          name: 'Gross Profit',
          items: [],
          subtotal: grossProfit,
        },
        {
          name: 'Operating Expenses',
          items: this.formatLineItems(operatingExpenseEntries),
          subtotal: operatingExpenses,
        },
        {
          name: 'Operating Income',
          items: [],
          subtotal: operatingIncome,
        },
        {
          name: 'Other Income',
          items: this.formatLineItems(otherIncomeEntries),
          subtotal: otherIncome,
        },
        {
          name: 'Interest Expense',
          items: this.formatLineItems(interestExpenseEntries),
          subtotal: interestExpense,
        },
        {
          name: 'Tax Expense',
          items: this.formatLineItems(taxExpenseEntries),
          subtotal: taxExpense,
        },
      ],
      totals: {
        revenue,
        costOfRevenue,
        grossProfit,
        operatingExpenses,
        operatingIncome,
        otherIncome,
        interestExpense,
        taxExpense,
        netIncome,
      },
      revenue,
      costOfRevenue,
      grossProfit,
      grossMargin,
      operatingExpenses,
      operatingIncome,
      operatingMargin,
      otherIncome,
      interestExpense,
      taxExpense,
      netIncome,
      netMargin,
    };
  }

  /**
   * Generate Balance Sheet
   */
  async generateBalanceSheet(
    tenantId: string,
    asOfDate: Date,
  ): Promise<BalanceSheet> {
    // Get current assets (1000-1499)
    const currentAssets = await this.getAccountBalanceAsOf(
      tenantId,
      asOfDate,
      'CURRENT_ASSET',
    );

    // Get non-current assets (1500-1999)
    const nonCurrentAssets = await this.getAccountBalanceAsOf(
      tenantId,
      asOfDate,
      'NON_CURRENT_ASSET',
    );

    // Get current liabilities (2000-2499)
    const currentLiabilities = await this.getAccountBalanceAsOf(
      tenantId,
      asOfDate,
      'CURRENT_LIABILITY',
    );

    // Get non-current liabilities (2500-2999)
    const nonCurrentLiabilities = await this.getAccountBalanceAsOf(
      tenantId,
      asOfDate,
      'NON_CURRENT_LIABILITY',
    );

    // Get equity (3000-3999)
    const equityAccounts = await this.getAccountBalanceAsOf(
      tenantId,
      asOfDate,
      'EQUITY',
    );

    const totalCurrentAssets = this.sumAmount(currentAssets);
    const totalNonCurrentAssets = this.sumAmount(nonCurrentAssets);
    const totalAssets = totalCurrentAssets.plus(totalNonCurrentAssets);

    const totalCurrentLiabilities = this.sumAmount(currentLiabilities);
    const totalNonCurrentLiabilities = this.sumAmount(nonCurrentLiabilities);
    const totalLiabilities = totalCurrentLiabilities.plus(totalNonCurrentLiabilities);

    const totalEquity = this.sumAmount(equityAccounts);
    const totalLiabilitiesAndEquity = totalLiabilities.plus(totalEquity);

    return {
      tenantId,
      periodStart: asOfDate,
      periodEnd: asOfDate,
      generatedAt: new Date(),
      currency: 'USD',
      sections: [
        {
          name: 'Current Assets',
          items: this.formatLineItems(currentAssets),
          subtotal: totalCurrentAssets,
        },
        {
          name: 'Non-Current Assets',
          items: this.formatLineItems(nonCurrentAssets),
          subtotal: totalNonCurrentAssets,
        },
        {
          name: 'Current Liabilities',
          items: this.formatLineItems(currentLiabilities),
          subtotal: totalCurrentLiabilities,
        },
        {
          name: 'Non-Current Liabilities',
          items: this.formatLineItems(nonCurrentLiabilities),
          subtotal: totalNonCurrentLiabilities,
        },
        {
          name: 'Equity',
          items: this.formatLineItems(equityAccounts),
          subtotal: totalEquity,
        },
      ],
      totals: {
        currentAssets: totalCurrentAssets,
        nonCurrentAssets: totalNonCurrentAssets,
        totalAssets,
        currentLiabilities: totalCurrentLiabilities,
        nonCurrentLiabilities: totalNonCurrentLiabilities,
        totalLiabilities,
        equity: totalEquity,
        totalLiabilitiesAndEquity,
      },
      assets: {
        current: totalCurrentAssets,
        nonCurrent: totalNonCurrentAssets,
        total: totalAssets,
      },
      liabilities: {
        current: totalCurrentLiabilities,
        nonCurrent: totalNonCurrentLiabilities,
        total: totalLiabilities,
      },
      equity: totalEquity,
      totalLiabilitiesAndEquity,
    };
  }

  /**
   * Generate Cash Flow Statement
   */
  async generateCashFlowStatement(
    tenantId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<CashFlowStatement> {
    // Operating activities - changes in current assets/liabilities
    const operatingCash = await this.calculateOperatingCashFlow(
      tenantId,
      startDate,
      endDate,
    );

    // Investing activities - changes in fixed assets
    const investingCash = await this.calculateInvestingCashFlow(
      tenantId,
      startDate,
      endDate,
    );

    // Financing activities - changes in liabilities and equity
    const financingCash = await this.calculateFinancingCashFlow(
      tenantId,
      startDate,
      endDate,
    );

    const netCashFlow = operatingCash.plus(investingCash).plus(financingCash);

    // Get beginning and ending cash balances
    const beginningCashEntry = await this.getAccountBalanceAsOf(
      tenantId,
      startDate,
      'CURRENT_ASSET',
    );
    const beginningCash = this.sumAmount(beginningCashEntry);

    const endingCashEntry = await this.getAccountBalanceAsOf(
      tenantId,
      endDate,
      'CURRENT_ASSET',
    );
    const endingCash = this.sumAmount(endingCashEntry);

    return {
      tenantId,
      periodStart: startDate,
      periodEnd: endDate,
      generatedAt: new Date(),
      currency: 'USD',
      sections: [
        {
          name: 'Operating Activities',
          items: [],
          subtotal: operatingCash,
        },
        {
          name: 'Investing Activities',
          items: [],
          subtotal: investingCash,
        },
        {
          name: 'Financing Activities',
          items: [],
          subtotal: financingCash,
        },
      ],
      totals: {
        operatingActivities: operatingCash,
        investingActivities: investingCash,
        financingActivities: financingCash,
        netCashFlow,
        beginningCash,
        endingCash,
      },
      operatingActivities: operatingCash,
      investingActivities: investingCash,
      financingActivities: financingCash,
      netCashFlow,
      beginningCash,
      endingCash,
    };
  }

  /**
   * Get account balances in a period
   */
  private async getAccountBalanceInPeriod(
    tenantId: string,
    startDate: Date,
    endDate: Date,
    accountSubType: string,
  ): Promise<any[]> {
    const entries = await this.prisma.journalEntryLine.findMany({
      where: {
        journalEntry: {
          tenantId,
          status: 'POSTED',
          postedDate: {
            gte: startDate,
            lte: endDate,
          },
        },
        account: {
          subType: accountSubType,
        },
      },
      include: {
        account: true,
      },
    });

    // Group by account and sum
    const grouped: { [key: string]: any } = {};
    for (const entry of entries) {
      if (!grouped[entry.account.id]) {
        grouped[entry.account.id] = {
          accountId: entry.account.id,
          accountNumber: entry.account.code,
          accountName: entry.account.name,
          balance: new Decimal(0),
        };
      }
      grouped[entry.account.id].balance = grouped[entry.account.id].balance.plus(
        entry.debit || entry.credit || 0,
      );
    }

    return Object.values(grouped);
  }

  /**
   * Get account balances as of a specific date
   */
  private async getAccountBalanceAsOf(
    tenantId: string,
    asOfDate: Date,
    accountSubType: string,
  ): Promise<any[]> {
    const entries = await this.prisma.journalEntryLine.findMany({
      where: {
        journalEntry: {
          tenantId,
          status: 'POSTED',
          postedDate: {
            lte: asOfDate,
          },
        },
        account: {
          subType: accountSubType,
        },
      },
      include: {
        account: true,
      },
    });

    const grouped: { [key: string]: any } = {};
    for (const entry of entries) {
      if (!grouped[entry.account.id]) {
        grouped[entry.account.id] = {
          accountId: entry.account.id,
          accountNumber: entry.account.code,
          accountName: entry.account.name,
          balance: new Decimal(0),
        };
      }
      grouped[entry.account.id].balance = grouped[entry.account.id].balance.plus(
        entry.debit || entry.credit || 0,
      );
    }

    return Object.values(grouped);
  }

  /**
   * Calculate operating cash flow
   */
  private async calculateOperatingCashFlow(
    tenantId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Decimal> {
    const netIncome = await this.getAccountBalanceInPeriod(
      tenantId,
      startDate,
      endDate,
      'REVENUE',
    );

    // Simplified: just use net income for now
    return this.sumAmount(netIncome);
  }

  /**
   * Calculate investing cash flow
   */
  private async calculateInvestingCashFlow(
    tenantId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Decimal> {
    const fixedAssets = await this.getAccountBalanceInPeriod(
      tenantId,
      startDate,
      endDate,
      'NON_CURRENT_ASSET',
    );

    return this.sumAmount(fixedAssets).negated();
  }

  /**
   * Calculate financing cash flow
   */
  private async calculateFinancingCashFlow(
    tenantId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Decimal> {
    const liabilities = await this.getAccountBalanceInPeriod(
      tenantId,
      startDate,
      endDate,
      'CURRENT_LIABILITY',
    );

    return this.sumAmount(liabilities);
  }

  /**
   * Helper: Sum amounts from entries
   */
  private sumAmount(entries: any[]): Decimal {
    return entries.reduce(
      (sum, entry) => sum.plus(entry.balance || 0),
      new Decimal(0),
    );
  }

  /**
   * Helper: Format line items for display
   */
  private formatLineItems(entries: any[]): FinancialLineItem[] {
    return entries.map((entry) => ({
      accountName: entry.accountName,
      accountNumber: entry.accountNumber,
      amount: entry.balance,
    }));
  }

  /**
   * Calculate key financial ratios
   */
  async calculateFinancialRatios(
    tenantId: string,
    asOfDate: Date,
  ): Promise<any> {
    const balanceSheet = await this.generateBalanceSheet(tenantId, asOfDate);
    const incomeStatement = await this.generateIncomeStatement(
      tenantId,
      new Date(asOfDate.getFullYear(), 0, 1),
      asOfDate,
    );

    const currentRatio =
      balanceSheet.assets.current.toNumber() /
      balanceSheet.liabilities.current.toNumber();
    const quickRatio = currentRatio * 0.8; // Simplified
    const debtToEquity =
      balanceSheet.liabilities.total.toNumber() / balanceSheet.equity.toNumber();
    const roa =
      incomeStatement.netIncome.toNumber() /
      balanceSheet.assets.total.toNumber();
    const roe =
      incomeStatement.netIncome.toNumber() / balanceSheet.equity.toNumber();

    return {
      currentRatio: Math.round(currentRatio * 100) / 100,
      quickRatio: Math.round(quickRatio * 100) / 100,
      debtToEquity: Math.round(debtToEquity * 100) / 100,
      roa: Math.round(roa * 100),
      roe: Math.round(roe * 100),
      grossMargin: Math.round(incomeStatement.grossMargin * 100) / 100,
      operatingMargin: Math.round(incomeStatement.operatingMargin * 100) / 100,
      netMargin: Math.round(incomeStatement.netMargin * 100) / 100,
    };
  }

  /**
   * Export statement to JSON
   */
  exportToJSON(statement: FinancialStatement): string {
    return JSON.stringify(statement, null, 2);
  }

  /**
   * Export statement to CSV
   */
  exportToCSV(statement: FinancialStatement): string {
    let csv = 'Financial Statement\n';
    csv += `Period: ${statement.periodStart.toISOString()} to ${statement.periodEnd.toISOString()}\n`;
    csv += `Generated: ${statement.generatedAt.toISOString()}\n\n`;

    for (const section of statement.sections) {
      csv += `${section.name}\n`;
      for (const item of section.items) {
        csv += `${item.accountNumber},${item.accountName},${item.amount}\n`;
      }
      csv += `${section.name} Subtotal,,${section.subtotal}\n\n`;
    }

    return csv;
  }
}
