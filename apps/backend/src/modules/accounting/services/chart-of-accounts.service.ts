import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';

export interface CreateAccountDto {
  code: string;
  name: string;
  description?: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  subType?: string;
  parentAccountId?: string;
  normalBalance: 'DEBIT' | 'CREDIT';
}

export interface UpdateAccountDto {
  name?: string;
  description?: string;
  subType?: string;
  isActive?: boolean;
}

export interface AccountResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  type: string;
  subType: string | null;
  parentAccountId: string | null;
  isActive: boolean;
  normalBalance: string;
  createdAt: Date;
  updatedAt: Date;
  childAccounts?: AccountResponse[];
}

@Injectable()
export class ChartOfAccountsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new account in the chart of accounts
   */
  async createAccount(tenantId: string, dto: CreateAccountDto): Promise<AccountResponse> {
    // Validate account code is unique per tenant
    const existing = await this.prisma.account.findFirst({
      where: {
        tenantId,
        code: dto.code,
      },
    });

    if (existing) {
      throw new ConflictException(`Account code already exists: ${dto.code}`);
    }

    // Validate parent account if provided
    if (dto.parentAccountId) {
      const parent = await this.prisma.account.findUnique({
        where: { id: dto.parentAccountId },
      });

      if (!parent || parent.tenantId !== tenantId) {
        throw new NotFoundException(`Parent account not found: ${dto.parentAccountId}`);
      }
    }

    // Validate normal balance for account type
    this.validateNormalBalance(dto.type, dto.normalBalance);

    const account = await this.prisma.account.create({
      data: {
        tenantId,
        code: dto.code,
        name: dto.name,
        description: dto.description,
        type: dto.type,
        subType: dto.subType,
        parentAccountId: dto.parentAccountId,
        normalBalance: dto.normalBalance,
        isActive: true,
      },
    });

    return this.formatAccountResponse(account);
  }

  /**
   * Get account by ID
   */
  async getAccount(tenantId: string, accountId: string): Promise<AccountResponse> {
    const account = await this.prisma.account.findFirst({
      where: {
        id: accountId,
        tenantId,
      },
      include: {
        childAccounts: {
          where: { isActive: true },
        },
      },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    return this.formatAccountResponse(account);
  }

  /**
   * Get account by code
   */
  async getAccountByCode(tenantId: string, code: string): Promise<AccountResponse> {
    const account = await this.prisma.account.findFirst({
      where: {
        tenantId,
        code,
      },
      include: {
        childAccounts: {
          where: { isActive: true },
        },
      },
    });

    if (!account) {
      throw new NotFoundException(`Account not found with code: ${code}`);
    }

    return this.formatAccountResponse(account);
  }

  /**
   * Get all accounts for a tenant with optional filtering
   */
  async getAccounts(
    tenantId: string,
    type?: string,
    isActive: boolean = true,
    includeInactive: boolean = false,
  ) {
    const where: any = { tenantId };

    if (type) {
      where.type = type;
    }

    if (!includeInactive) {
      where.isActive = isActive;
    }

    const accounts = await this.prisma.account.findMany({
      where,
      include: {
        childAccounts: {
          where: includeInactive ? {} : { isActive: true },
        },
      },
      orderBy: [{ type: 'asc' }, { code: 'asc' }],
    });

    return accounts.map((acc) => this.formatAccountResponse(acc));
  }

  /**
   * Get accounts by type
   */
  async getAccountsByType(tenantId: string, type: string): Promise<AccountResponse[]> {
    const accounts = await this.prisma.account.findMany({
      where: {
        tenantId,
        type,
        isActive: true,
      },
      include: {
        childAccounts: {
          where: { isActive: true },
        },
      },
      orderBy: { code: 'asc' },
    });

    return accounts.map((acc) => this.formatAccountResponse(acc));
  }

  /**
   * Update account
   */
  async updateAccount(
    tenantId: string,
    accountId: string,
    dto: UpdateAccountDto,
  ): Promise<AccountResponse> {
    const account = await this.getAccount(tenantId, accountId);

    const updated = await this.prisma.account.update({
      where: { id: accountId },
      data: {
        name: dto.name ?? account.name,
        description: dto.description ?? account.description,
        subType: dto.subType ?? account.subType,
        isActive: dto.isActive !== undefined ? dto.isActive : account.isActive,
      },
      include: {
        childAccounts: {
          where: { isActive: true },
        },
      },
    });

    return this.formatAccountResponse(updated);
  }

  /**
   * Deactivate account (soft delete)
   */
  async deactivateAccount(tenantId: string, accountId: string): Promise<AccountResponse> {
    const account = await this.getAccount(tenantId, accountId);

    // Check if account has child accounts
    const hasChildren = await this.prisma.account.count({
      where: {
        parentAccountId: accountId,
        isActive: true,
      },
    });

    if (hasChildren > 0) {
      throw new BadRequestException('Cannot deactivate account with active sub-accounts');
    }

    const updated = await this.prisma.account.update({
      where: { id: accountId },
      data: { isActive: false },
      include: {
        childAccounts: true,
      },
    });

    return this.formatAccountResponse(updated);
  }

  /**
   * Get account hierarchy (Chart of Accounts tree)
   */
  async getAccountHierarchy(tenantId: string): Promise<AccountResponse[]> {
    const rootAccounts = await this.prisma.account.findMany({
      where: {
        tenantId,
        parentAccountId: null,
        isActive: true,
      },
      include: {
        childAccounts: {
          where: { isActive: true },
          include: {
            childAccounts: {
              where: { isActive: true },
            },
          },
        },
      },
      orderBy: { code: 'asc' },
    });

    return rootAccounts.map((acc) => this.formatAccountResponse(acc));
  }

  /**
   * Get account balance (sum of all GL entries for the account)
   */
  async getAccountBalance(tenantId: string, accountId: string): Promise<{
    accountId: string;
    code: string;
    name: string;
    normalBalance: string;
    totalDebits: number;
    totalCredits: number;
    balance: number;
  }> {
    const account = await this.getAccount(tenantId, accountId);

    const entries = await this.prisma.journalEntryLine.findMany({
      where: {
        accountId,
        journalEntry: {
          tenantId,
          status: 'posted', // Only posted entries
        },
      },
    });

    let totalDebits = 0;
    let totalCredits = 0;

    entries.forEach((entry) => {
      if (entry.debit) {
        totalDebits += entry.debit.toNumber();
      }
      if (entry.credit) {
        totalCredits += entry.credit.toNumber();
      }
    });

    // Calculate balance based on normal balance
    const balance =
      account.normalBalance === 'DEBIT'
        ? totalDebits - totalCredits
        : totalCredits - totalDebits;

    return {
      accountId,
      code: account.code,
      name: account.name,
      normalBalance: account.normalBalance,
      totalDebits,
      totalCredits,
      balance,
    };
  }

  /**
   * Get all account balances for a tenant
   */
  async getAllAccountBalances(tenantId: string): Promise<
    Array<{
      accountId: string;
      code: string;
      name: string;
      normalBalance: string;
      totalDebits: number;
      totalCredits: number;
      balance: number;
    }>
  > {
    const accounts = await this.getAccounts(tenantId, undefined, true, false);
    const balances = await Promise.all(accounts.map((acc) => this.getAccountBalance(tenantId, acc.id)));
    return balances;
  }

  /**
   * Validate normal balance for account type
   */
  private validateNormalBalance(type: string, normalBalance: string): void {
    const validBalances: Record<string, string[]> = {
      ASSET: ['DEBIT'],
      LIABILITY: ['CREDIT'],
      EQUITY: ['CREDIT'],
      REVENUE: ['CREDIT'],
      EXPENSE: ['DEBIT'],
    };

    const allowed = validBalances[type];
    if (!allowed || !allowed.includes(normalBalance)) {
      throw new BadRequestException(
        `Invalid normal balance '${normalBalance}' for account type '${type}'. Expected: ${allowed.join(', ')}`,
      );
    }
  }

  /**
   * Format account response
   */
  private formatAccountResponse(account: any): AccountResponse {
    return {
      id: account.id,
      code: account.code,
      name: account.name,
      description: account.description,
      type: account.type,
      subType: account.subType,
      parentAccountId: account.parentAccountId,
      isActive: account.isActive,
      normalBalance: account.normalBalance,
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
      childAccounts: account.childAccounts?.map((child: any) =>
        this.formatAccountResponse(child),
      ),
    };
  }

  /**
   * Get account summary with balance
   */
  async getAccountSummary(tenantId: string, accountId: string): Promise<{
    account: AccountResponse;
    balance: number;
    totalDebits: number;
    totalCredits: number;
    entryCount: number;
  }> {
    const account = await this.getAccount(tenantId, accountId);
    const balance = await this.getAccountBalance(tenantId, accountId);

    const entryCount = await this.prisma.journalEntryLine.count({
      where: {
        accountId,
        journalEntry: {
          tenantId,
          status: 'posted',
        },
      },
    });

    return {
      account,
      balance: balance.balance,
      totalDebits: balance.totalDebits,
      totalCredits: balance.totalCredits,
      entryCount,
    };
  }
}
