import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { TaskService } from './task.service';
import { PrismaService } from '../../../common/prisma/prisma.service';

describe('TaskService', () => {
  let service: TaskService;
  let prisma: PrismaService;

  const mockPrismaService = {
    crmTask: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    crmAccount: {
      findFirst: jest.fn(),
    },
    crmContact: {
      findFirst: jest.fn(),
    },
    crmOpportunity: {
      findFirst: jest.fn(),
    },
    crmLead: {
      findFirst: jest.fn(),
    },
  };

  const tenantId = 'tenant-123';
  const taskId = 'task-123';
  const userId = 'user-123';

  const mockTask = {
    id: taskId,
    tenantId,
    subject: 'Follow up call',
    description: 'Call client about proposal',
    taskType: 'CALL',
    priority: 'HIGH',
    status: 'NOT_STARTED',
    dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
    reminderDate: new Date(Date.now() + 12 * 60 * 60 * 1000),
    completedDate: null,
    accountId: 'account-123',
    contactId: 'contact-123',
    opportunityId: 'opp-123',
    leadId: null,
    assignedToUserId: userId,
    createdByUserId: 'user-456',
    tags: ['urgent', 'sales'],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TaskService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<TaskService>(TaskService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new task', async () => {
      const createTaskDto = {
        subject: 'Follow up call',
        taskType: 'CALL',
        priority: 'HIGH',
        accountId: 'account-123',
        assignedToUserId: userId,
        createdByUserId: 'user-456',
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue({ id: 'account-123' });
      mockPrismaService.crmTask.create.mockResolvedValue(mockTask);

      const result = await service.create(tenantId, createTaskDto);

      expect(result).toEqual(mockTask);
      expect(mockPrismaService.crmTask.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if account not found', async () => {
      const createTaskDto = {
        subject: 'Task',
        accountId: 'invalid-id',
        createdByUserId: userId,
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(null);

      await expect(service.create(tenantId, createTaskDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findOne', () => {
    it('should return a task by ID', async () => {
      mockPrismaService.crmTask.findFirst.mockResolvedValue(mockTask);

      const result = await service.findOne(tenantId, taskId);

      expect(result).toEqual(mockTask);
    });

    it('should throw NotFoundException if task not found', async () => {
      mockPrismaService.crmTask.findFirst.mockResolvedValue(null);

      await expect(service.findOne(tenantId, taskId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all tasks with pagination', async () => {
      mockPrismaService.crmTask.findMany.mockResolvedValue([mockTask]);
      mockPrismaService.crmTask.count.mockResolvedValue(1);

      const result = await service.findAll(tenantId, { skip: 0, take: 20 });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should filter by status', async () => {
      mockPrismaService.crmTask.findMany.mockResolvedValue([mockTask]);
      mockPrismaService.crmTask.count.mockResolvedValue(1);

      await service.findAll(tenantId, { status: 'NOT_STARTED' });

      expect(mockPrismaService.crmTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'NOT_STARTED',
          }),
        }),
      );
    });

    it('should filter by priority', async () => {
      mockPrismaService.crmTask.findMany.mockResolvedValue([mockTask]);
      mockPrismaService.crmTask.count.mockResolvedValue(1);

      await service.findAll(tenantId, { priority: 'HIGH' });

      expect(mockPrismaService.crmTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            priority: 'HIGH',
          }),
        }),
      );
    });
  });

  describe('update', () => {
    it('should update a task', async () => {
      const updateTaskDto = { subject: 'Updated subject', priority: 'URGENT' };

      mockPrismaService.crmTask.findFirst.mockResolvedValue(mockTask);
      mockPrismaService.crmTask.update.mockResolvedValue({
        ...mockTask,
        subject: 'Updated subject',
        priority: 'URGENT',
      });

      const result = await service.update(tenantId, taskId, updateTaskDto);

      expect(result.subject).toBe('Updated subject');
      expect(result.priority).toBe('URGENT');
    });
  });

  describe('start', () => {
    it('should start a task', async () => {
      mockPrismaService.crmTask.findFirst.mockResolvedValue(mockTask);
      mockPrismaService.crmTask.update.mockResolvedValue({
        ...mockTask,
        status: 'IN_PROGRESS',
      });

      const result = await service.start(tenantId, taskId);

      expect(result.status).toBe('IN_PROGRESS');
    });
  });

  describe('complete', () => {
    it('should complete a task', async () => {
      mockPrismaService.crmTask.findFirst.mockResolvedValue(mockTask);
      mockPrismaService.crmTask.update.mockResolvedValue({
        ...mockTask,
        status: 'COMPLETED',
        completedDate: new Date(),
      });

      const result = await service.complete(tenantId, taskId);

      expect(result.status).toBe('COMPLETED');
      expect(result.completedDate).toBeDefined();
    });
  });

  describe('defer', () => {
    it('should defer a task to a new due date', async () => {
      const newDueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      mockPrismaService.crmTask.findFirst.mockResolvedValue(mockTask);
      mockPrismaService.crmTask.update.mockResolvedValue({
        ...mockTask,
        status: 'DEFERRED',
        dueDate: newDueDate,
      });

      const result = await service.defer(tenantId, taskId, newDueDate);

      expect(result.status).toBe('DEFERRED');
      expect(result.dueDate).toEqual(newDueDate);
    });
  });

  describe('getTasksByAssignee', () => {
    it('should return tasks assigned to a user', async () => {
      mockPrismaService.crmTask.findMany.mockResolvedValue([mockTask]);
      mockPrismaService.crmTask.count.mockResolvedValue(1);

      const result = await service.getTasksByAssignee(tenantId, userId, {
        skip: 0,
        take: 20,
      });

      expect(result.data).toHaveLength(1);
      expect(mockPrismaService.crmTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            assignedToUserId: userId,
          }),
        }),
      );
    });
  });

  describe('getOverdueTasks', () => {
    it('should return overdue tasks', async () => {
      const overdueTask = {
        ...mockTask,
        dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
        status: 'NOT_STARTED',
      };

      mockPrismaService.crmTask.findMany.mockResolvedValue([overdueTask]);

      const result = await service.getOverdueTasks(tenantId);

      expect(result).toHaveLength(1);
      expect(mockPrismaService.crmTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            dueDate: expect.any(Object),
            status: expect.any(Object),
          }),
        }),
      );
    });
  });

  describe('getUpcomingTasks', () => {
    it('should return upcoming tasks within specified days', async () => {
      mockPrismaService.crmTask.findMany.mockResolvedValue([mockTask]);

      const result = await service.getUpcomingTasks(tenantId, 7);

      expect(result).toHaveLength(1);
      expect(mockPrismaService.crmTask.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            dueDate: expect.any(Object),
          }),
        }),
      );
    });
  });

  describe('getUserTaskStats', () => {
    it('should return task statistics for a user', async () => {
      mockPrismaService.crmTask.findMany.mockResolvedValue([mockTask, mockTask]);

      const stats = await service.getUserTaskStats(tenantId, userId);

      expect(stats).toHaveProperty('userId');
      expect(stats).toHaveProperty('totalTasks');
      expect(stats).toHaveProperty('completedTasks');
      expect(stats).toHaveProperty('inProgressTasks');
      expect(stats).toHaveProperty('byStatus');
      expect(stats).toHaveProperty('byPriority');
    });
  });
});
