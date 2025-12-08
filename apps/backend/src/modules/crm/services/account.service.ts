// @ts-nocheck
import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';
import {
  CrmAccount,
  CrmAccountType,
  CrmAccountStatus,
  Prisma,
} from '@prisma/client';

export interface CreateAccountDto {
  accountNumber: string;
  accountName: string;
  accountType: CrmAccountType;
  industry?: string;
  website?: string;
  numberOfEmployees?: number;
  annualRevenue?: number;
  parentAccountId?: string;
  billingAddress?: string;
  billingCity?: string;
  billingState?: string;
  billingCountry?: string;
  billingPostalCode?: string;
  phone?: string;
  fax?: string;
  paymentTerms?: string;
  creditLimit?: number;
  accountOwnerUserId?: string;
  source?: string;
  description?: string;
  tags?: string[];
}

export interface UpdateAccountDto {
  accountName?: string;
  accountType?: CrmAccountType;
  industry?: string;
  website?: string;
  numberOfEmployees?: number;
  annualRevenue?: number;
  parentAccountId?: string;
  paymentTerms?: string;
  creditLimit?: number;
  accountOwnerUserId?: string;
  description?: string;
  tags?: string[];
}

export interface AccountResponse extends CrmAccount {
  childAccounts?: AccountResponse[];
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  skip: number;
  take: number;
  pages: number;
}

