import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ActivityService } from './activity.service';
import { PrismaService } from '../../../common/prisma/prisma.service';

describe('ActivityService', () => {
  let service: ActivityService;
  let prisma: PrismaService;

  const mockPrismaService = {
    crmActivity: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    crmAccount: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    crmContact: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    crmOpportunity: {
      findFirst: jest.fn(),
    },
    crmLead: {
      findFirst: jest.fn(),
    },
  };

  const tenantId = 'tenant-123';
  const activityId = 'activity-123';
  const accountId = 'account-123';

  const mockActivity = {
    id: activityId,
    tenantId,
    activityType: 'MEETING',
    subject: 'Client meeting',
    description: 'Quarterly business review',
    activityDate: new Date(),
    durationMinutes: 60,
    location: 'Conference Room A',
    accountId,
    contactId: 'contact-123',
    opportunityId: 'opp-123',
    leadId: null,
    status: 'COMPLETED',
    outcome: 'Positive',
    assignedToUserId: 'user-123',
    createdByUserId: 'user-456',
    isPrivate: false,
    tags: ['quarterly', 'important'],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ActivityService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ActivityService>(ActivityService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new activity', async () => {
      const createActivityDto = {
        activityType: 'MEETING',
        subject: 'Client meeting',
        activityDate: new Date(),
        accountId,
        createdByUserId: 'user-456',
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue({ id: accountId });
      mockPrismaService.crmActivity.create.mockResolvedValue(mockActivity);
      mockPrismaService.crmAccount.update.mockResolvedValue({ id: accountId });

      const result = await service.create(tenantId, createActivityDto);

      expect(result).toEqual(mockActivity);
      expect(mockPrismaService.crmActivity.create).toHaveBeenCalled();
    });

    it('should update last contact date on account', async () => {
      const createActivityDto = {
        activityType: 'CALL',
        subject: 'Sales call',
        activityDate: new Date(),
        accountId,
        createdByUserId: 'user-456',
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue({ id: accountId });
      mockPrismaService.crmActivity.create.mockResolvedValue(mockActivity);
      mockPrismaService.crmAccount.update.mockResolvedValue({ id: accountId });

      await service.create(tenantId, createActivityDto);

      expect(mockPrismaService.crmAccount.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            lastContactDate: expect.any(Date),
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return an activity by ID', async () => {
      mockPrismaService.crmActivity.findFirst.mockResolvedValue(mockActivity);

      const result = await service.findOne(tenantId, activityId);

      expect(result).toEqual(mockActivity);
    });

    it('should throw NotFoundException if activity not found', async () => {
      mockPrismaService.crmActivity.findFirst.mockResolvedValue(null);

      await expect(service.findOne(tenantId, activityId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all activities with pagination', async () => {
      mockPrismaService.crmActivity.findMany.mockResolvedValue([mockActivity]);
      mockPrismaService.crmActivity.count.mockResolvedValue(1);

      const result = await service.findAll(tenantId, { skip: 0, take: 20 });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should filter by activity type', async () => {
      mockPrismaService.crmActivity.findMany.mockResolvedValue([mockActivity]);
      mockPrismaService.crmActivity.count.mockResolvedValue(1);

      await service.findAll(tenantId, { activityType: 'MEETING' });

      expect(mockPrismaService.crmActivity.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            activityType: 'MEETING',
          }),
        }),
      );
    });
  });

  describe('update', () => {
    it('should update an activity', async () => {
      const updateActivityDto = { subject: 'Updated subject', outcome: 'Very positive' };

      mockPrismaService.crmActivity.findFirst.mockResolvedValue(mockActivity);
      mockPrismaService.crmActivity.update.mockResolvedValue({
        ...mockActivity,
        subject: 'Updated subject',
        outcome: 'Very positive',
      });

      const result = await service.update(tenantId, activityId, updateActivityDto);

      expect(result.subject).toBe('Updated subject');
      expect(result.outcome).toBe('Very positive');
    });
  });

  describe('complete', () => {
    it('should complete an activity', async () => {
      const completeActivityDto = { outcome: 'Successful' };

      mockPrismaService.crmActivity.findFirst.mockResolvedValue(mockActivity);
      mockPrismaService.crmActivity.update.mockResolvedValue({
        ...mockActivity,
        status: 'COMPLETED',
        outcome: 'Successful',
      });

      const result = await service.complete(tenantId, activityId, completeActivityDto);

      expect(result.status).toBe('COMPLETED');
      expect(result.outcome).toBe('Successful');
    });
  });

  describe('cancel', () => {
    it('should cancel an activity', async () => {
      mockPrismaService.crmActivity.findFirst.mockResolvedValue(mockActivity);
      mockPrismaService.crmActivity.update.mockResolvedValue({
        ...mockActivity,
        status: 'CANCELLED',
      });

      const result = await service.cancel(tenantId, activityId);

      expect(result.status).toBe('CANCELLED');
    });
  });

  describe('getAccountTimeline', () => {
    it('should return account activity timeline', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue({ id: accountId });
      mockPrismaService.crmActivity.findMany.mockResolvedValue([mockActivity]);

      const result = await service.getAccountTimeline(tenantId, accountId, 50);

      expect(result).toHaveLength(1);
      expect(mockPrismaService.crmActivity.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            accountId,
          }),
        }),
      );
    });

    it('should throw NotFoundException if account not found', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(null);

      await expect(service.getAccountTimeline(tenantId, accountId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getContactTimeline', () => {
    it('should return contact activity timeline', async () => {
      const contactId = 'contact-123';
      mockPrismaService.crmContact.findFirst.mockResolvedValue({ id: contactId });
      mockPrismaService.crmActivity.findMany.mockResolvedValue([mockActivity]);

      const result = await service.getContactTimeline(tenantId, contactId);

      expect(result).toHaveLength(1);
      expect(mockPrismaService.crmActivity.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            contactId,
          }),
        }),
      );
    });
  });

  describe('getActivitySummaryByUser', () => {
    it('should return activity summary for a user', async () => {
      const userId = 'user-456';
      mockPrismaService.crmActivity.findMany.mockResolvedValue([mockActivity]);

      const summary = await service.getActivitySummaryByUser(tenantId, userId);

      expect(summary).toHaveProperty('userId');
      expect(summary).toHaveProperty('totalActivities');
      expect(summary).toHaveProperty('byType');
      expect(summary).toHaveProperty('byStatus');
      expect(summary).toHaveProperty('averageDuration');
    });
  });

  describe('getActivityEffectiveness', () => {
    it('should return activity effectiveness metrics', async () => {
      mockPrismaService.crmActivity.findMany.mockResolvedValue([mockActivity]);

      const metrics = await service.getActivityEffectiveness(tenantId);

      expect(metrics).toHaveProperty('totalActivities');
      expect(metrics).toHaveProperty('completedCount');
      expect(metrics).toHaveProperty('cancelledCount');
      expect(metrics).toHaveProperty('completionRate');
      expect(metrics).toHaveProperty('byType');
    });
  });
});
