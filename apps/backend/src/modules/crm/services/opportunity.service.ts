// @ts-nocheck
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';
import { CrmOpportunity, CrmOpportunityStatus, CrmForecastCategory, Prisma } from '@prisma/client';

export interface CreateOpportunityDto {
  opportunityNumber: string;
  opportunityName: string;
  accountId: string;
  contactId?: string;
  amount: number;
  currency?: string;
  pipelineStageId: string;
  probability?: number;
  closeDate?: Date;
  leadSource?: string;
  campaignId?: string;
  opportunityOwnerUserId?: string;
  description?: string;
  tags?: string[];
}

export interface UpdateOpportunityDto {
  opportunityName?: string;
  amount?: number;
  probability?: number;
  closeDate?: Date;
  nextStep?: string;
  description?: string;
  tags?: string[];
}

export interface AddProductDto {
  productName: string;
  productCode?: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
}

export interface MoveStageDto {
  pipelineStageId: string;
  notes?: string;
}

export interface WinOpportunityDto {
  wonReason?: string;
}

export interface LoseOpportunityDto {
  lostReason?: string;
}

@Injectable()
export class OpportunityService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new opportunity
   */
  async create(tenantId: string, dto: CreateOpportunityDto): Promise<CrmOpportunity> {
    // Validate account exists
    const account = await this.prisma.crmAccount.findFirst({
      where: { id: dto.accountId, tenantId },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${dto.accountId}`);
    }

    // Validate pipeline stage exists
    const stage = await this.prisma.crmPipelineStage.findFirst({
      where: { id: dto.pipelineStageId, tenantId },
    });

    if (!stage) {
      throw new NotFoundException(`Pipeline stage not found: ${dto.pipelineStageId}`);
    }

    // Calculate expected revenue (amount × probability)
    const probability = dto.probability || stage.probability.toNumber();
    const expectedRevenue = new Decimal(dto.amount).mul(new Decimal(probability)).div(100);

    const opportunity = await this.prisma.crmOpportunity.create({
      data: {
        tenantId,
        opportunityNumber: dto.opportunityNumber,
        opportunityName: dto.opportunityName,
        accountId: dto.accountId,
        contactId: dto.contactId,
        amount: new Decimal(dto.amount),
        currency: dto.currency || 'USD',
        expectedRevenue,
        pipelineStageId: dto.pipelineStageId,
        probability: new Decimal(probability),
        closeDate: dto.closeDate,
        stage: stage.stageName,
        leadSource: dto.leadSource,
        campaignId: dto.campaignId,
        opportunityOwnerUserId: dto.opportunityOwnerUserId,
        status: CrmOpportunityStatus.OPEN,
        forecastCategory: CrmForecastCategory.PIPELINE,
        description: dto.description,
        tags: dto.tags || [],
      },
    });

    // Record stage history
    await this.prisma.crmOpportunityStageHistory.create({
      data: {
        opportunityId: opportunity.id,
        pipelineStageId: dto.pipelineStageId,
        enteredAt: new Date(),
      },
    });

    // Update account metrics
    await this.updateAccountMetrics(tenantId, dto.accountId);

    return opportunity;
  }

  /**
   * Get opportunity by ID
   */
  async findOne(tenantId: string, id: string): Promise<CrmOpportunity> {
    const opportunity = await this.prisma.crmOpportunity.findFirst({
      where: {
        id,
        tenantId,
      },
    });

    if (!opportunity) {
      throw new NotFoundException(`Opportunity not found: ${id}`);
    }

    return opportunity;
  }

  /**
   * Get all opportunities with filtering
   */
  async findAll(
    tenantId: string,
    filters?: {
      accountId?: string;
      status?: CrmOpportunityStatus;
      opportunityOwnerUserId?: string;
      search?: string;
      skip?: number;
      take?: number;
    }
  ) {
    const skip = filters?.skip || 0;
    const take = filters?.take || 20;

    const where: Prisma.CrmOpportunityWhereInput = {
      tenantId,
      ...(filters?.accountId && { accountId: filters.accountId }),
      ...(filters?.status && { status: filters.status }),
      ...(filters?.opportunityOwnerUserId && { opportunityOwnerUserId: filters.opportunityOwnerUserId }),
      ...(filters?.search && {
        OR: [
          { opportunityName: { contains: filters.search, mode: 'insensitive' } },
          { opportunityNumber: { contains: filters.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [opportunities, total] = await Promise.all([
      this.prisma.crmOpportunity.findMany({
        where,
        orderBy: { closeDate: 'asc' },
        skip,
        take,
      }),
      this.prisma.crmOpportunity.count({ where }),
    ]);

    return {
      data: opportunities,
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Update an opportunity
   */
  async update(
    tenantId: string,
    id: string,
    dto: UpdateOpportunityDto
  ): Promise<CrmOpportunity> {
    const opportunity = await this.findOne(tenantId, id);

    const updateData: any = {
      opportunityName: dto.opportunityName ?? opportunity.opportunityName,
      closeDate: dto.closeDate ?? opportunity.closeDate,
      nextStep: dto.nextStep ?? opportunity.nextStep,
      description: dto.description ?? opportunity.description,
      tags: dto.tags ?? opportunity.tags,
    };

    // Update probability and expected revenue if amount changed
    if (dto.amount) {
      updateData.amount = new Decimal(dto.amount);
      updateData.expectedRevenue = new Decimal(dto.amount).mul(opportunity.probability).div(100);
    }

    if (dto.probability) {
      updateData.probability = new Decimal(dto.probability);
      updateData.expectedRevenue = opportunity.amount.mul(new Decimal(dto.probability)).div(100);
    }

    const updated = await this.prisma.crmOpportunity.update({
      where: { id },
      data: updateData,
    });

    return updated;
  }

  /**
   * Move opportunity to a new pipeline stage
   */
  async moveToStage(
    tenantId: string,
    opportunityId: string,
    stageId: string,
    notes?: string
  ): Promise<CrmOpportunity> {
    const opportunity = await this.findOne(tenantId, opportunityId);

    // Validate new stage
    const newStage = await this.prisma.crmPipelineStage.findFirst({
      where: { id: stageId, tenantId },
    });

    if (!newStage) {
      throw new NotFoundException(`Pipeline stage not found: ${stageId}`);
    }

    // Validate stage progression (can't skip stages)
    const currentStage = await this.prisma.crmPipelineStage.findFirst({
      where: { id: opportunity.pipelineStageId, tenantId },
    });

    if (newStage.sortOrder > currentStage!.sortOrder + 1) {
      throw new BadRequestException('Cannot skip pipeline stages');
    }

    // Exit previous stage
    const currentHistory = await this.prisma.crmOpportunityStageHistory.findFirst({
      where: {
        opportunityId,
        exitedAt: null,
      },
      orderBy: { enteredAt: 'desc' },
    });

    if (currentHistory) {
      const durationDays = Math.floor(
        (new Date().getTime() - currentHistory.enteredAt.getTime()) / (1000 * 60 * 60 * 24)
      );

      await this.prisma.crmOpportunityStageHistory.update({
        where: { id: currentHistory.id },
        data: {
          exitedAt: new Date(),
          durationDays,
        },
      });
    }

    // Enter new stage
    await this.prisma.crmOpportunityStageHistory.create({
      data: {
        opportunityId,
        pipelineStageId: stageId,
        enteredAt: new Date(),
        changedBy: 'system',
        notes,
      },
    });

    // Update opportunity with new stage and probability
    const updated = await this.prisma.crmOpportunity.update({
      where: { id: opportunityId },
      data: {
        pipelineStageId: stageId,
        stage: newStage.stageName,
        probability: newStage.probability,
        expectedRevenue: opportunity.amount.mul(newStage.probability).div(100),
        forecastCategory: newStage.isWon
          ? CrmForecastCategory.CLOSED
          : newStage.isClosed
            ? CrmForecastCategory.OMITTED
            : CrmForecastCategory.PIPELINE,
      },
    });

    return updated;
  }

  /**
   * Mark opportunity as won
   */
  async markAsWon(tenantId: string, opportunityId: string, dto: WinOpportunityDto): Promise<CrmOpportunity> {
    const opportunity = await this.findOne(tenantId, opportunityId);

    if (opportunity.status === CrmOpportunityStatus.WON) {
      throw new BadRequestException('Opportunity is already won');
    }

    const closingStage = await this.prisma.crmPipelineStage.findFirst({
      where: {
        tenantId,
        isWon: true,
      },
    });

    const updated = await this.prisma.crmOpportunity.update({
      where: { id: opportunityId },
      data: {
        status: CrmOpportunityStatus.WON,
        wonReason: dto.wonReason,
        actualCloseDate: new Date(),
        probability: new Decimal(100),
        expectedRevenue: opportunity.amount,
        forecastCategory: CrmForecastCategory.CLOSED,
        pipelineStageId: closingStage?.id,
        stage: closingStage?.stageName || 'Closed Won',
      },
    });

    // Update account metrics
    await this.updateAccountMetrics(tenantId, opportunity.accountId);

    // Update account total revenue
    const account = await this.prisma.crmAccount.findUnique({
      where: { id: opportunity.accountId },
    });

    if (account) {
      await this.prisma.crmAccount.update({
        where: { id: opportunity.accountId },
        data: {
          totalRevenue: account.totalRevenue.add(opportunity.amount),
        },
      });
    }

    return updated;
  }

  /**
   * Mark opportunity as lost
   */
  async markAsLost(
    tenantId: string,
    opportunityId: string,
    dto: LoseOpportunityDto
  ): Promise<CrmOpportunity> {
    const opportunity = await this.findOne(tenantId, opportunityId);

    if (opportunity.status === CrmOpportunityStatus.LOST) {
      throw new BadRequestException('Opportunity is already lost');
    }

    const closingStage = await this.prisma.crmPipelineStage.findFirst({
      where: {
        tenantId,
        isClosed: true,
        isWon: false,
      },
    });

    const updated = await this.prisma.crmOpportunity.update({
      where: { id: opportunityId },
      data: {
        status: CrmOpportunityStatus.LOST,
        lostReason: dto.lostReason,
        actualCloseDate: new Date(),
        probability: new Decimal(0),
        expectedRevenue: new Decimal(0),
        forecastCategory: CrmForecastCategory.CLOSED,
        pipelineStageId: closingStage?.id,
        stage: closingStage?.stageName || 'Closed Lost',
      },
    });

    return updated;
  }

  /**
   * Add product to opportunity
   */
  async addProduct(
    tenantId: string,
    opportunityId: string,
    dto: AddProductDto
  ): Promise<any> {
    const opportunity = await this.findOne(tenantId, opportunityId);

    const quantity = new Decimal(dto.quantity);
    const unitPrice = new Decimal(dto.unitPrice);
    const discount = new Decimal(dto.discount || 0);

    const totalPrice = quantity.mul(unitPrice).mul(new Decimal(100 - discount.toNumber()).div(100));

    const product = await this.prisma.crmOpportunityProduct.create({
      data: {
        opportunityId,
        productName: dto.productName,
        productCode: dto.productCode,
        description: dto.description,
        quantity,
        unitPrice,
        discount,
        totalPrice,
      },
    });

    return product;
  }

  /**
   * Get opportunity products
   */
  async getProducts(tenantId: string, opportunityId: string): Promise<any[]> {
    const opportunity = await this.findOne(tenantId, opportunityId);

    return this.prisma.crmOpportunityProduct.findMany({
      where: { opportunityId },
      orderBy: { sortOrder: 'asc' },
    });
  }

  /**
   * Get pipeline metrics (stage breakdown, conversion rates, etc.)
   */
  async getPipelineMetrics(tenantId: string, pipelineId: string): Promise<any> {
    // Get all stages for pipeline
    const stages = await this.prisma.crmPipelineStage.findMany({
      where: { tenantId, pipelineId },
      orderBy: { sortOrder: 'asc' },
    });

    const stageMetrics = [];
    let totalValue = new Decimal(0);
    let totalCount = 0;

    for (const stage of stages) {
      const opportunities = await this.prisma.crmOpportunity.findMany({
        where: {
          tenantId,
          pipelineStageId: stage.id,
        },
      });

      const stageValue = opportunities.reduce((sum, opp) => sum.add(opp.expectedRevenue!), new Decimal(0));

      stageMetrics.push({
        stageId: stage.id,
        stageName: stage.stageName,
        opportunityCount: opportunities.length,
        totalValue: stageValue.toNumber(),
        averageValue: opportunities.length > 0 ? stageValue.div(opportunities.length).toNumber() : 0,
        probability: stage.probability.toNumber(),
        weightedValue: stageValue.mul(stage.probability).div(100).toNumber(),
      });

      totalValue = totalValue.add(stageValue);
      totalCount += opportunities.length;
    }

    const weightedValue = stageMetrics.reduce((sum, metric) => sum + metric.weightedValue, 0);

    return {
      pipelineId,
      stages: stageMetrics,
      totalValue: totalValue.toNumber(),
      weightedValue,
      opportunityCount: totalCount,
      averageValue: totalCount > 0 ? totalValue.div(totalCount).toNumber() : 0,
    };
  }

  /**
   * Get forecast report
   */
  async getForecast(tenantId: string, category?: CrmForecastCategory): Promise<any> {
    const where: any = { tenantId };
    if (category) {
      where.forecastCategory = category;
    }

    const opportunities = await this.prisma.crmOpportunity.findMany({
      where,
    });

    const byCategory: any = {};
    let totalValue = new Decimal(0);
    let totalWeightedValue = new Decimal(0);

    for (const opp of opportunities) {
      if (!byCategory[opp.forecastCategory]) {
        byCategory[opp.forecastCategory] = {
          opportunityCount: 0,
          totalValue: new Decimal(0),
          weightedValue: new Decimal(0),
        };
      }

      byCategory[opp.forecastCategory].opportunityCount++;
      byCategory[opp.forecastCategory].totalValue = byCategory[opp.forecastCategory].totalValue.add(opp.amount);
      byCategory[opp.forecastCategory].weightedValue = byCategory[opp.forecastCategory].weightedValue.add(
        opp.expectedRevenue || new Decimal(0)
      );

      totalValue = totalValue.add(opp.amount);
      totalWeightedValue = totalWeightedValue.add(opp.expectedRevenue || new Decimal(0));
    }

    const formattedByCategory: any = {};
    for (const cat in byCategory) {
      formattedByCategory[cat] = {
        ...byCategory[cat],
        totalValue: byCategory[cat].totalValue.toNumber(),
        weightedValue: byCategory[cat].weightedValue.toNumber(),
      };
    }

    return {
      byCategory: formattedByCategory,
      totalValue: totalValue.toNumber(),
      totalWeightedValue: totalWeightedValue.toNumber(),
    };
  }

  /**
   * Update account metrics after opportunity changes
   */
  private async updateAccountMetrics(tenantId: string, accountId: string): Promise<void> {
    const opportunities = await this.prisma.crmOpportunity.findMany({
      where: {
        tenantId,
        accountId,
        status: CrmOpportunityStatus.OPEN,
      },
    });

    const pipelineValue = opportunities.reduce(
      (sum, opp) => sum.add(opp.expectedRevenue || new Decimal(0)),
      new Decimal(0)
    );

    await this.prisma.crmAccount.update({
      where: { id: accountId },
      data: {
        // Could add pipeline value tracking here
        updatedAt: new Date(),
      },
    });
  }
}
