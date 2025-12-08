import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CrmTask, CrmTaskType, CrmTaskStatus, CrmTaskPriority, Prisma } from '@prisma/client';

export interface CreateTaskDto {
  subject: string;
  description?: string;
  taskType?: CrmTaskType;
  priority?: CrmTaskPriority;
  dueDate?: Date;
  reminderDate?: Date;
  accountId?: string;
  contactId?: string;
  opportunityId?: string;
  leadId?: string;
  assignedToUserId?: string;
  createdByUserId: string;
  tags?: string[];
}

export interface UpdateTaskDto {
  subject?: string;
  description?: string;
  priority?: CrmTaskPriority;
  dueDate?: Date;
  reminderDate?: Date;
  assignedToUserId?: string;
  tags?: string[];
}

export interface CompleteTaskDto {
  notes?: string;
}

@Injectable()
export class TaskService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new task
   */
  async create(tenantId: string, dto: CreateTaskDto): Promise<CrmTask> {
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

    const task = await this.prisma.crmTask.create({
      data: {
        tenantId,
        subject: dto.subject,
        description: dto.description,
        taskType: dto.taskType || CrmTaskType.TODO,
        priority: dto.priority || CrmTaskPriority.MEDIUM,
        dueDate: dto.dueDate,
        reminderDate: dto.reminderDate,
        accountId: dto.accountId,
        contactId: dto.contactId,
        opportunityId: dto.opportunityId,
        leadId: dto.leadId,
        assignedToUserId: dto.assignedToUserId,
        createdByUserId: dto.createdByUserId,
        status: CrmTaskStatus.NOT_STARTED,
        tags: dto.tags || [],
      },
    });

    return task;
  }

  /**
   * Get task by ID
   */
  async findOne(tenantId: string, id: string): Promise<CrmTask> {
    const task = await this.prisma.crmTask.findFirst({
      where: { id, tenantId },
    });

    if (!task) {
      throw new NotFoundException(`Task not found: ${id}`);
    }

    return task;
  }

  /**
   * Get all tasks with filtering
   */
  async findAll(
    tenantId: string,
    filters?: {
      status?: CrmTaskStatus;
      priority?: CrmTaskPriority;
      assignedToUserId?: string;
      accountId?: string;
      contactId?: string;
      opportunityId?: string;
      leadId?: string;
      overdue?: boolean;
      skip?: number;
      take?: number;
    }
  ) {
    const skip = filters?.skip || 0;
    const take = filters?.take || 20;

    const where: Prisma.CrmTaskWhereInput = {
      tenantId,
      ...(filters?.status && { status: filters.status }),
      ...(filters?.priority && { priority: filters.priority }),
      ...(filters?.assignedToUserId && { assignedToUserId: filters.assignedToUserId }),
      ...(filters?.accountId && { accountId: filters.accountId }),
      ...(filters?.contactId && { contactId: filters.contactId }),
      ...(filters?.opportunityId && { opportunityId: filters.opportunityId }),
      ...(filters?.leadId && { leadId: filters.leadId }),
      ...(filters?.overdue && {
        dueDate: { lt: new Date() },
        status: { not: CrmTaskStatus.COMPLETED },
      }),
    };

    const [tasks, total] = await Promise.all([
      this.prisma.crmTask.findMany({
        where,
        orderBy: [{ priority: 'asc' }, { dueDate: 'asc' }],
        skip,
        take,
      }),
      this.prisma.crmTask.count({ where }),
    ]);

    return {
      data: tasks,
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Update task
   */
  async update(tenantId: string, id: string, dto: UpdateTaskDto): Promise<CrmTask> {
    const task = await this.findOne(tenantId, id);

    return this.prisma.crmTask.update({
      where: { id },
      data: {
        subject: dto.subject ?? task.subject,
        description: dto.description ?? task.description,
        priority: dto.priority ?? task.priority,
        dueDate: dto.dueDate ?? task.dueDate,
        reminderDate: dto.reminderDate ?? task.reminderDate,
        assignedToUserId: dto.assignedToUserId ?? task.assignedToUserId,
        tags: dto.tags ?? task.tags,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Start task
   */
  async start(tenantId: string, id: string): Promise<CrmTask> {
    const task = await this.findOne(tenantId, id);

    return this.prisma.crmTask.update({
      where: { id },
      data: {
        status: CrmTaskStatus.IN_PROGRESS,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Complete task
   */
  async complete(tenantId: string, id: string, dto?: CompleteTaskDto): Promise<CrmTask> {
    const task = await this.findOne(tenantId, id);

    return this.prisma.crmTask.update({
      where: { id },
      data: {
        status: CrmTaskStatus.COMPLETED,
        completedDate: new Date(),
        description: dto?.notes ? `${task.description || ''}\n\nCompleted: ${dto.notes}` : task.description,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Defer task
   */
  async defer(tenantId: string, id: string, newDueDate: Date): Promise<CrmTask> {
    const task = await this.findOne(tenantId, id);

    return this.prisma.crmTask.update({
      where: { id },
      data: {
        status: CrmTaskStatus.DEFERRED,
        dueDate: newDueDate,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Get tasks by assignee
   */
  async getTasksByAssignee(
    tenantId: string,
    userId: string,
    filters?: {
      status?: CrmTaskStatus;
      overdue?: boolean;
      skip?: number;
      take?: number;
    }
  ) {
    const skip = filters?.skip || 0;
    const take = filters?.take || 20;

    const where: Prisma.CrmTaskWhereInput = {
      tenantId,
      assignedToUserId: userId,
      ...(filters?.status && { status: filters.status }),
      ...(filters?.overdue && {
        dueDate: { lt: new Date() },
        status: { not: CrmTaskStatus.COMPLETED },
      }),
    };

    const [tasks, total] = await Promise.all([
      this.prisma.crmTask.findMany({
        where,
        orderBy: [{ priority: 'asc' }, { dueDate: 'asc' }],
        skip,
        take,
      }),
      this.prisma.crmTask.count({ where }),
    ]);

    return {
      data: tasks,
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Get overdue tasks
   */
  async getOverdueTasks(tenantId: string, userId?: string) {
    const where: Prisma.CrmTaskWhereInput = {
      tenantId,
      dueDate: { lt: new Date() },
      status: { not: CrmTaskStatus.COMPLETED },
      ...(userId && { assignedToUserId: userId }),
    };

    const tasks = await this.prisma.crmTask.findMany({
      where,
      orderBy: { dueDate: 'asc' },
    });

    return tasks;
  }

  /**
   * Get upcoming tasks
   */
  async getUpcomingTasks(tenantId: string, days: number = 7, userId?: string) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);

    const where: Prisma.CrmTaskWhereInput = {
      tenantId,
      dueDate: {
        gte: new Date(),
        lte: futureDate,
      },
      status: { not: CrmTaskStatus.COMPLETED },
      ...(userId && { assignedToUserId: userId }),
    };

    const tasks = await this.prisma.crmTask.findMany({
      where,
      orderBy: { dueDate: 'asc' },
    });

    return tasks;
  }

  /**
   * Get task statistics for user
   */
  async getUserTaskStats(tenantId: string, userId: string): Promise<any> {
    const tasks = await this.prisma.crmTask.findMany({
      where: {
        tenantId,
        assignedToUserId: userId,
      },
    });

    const byStatus: any = {};
    const byPriority: any = {};

    for (const task of tasks) {
      byStatus[task.status] = (byStatus[task.status] || 0) + 1;
      byPriority[task.priority] = (byPriority[task.priority] || 0) + 1;
    }

    const overdueCount = tasks.filter(
      t => t.dueDate && t.dueDate < new Date() && t.status !== CrmTaskStatus.COMPLETED
    ).length;

    const completionRate =
      tasks.length > 0 ? ((byStatus[CrmTaskStatus.COMPLETED] || 0) / tasks.length) * 100 : 0;

    return {
      userId,
      totalTasks: tasks.length,
      completedTasks: byStatus[CrmTaskStatus.COMPLETED] || 0,
      inProgressTasks: byStatus[CrmTaskStatus.IN_PROGRESS] || 0,
      notStartedTasks: byStatus[CrmTaskStatus.NOT_STARTED] || 0,
      overdueCount,
      completionRate: Math.round(completionRate),
      byStatus,
      byPriority,
    };
  }
}
