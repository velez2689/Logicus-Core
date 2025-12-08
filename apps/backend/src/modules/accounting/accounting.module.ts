import { Module } from '@nestjs/common';
import { InvoiceService } from './services/invoice.service';
import { TaxCalculatorService } from './services/tax-calculator.service';
import { ChartOfAccountsService } from './services/chart-of-accounts.service';
import { JournalEntryService } from './services/journal-entry.service';
import { FinancialReportsService } from './services/financial-reports.service';
import { InvoiceController } from './controllers/invoice.controller';
import { ChartOfAccountsController } from './controllers/chart-of-accounts.controller';
import { JournalEntryController } from './controllers/journal-entry.controller';
import { FinancialReportsController } from './controllers/financial-reports.controller';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { SupabaseModule } from '../../common/supabase/supabase.module';

@Module({
  imports: [PrismaModule, SupabaseModule],
  controllers: [
    InvoiceController,
    ChartOfAccountsController,
    JournalEntryController,
    FinancialReportsController,
  ],
  providers: [
    InvoiceService,
    TaxCalculatorService,
    ChartOfAccountsService,
    JournalEntryService,
    FinancialReportsService,
  ],
  exports: [
    InvoiceService,
    TaxCalculatorService,
    ChartOfAccountsService,
    JournalEntryService,
    FinancialReportsService,
  ],
})
export class AccountingModule {}