@Injectable()
export class AccountService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new CRM account
   */
  async create(tenantId: string, dto: CreateAccountDto): Promise<AccountResponse> {
    // Validate account number is unique
    const existingAccount = await this.prisma.crmAccount.findFirst({
      where: {
        tenantId,
        accountNumber: dto.accountNumber,
      },
    });

    if (existingAccount) {
      throw new ConflictException(`Account number already exists: ${dto.accountNumber}`);
    }

    // Validate parent account if provided
    if (dto.parentAccountId) {
      const parentAccount = await this.prisma.crmAccount.findUnique({
        where: { id: dto.parentAccountId },
      });

      if (!parentAccount || parentAccount.tenantId !== tenantId) {
        throw new NotFoundException(`Parent account not found: ${dto.parentAccountId}`);
      }
    }

    const account = await this.prisma.crmAccount.create({
      data: {
        tenantId,
        accountNumber: dto.accountNumber,
        accountName: dto.accountName,
        accountType: dto.accountType,
        industry: dto.industry,
        website: dto.website,
        numberOfEmployees: dto.numberOfEmployees,
        annualRevenue: dto.annualRevenue ? new Decimal(dto.annualRevenue) : null,
        parentAccountId: dto.parentAccountId,
        billingAddress: dto.billingAddress,
        billingCity: dto.billingCity,
        billingState: dto.billingState,
        billingCountry: dto.billingCountry,
        billingPostalCode: dto.billingPostalCode,
        phone: dto.phone,
        fax: dto.fax,
        paymentTerms: dto.paymentTerms,
        creditLimit: dto.creditLimit ? new Decimal(dto.creditLimit) : null,
        accountOwnerUserId: dto.accountOwnerUserId,
        source: dto.source,
        description: dto.description,
        tags: dto.tags || [],
        status: CrmAccountStatus.ACTIVE,
      },
    });

    return this.formatAccountResponse(account);
  }

  /**
   * Get account by ID
   */
  async findOne(tenantId: string, id: string): Promise<AccountResponse> {
    const account = await this.prisma.crmAccount.findFirst({
      where: {
        id,
        tenantId,
      },
      include: {
        childAccounts: {
          where: { status: CrmAccountStatus.ACTIVE },
        },
      },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${id}`);
    }

    return this.formatAccountResponse(account);
  }

  /**
   * Get all accounts for a tenant with filtering
   */
  async findAll(
    tenantId: string,
    filters?: {
      accountType?: CrmAccountType;
      status?: CrmAccountStatus;
      accountOwnerUserId?: string;
      search?: string;
      skip?: number;
      take?: number;
    }
  ): Promise<PaginatedResult<AccountResponse>> {
    const skip = filters?.skip || 0;
    const take = filters?.take || 20;

    const where: Prisma.CrmAccountWhereInput = {
      tenantId,
      ...(filters?.accountType && { accountType: filters.accountType }),
      ...(filters?.status && { status: filters.status }),
      ...(filters?.accountOwnerUserId && { accountOwnerUserId: filters.accountOwnerUserId }),
      ...(filters?.search && {
        OR: [
          { accountName: { contains: filters.search, mode: 'insensitive' } },
          { accountNumber: { contains: filters.search, mode: 'insensitive' } },
          { industry: { contains: filters.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [accounts, total] = await Promise.all([
      this.prisma.crmAccount.findMany({
        where,
        include: {
          childAccounts: {
            where: { status: CrmAccountStatus.ACTIVE },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.crmAccount.count({ where }),
    ]);

    return {
      data: accounts.map(account => this.formatAccountResponse(account)),
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Update an account
   */
  async update(
    tenantId: string,
    id: string,
    dto: UpdateAccountDto
  ): Promise<AccountResponse> {
    const account = await this.findOne(tenantId, id);

    if (!account) {
      throw new NotFoundException(`Account not found: ${id}`);
    }

    // Validate new parent account if provided
    if (dto.parentAccountId && dto.parentAccountId !== account.parentAccountId) {
      const parentAccount = await this.prisma.crmAccount.findUnique({
        where: { id: dto.parentAccountId },
      });

      if (!parentAccount || parentAccount.tenantId !== tenantId) {
        throw new NotFoundException(`Parent account not found: ${dto.parentAccountId}`);
      }
    }

    const updated = await this.prisma.crmAccount.update({
      where: { id },
      data: {
        accountName: dto.accountName ?? account.accountName,
        accountType: dto.accountType ?? account.accountType,
        industry: dto.industry ?? account.industry,
        website: dto.website ?? account.website,
        numberOfEmployees: dto.numberOfEmployees ?? account.numberOfEmployees,
        annualRevenue: dto.annualRevenue ? new Decimal(dto.annualRevenue) : account.annualRevenue,
        parentAccountId: dto.parentAccountId ?? account.parentAccountId,
        paymentTerms: dto.paymentTerms ?? account.paymentTerms,
        creditLimit: dto.creditLimit ? new Decimal(dto.creditLimit) : account.creditLimit,
        accountOwnerUserId: dto.accountOwnerUserId ?? account.accountOwnerUserId,
        description: dto.description ?? account.description,
        tags: dto.tags ?? account.tags,
        updatedAt: new Date(),
      },
      include: {
        childAccounts: {
          where: { status: CrmAccountStatus.ACTIVE },
        },
      },
    });

    return this.formatAccountResponse(updated);
  }

  /**
   * Get account hierarchy
   */
  async getHierarchy(tenantId: string, accountId: string): Promise<AccountResponse> {
    const account = await this.prisma.crmAccount.findFirst({
      where: {
        id: accountId,
        tenantId,
      },
      include: {
        childAccounts: {
          where: { status: CrmAccountStatus.ACTIVE },
          include: {
            childAccounts: {
              where: { status: CrmAccountStatus.ACTIVE },
            },
          },
        },
      },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    return this.formatAccountResponse(account);
  }

  /**
   * Calculate relationship score based on interactions and activities
   */
  async calculateRelationshipScore(tenantId: string, accountId: string): Promise<number> {
    const account = await this.findOne(tenantId, accountId);

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    // Get activities for the account
    const activities = await this.prisma.crmActivity.findMany({
      where: {
        tenantId,
        accountId,
      },
      orderBy: { activityDate: 'desc' },
      take: 100,
    });

    if (activities.length === 0) {
      return 0;
    }

    let score = 0;
    const activityTypeScores = {
      CALL: 10,
      EMAIL: 5,
      MEETING: 15,
      DEMO: 20,
      PRESENTATION: 20,
      NOTE: 2,
      OTHER: 5,
    };

    // Calculate base score from activities
    for (const activity of activities) {
      const baseScore = activityTypeScores[activity.activityType] || 0;
      const daysSinceActivity =
        (new Date().getTime() - activity.activityDate.getTime()) / (1000 * 60 * 60 * 24);

      // Apply recency multiplier
      let multiplier = 1;
      if (daysSinceActivity <= 7) multiplier = 2;
      else if (daysSinceActivity <= 30) multiplier = 1.5;
      else if (daysSinceActivity <= 90) multiplier = 1;
      else multiplier = 0.5;

      score += baseScore * multiplier;
    }

    // Normalize to 0-100 scale
    const normalizedScore = Math.min((score / activities.length) * 5, 100);

    return Math.round(normalizedScore);
  }

  /**
   * Calculate lifetime value for an account
   */
  async calculateLifetimeValue(tenantId: string, accountId: string): Promise<number> {
    const account = await this.findOne(tenantId, accountId);

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    // Historical CLV = Total Revenue from Customer
    const historicalCLV = account.totalRevenue?.toNumber() || 0;

    // Get invoices for predictive CLV calculation
    const invoices = await this.prisma.invoice.findMany({
      where: {
        tenantId,
        customerId: accountId, // Assuming invoice has customer relation
      },
    });

    if (invoices.length === 0) {
      return historicalCLV;
    }

    // Calculate Average Order Value
    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0);
    const aov = totalRevenue / invoices.length;

    // Calculate Purchase Frequency
    const sortedInvoices = invoices.sort(
      (a, b) => a.invoiceDate.getTime() - b.invoiceDate.getTime()
    );
    const firstDate = sortedInvoices[0].invoiceDate;
    const lastDate = sortedInvoices[sortedInvoices.length - 1].invoiceDate;
    const daysBetween = (lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24);
    const yearsBetween = Math.max(daysBetween / 365, 1);
    const frequency = invoices.length / yearsBetween;

    // Estimate customer lifespan
    const customerSince = account.customerSince;
    const industryAverageLifespan = 5; // configurable
    const lifespan = customerSince
      ? Math.max(
          (new Date().getTime() - customerSince.getTime()) / (1000 * 60 * 60 * 24 * 365),
          industryAverageLifespan
        )
      : industryAverageLifespan;

    // Predictive CLV = (AOV × Frequency) × Lifespan
    const predictiveCLV = aov * frequency * lifespan;

    // Return the average of historical and predictive
    return Math.round((historicalCLV + predictiveCLV) / 2);
  }

  /**
   * Calculate churn probability for an account
   */
  async calculateChurnProbability(tenantId: string, accountId: string): Promise<number> {
    const account = await this.findOne(tenantId, accountId);

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    let churnScore = 0;

    // Factor 1: Recent activity (0-25 points)
    const daysSinceLastContact = account.lastContactDate
      ? (new Date().getTime() - account.lastContactDate.getTime()) / (1000 * 60 * 60 * 24)
      : 999;

    if (daysSinceLastContact > 90) churnScore += 25;
    else if (daysSinceLastContact > 60) churnScore += 15;
    else if (daysSinceLastContact > 30) churnScore += 5;

    // Factor 2: Relationship score (0-30 points)
    if (account.relationshipScore) {
      const score = account.relationshipScore.toNumber();
      if (score < 30) churnScore += 30;
      else if (score < 50) churnScore += 20;
      else if (score < 70) churnScore += 10;
    } else {
      churnScore += 30; // No relationship score = high risk
    }

    // Factor 3: Open opportunities (0-20 points)
    const openOpportunities = await this.prisma.crmOpportunity.count({
      where: {
        tenantId,
        accountId,
        status: 'OPEN',
      },
    });

    if (openOpportunities === 0) churnScore += 20;

    // Factor 4: Payment history (0-15 points)
    const overdueInvoices = await this.prisma.invoice.count({
      where: {
        tenantId,
        customerId: accountId, // Assuming relation
      },
    });

    if (overdueInvoices > 2) churnScore += 15;

    // Factor 5: Revenue trend (0-10 points)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentInvoices = await this.prisma.invoice.findMany({
      where: {
        tenantId,
        customerId: accountId,
        invoiceDate: { gte: thirtyDaysAgo },
      },
    });

    if (recentInvoices.length === 0) churnScore += 10;

    return Math.min(churnScore, 100);
  }

  /**
   * Calculate and update health score for an account
   */
  async calculateHealthScore(tenantId: string, accountId: string): Promise<number> {
    const account = await this.findOne(tenantId, accountId);

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    // Health score components
    const relationshipScore = await this.calculateRelationshipScore(tenantId, accountId);
    const churnProbability = await this.calculateChurnProbability(tenantId, accountId);
    const clv = await this.calculateLifetimeValue(tenantId, accountId);

    // Calculate health score (weighted average)
    // Relationship: 40%, Churn (inverted): 40%, CLV (normalized): 20%
    const normalizedCLV = Math.min((clv / 100000) * 100, 100); // Normalize to 100k
    const healthScore =
      relationshipScore * 0.4 + (100 - churnProbability) * 0.4 + normalizedCLV * 0.2;

    // Update in database
    await this.prisma.crmAccount.update({
      where: { id: accountId },
      data: {
        healthScore: new Decimal(Math.round(healthScore * 100) / 100),
        churnProbability: new Decimal(Math.round(churnProbability * 100) / 100),
        lifetimeValue: new Decimal(Math.round(clv * 100) / 100),
      },
    });

    return Math.round(healthScore);
  }

  /**
   * Update last contact date
   */
  async updateLastContactDate(tenantId: string, accountId: string): Promise<void> {
    await this.prisma.crmAccount.update({
      where: { id: accountId },
      data: {
        lastContactDate: new Date(),
      },
    });
  }

  /**
   * Delete account by ID with cascade handling
   */
  async delete(tenantId: string, id: string): Promise<void> {
    // Verify account exists and belongs to tenant
    const account = await this.prisma.crmAccount.findFirst({
      where: { id, tenantId },
      include: {
        childAccounts: true,
        contacts: true,
        opportunities: true,
        activities: true,
      },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${id}`);
    }

    // Check if account has child accounts and prevent deletion if it does
    if (account.childAccounts && account.childAccounts.length > 0) {
      throw new ConflictException(
        `Cannot delete account with child accounts. Please delete child accounts first.`
      );
    }

    // Use transaction to ensure all related records are deleted atomically
    await this.prisma.$transaction(async (tx) => {
      // Delete all activities
      if (account.activities && account.activities.length > 0) {
        await tx.crmActivity.deleteMany({
          where: { accountId: id },
        });
      }

      // Delete all contacts (which will cascade delete their activities)
      if (account.contacts && account.contacts.length > 0) {
        await tx.crmContact.deleteMany({
          where: { accountId: id },
        });
      }

      // Delete all opportunities (which will cascade delete their activities)
      if (account.opportunities && account.opportunities.length > 0) {
        await tx.crmOpportunity.deleteMany({
          where: { accountId: id },
        });
      }

      // Finally, delete the account itself
      await tx.crmAccount.delete({
        where: { id },
      });
    });
  }

  /**
   * Format account response with proper typing
   */
  private formatAccountResponse(account: any): AccountResponse {
    return {
      ...account,
      childAccounts: account.childAccounts?.map((child: any) =>
        this.formatAccountResponse(child)
      ),
    };
  }
}
