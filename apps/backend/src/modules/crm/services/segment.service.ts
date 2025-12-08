// @ts-nocheck
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CrmSegment, CrmSegmentType, Prisma, Decimal } from '@prisma/client';

export interface CreateSegmentDto {
  segmentName: string;
  description?: string;
  segmentType: CrmSegmentType;
  criteria?: any;
  isDynamic?: boolean;
}

export interface UpdateSegmentDto {
  segmentName?: string;
  description?: string;
  criteria?: any;
  isActive?: boolean;
}

@Injectable()
export class SegmentService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new segment
   */
  async create(tenantId: string, dto: CreateSegmentDto): Promise<CrmSegment> {
    // Check for duplicate name
    const existing = await this.prisma.crmSegment.findFirst({
      where: { tenantId, segmentName: dto.segmentName },
    });

    if (existing) {
      throw new BadRequestException(`Segment name already exists: ${dto.segmentName}`);
    }

    const segment = await this.prisma.crmSegment.create({
      data: {
        tenantId,
        segmentName: dto.segmentName,
        description: dto.description,
        segmentType: dto.segmentType,
        criteria: dto.criteria,
        isDynamic: dto.isDynamic !== false, // Default to true
        isActive: true,
        memberCount: 0,
      },
    });

    // If dynamic, immediately evaluate and populate
    if (segment.isDynamic) {
      await this.refreshSegment(tenantId, segment.id);
    }

    return segment;
  }

  /**
   * Get segment by ID
   */
  async findOne(tenantId: string, id: string): Promise<CrmSegment> {
    const segment = await this.prisma.crmSegment.findFirst({
      where: { id, tenantId },
    });

    if (!segment) {
      throw new NotFoundException(`Segment not found: ${id}`);
    }

    return segment;
  }

  /**
   * Get all segments
   */
  async findAll(tenantId: string, filters?: { segmentType?: CrmSegmentType; isActive?: boolean }) {
    const where: Prisma.CrmSegmentWhereInput = {
      tenantId,
      ...(filters?.segmentType && { segmentType: filters.segmentType }),
      ...(filters?.isActive !== undefined && { isActive: filters.isActive }),
    };

    return this.prisma.crmSegment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Update segment
   */
  async update(tenantId: string, id: string, dto: UpdateSegmentDto): Promise<CrmSegment> {
    const segment = await this.findOne(tenantId, id);

    const updated = await this.prisma.crmSegment.update({
      where: { id },
      data: {
        segmentName: dto.segmentName ?? segment.segmentName,
        description: dto.description ?? segment.description,
        criteria: dto.criteria ?? segment.criteria,
        isActive: dto.isActive ?? segment.isActive,
        updatedAt: new Date(),
      },
    });

    // If criteria changed and dynamic, refresh
    if (updated.isDynamic && dto.criteria) {
      await this.refreshSegment(tenantId, id);
    }

    return updated;
  }

  /**
   * Delete segment
   */
  async delete(tenantId: string, id: string): Promise<void> {
    const segment = await this.findOne(tenantId, id);

    // Remove all account memberships
    await this.prisma.crmAccountSegment.deleteMany({
      where: { segmentId: id },
    });

    // Delete segment
    await this.prisma.crmSegment.delete({
      where: { id },
    });
  }

  /**
   * Add account to segment manually
   */
  async addAccountToSegment(tenantId: string, segmentId: string, accountId: string): Promise<void> {
    const segment = await this.findOne(tenantId, segmentId);

    // Validate account
    const account = await this.prisma.crmAccount.findFirst({
      where: { id: accountId, tenantId },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    // Check if already in segment
    const existing = await this.prisma.crmAccountSegment.findUnique({
      where: { accountId_segmentId: { accountId, segmentId } },
    });

    if (!existing) {
      await this.prisma.crmAccountSegment.create({
        data: {
          accountId,
          segmentId,
        },
      });

      // Update member count
      const newCount = await this.prisma.crmAccountSegment.count({
        where: { segmentId },
      });

      await this.prisma.crmSegment.update({
        where: { id: segmentId },
        data: { memberCount: newCount },
      });
    }
  }

  /**
   * Remove account from segment
   */
  async removeAccountFromSegment(tenantId: string, segmentId: string, accountId: string): Promise<void> {
    const segment = await this.findOne(tenantId, segmentId);

    await this.prisma.crmAccountSegment.deleteMany({
      where: { accountId, segmentId },
    });

    // Update member count
    const newCount = await this.prisma.crmAccountSegment.count({
      where: { segmentId },
    });

    await this.prisma.crmSegment.update({
      where: { id: segmentId },
      data: { memberCount: newCount },
    });
  }

  /**
   * Get segment members
   */
  async getSegmentMembers(tenantId: string, segmentId: string, skip: number = 0, take: number = 20) {
    const segment = await this.findOne(tenantId, segmentId);

    const [members, total] = await Promise.all([
      this.prisma.crmAccountSegment.findMany({
        where: { segmentId },
        include: { account: true },
        orderBy: { addedAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.crmAccountSegment.count({ where: { segmentId } }),
    ]);

    return {
      data: members.map(m => m.account),
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Refresh dynamic segment (re-evaluate and update membership)
   */
  async refreshSegment(tenantId: string, segmentId: string): Promise<void> {
    const segment = await this.findOne(tenantId, segmentId);

    if (!segment.isDynamic) {
      throw new BadRequestException('Can only refresh dynamic segments');
    }

    // Get all accounts for tenant
    const accounts = await this.prisma.crmAccount.findMany({
      where: { tenantId },
    });

    // Clear existing membership
    await this.prisma.crmAccountSegment.deleteMany({
      where: { segmentId },
    });

    // Evaluate each account
    let memberCount = 0;
    for (const account of accounts) {
      const matches = await this.evaluateCriteria(account, segment.criteria);
      if (matches) {
        await this.prisma.crmAccountSegment.create({
          data: { accountId: account.id, segmentId },
        });
        memberCount++;
      }
    }

    // Update member count
    await this.prisma.crmSegment.update({
      where: { id: segmentId },
      data: { memberCount },
    });
  }

  /**
   * Evaluate if an account matches segment criteria
   */
  async evaluateCriteria(account: any, criteria: any): Promise<boolean> {
    if (!criteria) return false;

    // Support for complex criteria with AND/OR logic
    if (criteria.operator === 'AND') {
      const results = await Promise.all(
        criteria.conditions.map((cond: any) => this.evaluateCriteria(account, cond))
      );
      return results.every(Boolean);
    }

    if (criteria.operator === 'OR') {
      const results = await Promise.all(
        criteria.conditions.map((cond: any) => this.evaluateCriteria(account, cond))
      );
      return results.some(Boolean);
    }

    // Single condition evaluation
    const { field, operator, value } = criteria;
    const accountValue = this.getNestedProperty(account, field);

    switch (operator) {
      case 'equals':
        return accountValue === value;
      case 'notEquals':
        return accountValue !== value;
      case 'contains':
        return String(accountValue).includes(value);
      case 'notContains':
        return !String(accountValue).includes(value);
      case 'greaterThan':
        return Number(accountValue) > Number(value);
      case 'greaterThanOrEqual':
        return Number(accountValue) >= Number(value);
      case 'lessThan':
        return Number(accountValue) < Number(value);
      case 'lessThanOrEqual':
        return Number(accountValue) <= Number(value);
      case 'in':
        return Array.isArray(value) && value.includes(accountValue);
      case 'notIn':
        return Array.isArray(value) && !value.includes(accountValue);
      case 'between':
        return Number(accountValue) >= value[0] && Number(accountValue) <= value[1];
      default:
        return false;
    }
  }

  /**
   * RFM Segmentation: Recency, Frequency, Monetary
   */
  async performRFMSegmentation(tenantId: string): Promise<Map<string, any>> {
    const accounts = await this.prisma.crmAccount.findMany({
      where: { tenantId },
    });

    const rfmScores = new Map<string, any>();

    for (const account of accounts) {
      // Get invoices for this account's customer
      const invoices = await this.prisma.invoice.findMany({
        where: { tenantId, customerId: account.id },
        orderBy: { invoiceDate: 'desc' },
      });

      // Calculate Recency (days since last purchase)
      const recencyDays =
        invoices.length > 0
          ? (new Date().getTime() - invoices[0].invoiceDate.getTime()) / (1000 * 60 * 60 * 24)
          : 999;

      // Calculate Frequency (number of purchases)
      const frequency = invoices.length;

      // Calculate Monetary (total revenue)
      const monetary = invoices.reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0);

      // Score each dimension (1-5 scale)
      const recencyScore = this.scoreRecency(recencyDays);
      const frequencyScore = this.scoreFrequency(frequency);
      const monetaryScore = this.scoreMonetary(monetary);

      const segment = this.getRFMSegment(recencyScore, frequencyScore, monetaryScore);

      rfmScores.set(account.id, {
        recency: recencyScore,
        frequency: frequencyScore,
        monetary: monetaryScore,
        segment,
        metrics: {
          recencyDays: Math.round(recencyDays),
          frequency,
          monetary: Math.round(monetary),
        },
      });
    }

    return rfmScores;
  }

  /**
   * Behavioral segmentation based on interaction patterns
   */
  async performBehavioralSegmentation(tenantId: string): Promise<Map<string, string>> {
    const accounts = await this.prisma.crmAccount.findMany({
      where: { tenantId },
    });

    const behavioralSegments = new Map<string, string>();

    for (const account of accounts) {
      // Get activities and interactions
      const activityCount = await this.prisma.crmActivity.count({
        where: { tenantId, accountId: account.id },
      });

      const interactionCount = await this.prisma.crmInteraction.count({
        where: { tenantId, accountId: account.id },
      });

      const opportunityCount = await this.prisma.crmOpportunity.count({
        where: { tenantId, accountId: account.id, status: 'OPEN' },
      });

      // Total engagement score
      const engagementScore = activityCount * 2 + interactionCount + opportunityCount * 3;

      let segment = 'Low Engagement';
      if (engagementScore >= 50) {
        segment = 'Very Highly Engaged';
      } else if (engagementScore >= 30) {
        segment = 'Highly Engaged';
      } else if (engagementScore >= 15) {
        segment = 'Moderately Engaged';
      } else if (engagementScore >= 5) {
        segment = 'Low Engagement';
      }

      behavioralSegments.set(account.id, segment);
    }

    return behavioralSegments;
  }

  /**
   * Value-based segmentation using CLV tiers
   */
  async performValueBasedSegmentation(tenantId: string): Promise<Map<string, string>> {
    const accounts = await this.prisma.crmAccount.findMany({
      where: { tenantId },
    });

    const valueSegments = new Map<string, string>();

    for (const account of accounts) {
      const clv = account.lifetimeValue?.toNumber() || 0;

      let segment = 'Low Value';
      if (clv >= 100000) {
        segment = 'Enterprise';
      } else if (clv >= 50000) {
        segment = 'Premium';
      } else if (clv >= 10000) {
        segment = 'Standard';
      } else if (clv >= 1000) {
        segment = 'Growing';
      }

      valueSegments.set(account.id, segment);
    }

    return valueSegments;
  }

  /**
   * Helper: Score recency (1-5)
   */
  private scoreRecency(days: number): number {
    if (days <= 30) return 5;
    if (days <= 90) return 4;
    if (days <= 180) return 3;
    if (days <= 365) return 2;
    return 1;
  }

  /**
   * Helper: Score frequency (1-5)
   */
  private scoreFrequency(count: number): number {
    if (count >= 20) return 5;
    if (count >= 10) return 4;
    if (count >= 5) return 3;
    if (count >= 2) return 2;
    return 1;
  }

  /**
   * Helper: Score monetary (1-5)
   */
  private scoreMonetary(amount: number): number {
    if (amount >= 100000) return 5;
    if (amount >= 50000) return 4;
    if (amount >= 10000) return 3;
    if (amount >= 1000) return 2;
    return 1;
  }

  /**
   * Helper: Get RFM segment name
   */
  private getRFMSegment(r: number, f: number, m: number): string {
    const total = r + f + m;

    if (total >= 13) return 'Champions';
    if (total >= 10) return 'Loyal Customers';
    if (r >= 4 && f <= 2) return 'Potential Loyalists';
    if (r >= 3 && f >= 3 && m >= 3) return 'Promising';
    if (r <= 2 && f >= 3) return 'At Risk';
    if (r <= 2 && f <= 2) return 'Lost';

    return 'Others';
  }

  /**
   * Helper: Get nested property from object
   */
  private getNestedProperty(obj: any, path: string): any {
    return path.split('.').reduce((current, prop) => current?.[prop], obj);
  }

  /**
   * Get segment statistics
   */
  async getSegmentStatistics(tenantId: string, segmentId: string): Promise<any> {
    const segment = await this.findOne(tenantId, segmentId);

    const members = await this.prisma.crmAccountSegment.findMany({
      where: { segmentId },
      include: { account: true },
    });

    const accounts = members.map(m => m.account);

    // Calculate statistics
    const totalRevenue = accounts.reduce((sum, acc) => sum + (acc.totalRevenue?.toNumber() || 0), 0);
    const averageRevenue = accounts.length > 0 ? totalRevenue / accounts.length : 0;
    const averageHealthScore =
      accounts.length > 0
        ? accounts.reduce((sum, acc) => sum + (acc.healthScore?.toNumber() || 0), 0) / accounts.length
        : 0;

    const accountTypes: any = {};
    for (const account of accounts) {
      accountTypes[account.accountType] = (accountTypes[account.accountType] || 0) + 1;
    }

    return {
      segmentId,
      segmentName: segment.segmentName,
      memberCount: accounts.length,
      totalRevenue: Math.round(totalRevenue),
      averageRevenue: Math.round(averageRevenue),
      averageHealthScore: Math.round(averageHealthScore),
      accountTypes,
      segmentType: segment.segmentType,
      isDynamic: segment.isDynamic,
    };
  }
}
