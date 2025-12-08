import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CrmActivity, CrmActivityType, CrmActivityStatus, Prisma } from '@prisma/client';

export interface CreateActivityDto {
  activityType: CrmActivityType;
  subject: string;
  description?: string;
  activityDate: Date;
  durationMinutes?: number;
  accountId?: string;
  contactId?: string;
  opportunityId?: string;
  leadId?: string;
  assignedToUserId?: string;
  createdByUserId: string;
  location?: string;
  tags?: string[];
  isPrivate?: boolean;
}

export interface UpdateActivityDto {
  subject?: string;
  description?: string;
  durationMinutes?: number;
  location?: string;
  outcome?: string;
  tags?: string[];
}

export interface CompleteActivityDto {
  outcome: string;
}

@Injectable()
export class ActivityService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new activity
   */
  async create(tenantId: string, dto: CreateActivityDto): Promise<CrmActivity> {
    // Validate related entities
    if (dto.accountId) {
      const account = await this.prisma.crmAccount.findFirst({
        where: { id: dto.accountId, tenantId },
      });
      if (!account) {
        throw new NotFoundException(`Account not found: ${dto.accountId}`);
      }
    }

    if (dto.contactId) {
      const contact = await this.prisma.crmContact.findFirst({
        where: { id: dto.contactId, tenantId },
      });
      if (!contact) {
        throw new NotFoundException(`Contact not found: ${dto.contactId}`);
      }
    }

    if (dto.opportunityId) {
      const opportunity = await this.prisma.crmOpportunity.findFirst({
        where: { id: dto.opportunityId, tenantId },
      });
      if (!opportunity) {
        throw new NotFoundException(`Opportunity not found: ${dto.opportunityId}`);
      }
    }

    if (dto.leadId) {
      const lead = await this.prisma.crmLead.findFirst({
        where: { id: dto.leadId, tenantId },
      });
      if (!lead) {
        throw new NotFoundException(`Lead not found: ${dto.leadId}`);
      }
    }

    const activity = await this.prisma.crmActivity.create({
      data: {
        tenantId,
        activityType: dto.activityType,
        subject: dto.subject,
        description: dto.description,
        activityDate: dto.activityDate,
        durationMinutes: dto.durationMinutes,
        accountId: dto.accountId,
        contactId: dto.contactId,
        opportunityId: dto.opportunityId,
        leadId: dto.leadId,
        assignedToUserId: dto.assignedToUserId,
        createdByUserId: dto.createdByUserId,
        location: dto.location,
        tags: dto.tags || [],
        isPrivate: dto.isPrivate || false,
        status: CrmActivityStatus.PLANNED,
      },
    });

    // Update last contact date on related entities
    if (dto.accountId) {
      await this.prisma.crmAccount.update({
        where: { id: dto.accountId },
        data: { lastContactDate: dto.activityDate },
      });
    }

    if (dto.contactId) {
      await this.prisma.crmContact.update({
        where: { id: dto.contactId },
        data: { lastContactDate: dto.activityDate },
      });
    }

    return activity;
  }

  /**
   * Get activity by ID
   */
  async findOne(tenantId: string, id: string): Promise<CrmActivity> {
    const activity = await this.prisma.crmActivity.findFirst({
      where: { id, tenantId },
    });

    if (!activity) {
      throw new NotFoundException(`Activity not found: ${id}`);
    }

    return activity;
  }

  /**
   * Get all activities with filtering
   */
  async findAll(
    tenantId: string,
    filters?: {
      activityType?: CrmActivityType;
      status?: CrmActivityStatus;
      accountId?: string;
      contactId?: string;
      opportunityId?: string;
      leadId?: string;
      assignedToUserId?: string;
      startDate?: Date;
      endDate?: Date;
      skip?: number;
      take?: number;
    }
  ) {
    const skip = filters?.skip || 0;
    const take = filters?.take || 20;

    const where: Prisma.CrmActivityWhereInput = {
      tenantId,
      ...(filters?.activityType && { activityType: filters.activityType }),
      ...(filters?.status && { status: filters.status }),
      ...(filters?.accountId && { accountId: filters.accountId }),
      ...(filters?.contactId && { contactId: filters.contactId }),
      ...(filters?.opportunityId && { opportunityId: filters.opportunityId }),
      ...(filters?.leadId && { leadId: filters.leadId }),
      ...(filters?.assignedToUserId && { assignedToUserId: filters.assignedToUserId }),
      ...(filters?.startDate ||
        filters?.endDate) && {
        activityDate: {
          ...(filters?.startDate && { gte: filters.startDate }),
          ...(filters?.endDate && { lte: filters.endDate }),
        },
      },
    };

    const [activities, total] = await Promise.all([
      this.prisma.crmActivity.findMany({
        where,
        orderBy: { activityDate: 'desc' },
        skip,
        take,
      }),
      this.prisma.crmActivity.count({ where }),
    ]);

    return {
      data: activities,
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Update activity
   */
  async update(tenantId: string, id: string, dto: UpdateActivityDto): Promise<CrmActivity> {
    const activity = await this.findOne(tenantId, id);

    return this.prisma.crmActivity.update({
      where: { id },
      data: {
        subject: dto.subject ?? activity.subject,
        description: dto.description ?? activity.description,
        durationMinutes: dto.durationMinutes ?? activity.durationMinutes,
        location: dto.location ?? activity.location,
        tags: dto.tags ?? activity.tags,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Complete an activity
   */
  async complete(tenantId: string, id: string, dto: CompleteActivityDto): Promise<CrmActivity> {
    const activity = await this.findOne(tenantId, id);

    return this.prisma.crmActivity.update({
      where: { id },
      data: {
        status: CrmActivityStatus.COMPLETED,
        outcome: dto.outcome,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Cancel an activity
   */
  async cancel(tenantId: string, id: string): Promise<CrmActivity> {
    const activity = await this.findOne(tenantId, id);

    return this.prisma.crmActivity.update({
      where: { id },
      data: {
        status: CrmActivityStatus.CANCELLED,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Get account timeline
   */
  async getAccountTimeline(tenantId: string, accountId: string, take: number = 50): Promise<CrmActivity[]> {
    // Validate account
    const account = await this.prisma.crmAccount.findFirst({
      where: { id: accountId, tenantId },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    return this.prisma.crmActivity.findMany({
      where: {
        tenantId,
        accountId,
      },
      orderBy: { activityDate: 'desc' },
      take,
    });
  }

  /**
   * Get contact timeline
   */
  async getContactTimeline(tenantId: string, contactId: string, take: number = 50): Promise<CrmActivity[]> {
    // Validate contact
    const contact = await this.prisma.crmContact.findFirst({
      where: { id: contactId, tenantId },
    });

    if (!contact) {
      throw new NotFoundException(`Contact not found: ${contactId}`);
    }

    return this.prisma.crmActivity.findMany({
      where: {
        tenantId,
        contactId,
      },
      orderBy: { activityDate: 'desc' },
      take,
    });
  }

  /**
   * Get opportunity timeline
   */
  async getOpportunityTimeline(
    tenantId: string,
    opportunityId: string,
    take: number = 50
  ): Promise<CrmActivity[]> {
    // Validate opportunity
    const opportunity = await this.prisma.crmOpportunity.findFirst({
      where: { id: opportunityId, tenantId },
    });

    if (!opportunity) {
      throw new NotFoundException(`Opportunity not found: ${opportunityId}`);
    }

    return this.prisma.crmActivity.findMany({
      where: {
        tenantId,
        opportunityId,
      },
      orderBy: { activityDate: 'desc' },
      take,
    });
  }

  /**
   * Get activity summary by user
   */
  async getActivitySummaryByUser(
    tenantId: string,
    userId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<any> {
    const where: any = {
      tenantId,
      createdByUserId: userId,
    };

    if (startDate || endDate) {
      where.activityDate = {
        ...(startDate && { gte: startDate }),
        ...(endDate && { lte: endDate }),
      };
    }

    const activities = await this.prisma.crmActivity.findMany({
      where,
    });

    const byType: any = {};
    const byStatus: any = {};

    for (const activity of activities) {
      byType[activity.activityType] = (byType[activity.activityType] || 0) + 1;
      byStatus[activity.status] = (byStatus[activity.status] || 0) + 1;
    }

    return {
      userId,
      totalActivities: activities.length,
      byType,
      byStatus,
      averageDuration: activities.reduce((sum, a) => sum + (a.durationMinutes || 0), 0) / activities.length || 0,
    };
  }

  /**
   * Get activity effectiveness metrics
   */
  async getActivityEffectiveness(tenantId: string, startDate?: Date, endDate?: Date): Promise<any> {
    const where: any = { tenantId };

    if (startDate || endDate) {
      where.activityDate = {
        ...(startDate && { gte: startDate }),
        ...(endDate && { lte: endDate }),
      };
    }

    const activities = await this.prisma.crmActivity.findMany({
      where,
    });

    const byType: any = {};

    for (const activity of activities) {
      if (!byType[activity.activityType]) {
        byType[activity.activityType] = {
          count: 0,
          completed: 0,
          cancelled: 0,
          successRate: 0,
        };
      }

      byType[activity.activityType].count++;

      if (activity.status === CrmActivityStatus.COMPLETED) {
        byType[activity.activityType].completed++;
      } else if (activity.status === CrmActivityStatus.CANCELLED) {
        byType[activity.activityType].cancelled++;
      }

      byType[activity.activityType].successRate =
        (byType[activity.activityType].completed / byType[activity.activityType].count) * 100;
    }

    return {
      totalActivities: activities.length,
      completedCount: activities.filter(a => a.status === CrmActivityStatus.COMPLETED).length,
      cancelledCount: activities.filter(a => a.status === CrmActivityStatus.CANCELLED).length,
      completionRate:
        (activities.filter(a => a.status === CrmActivityStatus.COMPLETED).length / activities.length) * 100 || 0,
      byType,
    };
  }
}
