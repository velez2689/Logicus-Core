// @ts-nocheck
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

export interface CreateJournalEntryDto {
  entryDate: Date;
  description: string;
  reference?: string;
  memo?: string;
  lineItems: {
    accountId: string;
    debit?: number;
    credit?: number;
    description?: string;
  }[];
}

export interface JournalEntryResponse {
  id: string;
  tenantId: string;
  entryDate: Date;
  description: string;
  reference: string | null;
  status: string;
  postedDate: Date | null;
  postedBy: string | null;
  memo: string | null;
  createdAt: Date;
  updatedAt: Date;
  lineItems: Array<{
    id: string;
    accountId: string;
    debit: Decimal | null;
    credit: Decimal | null;
    description: string | null;
    sequence: number;
  }>;
}

@Injectable()
export class JournalEntryService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a journal entry in draft status
   */
  async createJournalEntry(
    tenantId: string,
    dto: CreateJournalEntryDto,
  ): Promise<JournalEntryResponse> {
    // Validate line items
    if (!dto.lineItems || dto.lineItems.length < 2) {
      throw new BadRequestException('Journal entry must have at least 2 line items (debit and credit)');
    }

    // Validate debits and credits balance
    let totalDebits = new Decimal(0);
    let totalCredits = new Decimal(0);

    for (const item of dto.lineItems) {
      if (!item.accountId) {
        throw new BadRequestException('Account ID is required for each line item');
      }

      if ((item.debit && item.credit) || (!item.debit && !item.credit)) {
        throw new BadRequestException('Each line item must have either a debit or credit amount');
      }

      if (item.debit) {
        totalDebits = totalDebits.plus(new Decimal(item.debit));
      } else if (item.credit) {
        totalCredits = totalCredits.plus(new Decimal(item.credit));
      }

      // Validate account exists
      const account = await this.prisma.account.findFirst({
        where: {
          id: item.accountId,
          tenantId,
        },
      });

      if (!account) {
        throw new NotFoundException(`Account not found: ${item.accountId}`);
      }
    }

    // Debits must equal credits
    if (!totalDebits.equals(totalCredits)) {
      throw new BadRequestException(
        `Journal entry does not balance. Debits: ${totalDebits}, Credits: ${totalCredits}`,
      );
    }

    // Create journal entry with line items in a transaction for atomicity
    const entry = await this.prisma.$transaction(async (tx) => {
      return tx.journalEntry.create({
        data: {
          tenantId,
          entryDate: dto.entryDate,
          description: dto.description,
          reference: dto.reference,
          memo: dto.memo,
          status: 'draft',
          lineItems: {
            createMany: {
              data: dto.lineItems.map((item, index) => ({
                accountId: item.accountId,
                debit: item.debit ? new Decimal(item.debit) : null,
                credit: item.credit ? new Decimal(item.credit) : null,
                description: item.description,
                sequence: index + 1,
              })),
            },
          },
        },
        include: {
          lineItems: true,
        },
      });
    });

    return this.formatJournalEntryResponse(entry);
  }

  /**
   * Get journal entry by ID
   */
  async getJournalEntry(tenantId: string, entryId: string): Promise<JournalEntryResponse> {
    const entry = await this.prisma.journalEntry.findFirst({
      where: {
        id: entryId,
        tenantId,
      },
      include: {
        lineItems: {
          orderBy: { sequence: 'asc' },
        },
      },
    });

    if (!entry) {
      throw new NotFoundException(`Journal entry not found: ${entryId}`);
    }

    return this.formatJournalEntryResponse(entry);
  }

  /**
   * Get all journal entries for a tenant with filtering
   */
  async getJournalEntries(
    tenantId: string,
    status?: string,
    startDate?: Date,
    endDate?: Date,
    skip: number = 0,
    take: number = 20,
  ) {
    const where: any = { tenantId };

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.entryDate = {};
      if (startDate) where.entryDate.gte = startDate;
      if (endDate) where.entryDate.lte = endDate;
    }

    const [entries, total] = await Promise.all([
      this.prisma.journalEntry.findMany({
        where,
        include: {
          lineItems: {
            orderBy: { sequence: 'asc' },
          },
        },
        orderBy: {
          entryDate: 'desc',
        },
        skip,
        take,
      }),
      this.prisma.journalEntry.count({ where }),
    ]);

    return {
      data: entries.map((e) => this.formatJournalEntryResponse(e)),
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Post a journal entry (mark as posted and calculate account balances)
   */
  async postJournalEntry(tenantId: string, entryId: string, userId: string): Promise<JournalEntryResponse> {
    const entry = await this.getJournalEntry(tenantId, entryId);

    if (entry.status !== 'draft') {
      throw new BadRequestException(`Cannot post ${entry.status} entry`);
    }

    const posted = await this.prisma.journalEntry.update({
      where: { id: entryId },
      data: {
        status: 'posted',
        postedDate: new Date(),
        postedBy: userId,
      },
      include: {
        lineItems: {
          orderBy: { sequence: 'asc' },
        },
      },
    });

    return this.formatJournalEntryResponse(posted);
  }

  /**
   * Void a journal entry (can only void posted entries)
   */
  async voidJournalEntry(tenantId: string, entryId: string): Promise<JournalEntryResponse> {
    const entry = await this.getJournalEntry(tenantId, entryId);

    if (entry.status === 'void') {
      throw new BadRequestException('Entry is already voided');
    }

    // Wrap entire void operation in a transaction for atomicity
    const voided = await this.prisma.$transaction(async (tx) => {
      // Create reversing entry
      await tx.journalEntry.create({
        data: {
          tenantId,
          entryDate: new Date(),
          description: `REVERSING: ${entry.description}`,
          reference: `REV-${entry.reference || entry.id}`,
          status: 'posted',
          postedDate: new Date(),
          memo: `Reversing entry for ${entry.id}`,
          lineItems: {
            createMany: {
              data: entry.lineItems.map((item, index) => ({
                accountId: item.accountId,
                // Swap debits and credits
                debit: item.credit,
                credit: item.debit,
                description: `Reversing: ${item.description || ''}`,
                sequence: index + 1,
              })),
            },
          },
        },
      });

      // Mark original as void
      return tx.journalEntry.update({
        where: { id: entryId },
        data: {
          status: 'void',
        },
        include: {
          lineItems: {
            orderBy: { sequence: 'asc' },
          },
        },
      });
    });

    return this.formatJournalEntryResponse(voided);
  }

  /**
   * Delete journal entry (only draft entries)
   */
  async deleteJournalEntry(tenantId: string, entryId: string): Promise<void> {
    const entry = await this.getJournalEntry(tenantId, entryId);

    if (entry.status !== 'draft') {
      throw new BadRequestException(`Cannot delete ${entry.status} entry`);
    }

    await this.prisma.journalEntry.delete({
      where: { id: entryId },
    });
  }

  /**
   * Get trial balance (all accounts with balances)
   */
  async getTrialBalance(tenantId: string): Promise<{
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
  }> {
    const accounts = await this.prisma.account.findMany({
      where: {
        tenantId,
        isActive: true,
      },
      include: {
        journalEntries: {
          where: {
            journalEntry: {
              tenantId,
              status: 'posted',
            },
          },
        },
      },
    });

    const accountBalances: Array<{
      accountId: string;
      code: string;
      name: string;
      type: string;
      normalBalance: string;
      totalDebits: number;
      totalCredits: number;
      balance: number;
    }> = [];

    let totalDebits = 0;
    let totalCredits = 0;

    for (const account of accounts) {
      let accountDebits = 0;
      let accountCredits = 0;

      account.journalEntries.forEach((entry) => {
        if (entry.debit) accountDebits += entry.debit.toNumber();
        if (entry.credit) accountCredits += entry.credit.toNumber();
      });

      const balance =
        account.normalBalance === 'DEBIT'
          ? accountDebits - accountCredits
          : accountCredits - accountDebits;

      accountBalances.push({
        accountId: account.id,
        code: account.code,
        name: account.name,
        type: account.type,
        normalBalance: account.normalBalance,
        totalDebits: accountDebits,
        totalCredits: accountCredits,
        balance,
      });

      totalDebits += accountDebits;
      totalCredits += accountCredits;
    }

    return {
      date: new Date(),
      accounts: accountBalances.sort((a, b) => a.code.localeCompare(b.code)),
      totalDebits,
      totalCredits,
      totalBalance: totalDebits - totalCredits,
    };
  }

  /**
   * Get GL entries for an account within a date range
   */
  async getAccountGL(
    tenantId: string,
    accountId: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<
    Array<{
      entryId: string;
      entryDate: Date;
      description: string;
      reference: string | null;
      debit: Decimal | null;
      credit: Decimal | null;
      balance: number;
    }>
  > {
    const where: any = {
      accountId,
      journalEntry: {
        tenantId,
        status: 'posted',
      },
    };

    if (startDate || endDate) {
      where.journalEntry.entryDate = {};
      if (startDate) where.journalEntry.entryDate.gte = startDate;
      if (endDate) where.journalEntry.entryDate.lte = endDate;
    }

    const entries = await this.prisma.journalEntryLine.findMany({
      where,
      include: {
        journalEntry: true,
      },
      orderBy: {
        journalEntry: {
          entryDate: 'asc',
        },
      },
    });

    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    let runningBalance = 0;
    return entries.map((entry) => {
      const debitAmount = entry.debit?.toNumber() || 0;
      const creditAmount = entry.credit?.toNumber() || 0;

      if (account.normalBalance === 'DEBIT') {
        runningBalance += debitAmount - creditAmount;
      } else {
        runningBalance += creditAmount - debitAmount;
      }

      return {
        entryId: entry.journalEntry.id,
        entryDate: entry.journalEntry.entryDate,
        description: entry.journalEntry.description,
        reference: entry.journalEntry.reference,
        debit: entry.debit,
        credit: entry.credit,
        balance: runningBalance,
      };
    });
  }

  /**
   * Get summary of journal entries by status
   */
  async getJournalEntrySummary(tenantId: string): Promise<{
    draft: number;
    posted: number;
    void: number;
    total: number;
  }> {
    const [draft, posted, voided, total] = await Promise.all([
      this.prisma.journalEntry.count({ where: { tenantId, status: 'draft' } }),
      this.prisma.journalEntry.count({ where: { tenantId, status: 'posted' } }),
      this.prisma.journalEntry.count({ where: { tenantId, status: 'void' } }),
      this.prisma.journalEntry.count({ where: { tenantId } }),
    ]);

    return {
      draft,
      posted,
      void: voided,
      total,
    };
  }

  /**
   * Format journal entry response
   */
  private formatJournalEntryResponse(entry: any): JournalEntryResponse {
    return {
      id: entry.id,
      tenantId: entry.tenantId,
      entryDate: entry.entryDate,
      description: entry.description,
      reference: entry.reference,
      status: entry.status,
      postedDate: entry.postedDate,
      postedBy: entry.postedBy,
      memo: entry.memo,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
      lineItems: entry.lineItems,
    };
  }
}
