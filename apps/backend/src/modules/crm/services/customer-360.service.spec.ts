import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { Customer360Service } from './customer-360.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

describe('Customer360Service', () => {
  let service: Customer360Service;
  let prisma: PrismaService;

  const mockPrismaService = {
    crmAccount: {
      findFirst: jest.fn(),
    },
    crmContact: {
      findMany: jest.fn(),
    },
    crmOpportunity: {
      findMany: jest.fn(),
    },
    crmActivity: {
      findMany: jest.fn(),
    },
    crmInteraction: {
      findMany: jest.fn(),
    },
    crmDocument: {
      findMany: jest.fn(),
    },
    crmTask: {
      findMany: jest.fn(),
    },
    invoice: {
      findMany: jest.fn(),
    },
  };

  const tenantId = 'tenant-123';
  const accountId = 'account-123';

  const mockAccount = {
    id: accountId,
    tenantId,
    accountNumber: 'ACC-001',
    accountName: 'Acme Corp',
    status: 'CUSTOMER',
    accountType: 'EXISTING_CUSTOMER',
    relationshipScore: new Decimal('75'),
    healthScore: new Decimal('80'),
    churnProbability: new Decimal('10'),
    lifetimeValue: new Decimal('250000'),
    totalRevenue: new Decimal('50000'),
    customerSince: new Date('2023-01-01'),
    lastContactDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        Customer360Service,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<Customer360Service>(Customer360Service);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getCustomer360', () => {
    it('should return complete 360 view of customer', async () => {
      const mockContacts = [{ id: 'contact-1', firstName: 'John' }];
      const mockOpportunities = [{ id: 'opp-1', name: 'Deal' }];
      const mockActivities = [{ id: 'activity-1', subject: 'Call' }];
      const mockInteractions = [{ id: 'interaction-1', subject: 'Email' }];
      const mockDocuments = [{ id: 'doc-1', documentName: 'Proposal' }];
      const mockTasks = [{ id: 'task-1', subject: 'Follow up' }];
      const mockInvoices = [{ id: 'invoice-1', totalAmount: new Decimal('5000') }];

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrismaService.crmContact.findMany.mockResolvedValue(mockContacts);
      mockPrismaService.crmOpportunity.findMany.mockResolvedValue(mockOpportunities);
      mockPrismaService.crmActivity.findMany.mockResolvedValue(mockActivities);
      mockPrismaService.crmInteraction.findMany.mockResolvedValue(mockInteractions);
      mockPrismaService.crmDocument.findMany.mockResolvedValue(mockDocuments);
      mockPrismaService.crmTask.findMany.mockResolvedValue(mockTasks);
      mockPrismaService.invoice.findMany.mockResolvedValue(mockInvoices);

      const result = await service.getCustomer360(tenantId, accountId);

      expect(result).toHaveProperty('account');
      expect(result).toHaveProperty('contacts');
      expect(result).toHaveProperty('opportunities');
      expect(result).toHaveProperty('activities');
      expect(result).toHaveProperty('interactions');
      expect(result).toHaveProperty('documents');
      expect(result).toHaveProperty('tasks');
      expect(result).toHaveProperty('invoices');
      expect(result).toHaveProperty('insights');
      expect(result.contacts).toEqual(mockContacts);
      expect(result.opportunities).toEqual(mockOpportunities);
    });

    it('should throw NotFoundException if account not found', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(null);

      await expect(service.getCustomer360(tenantId, accountId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should fetch all data in parallel', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrismaService.crmContact.findMany.mockResolvedValue([]);
      mockPrismaService.crmOpportunity.findMany.mockResolvedValue([]);
      mockPrismaService.crmActivity.findMany.mockResolvedValue([]);
      mockPrismaService.crmInteraction.findMany.mockResolvedValue([]);
      mockPrismaService.crmDocument.findMany.mockResolvedValue([]);
      mockPrismaService.crmTask.findMany.mockResolvedValue([]);
      mockPrismaService.invoice.findMany.mockResolvedValue([]);

      await service.getCustomer360(tenantId, accountId);

      // All queries should be called (fetched in parallel)
      expect(mockPrismaService.crmContact.findMany).toHaveBeenCalled();
      expect(mockPrismaService.crmOpportunity.findMany).toHaveBeenCalled();
      expect(mockPrismaService.crmActivity.findMany).toHaveBeenCalled();
      expect(mockPrismaService.crmInteraction.findMany).toHaveBeenCalled();
      expect(mockPrismaService.crmDocument.findMany).toHaveBeenCalled();
      expect(mockPrismaService.crmTask.findMany).toHaveBeenCalled();
      expect(mockPrismaService.invoice.findMany).toHaveBeenCalled();
    });
  });

  describe('getAccountSummary', () => {
    it('should return account summary', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);

      const summary = await service.getAccountSummary(tenantId, accountId);

      expect(summary).toHaveProperty('id');
      expect(summary).toHaveProperty('accountName');
      expect(summary).toHaveProperty('accountNumber');
      expect(summary).toHaveProperty('status');
      expect(summary).toHaveProperty('industry');
      expect(summary).toHaveProperty('totalRevenue');
      expect(summary.accountName).toBe(mockAccount.accountName);
    });

    it('should throw NotFoundException if account not found', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(null);

      await expect(service.getAccountSummary(tenantId, accountId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getHealthScore', () => {
    it('should return health score details', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);

      const healthScore = await service.getHealthScore(tenantId, accountId);

      expect(healthScore).toHaveProperty('overallHealthScore');
      expect(healthScore).toHaveProperty('healthStatus');
      expect(healthScore).toHaveProperty('relationshipScore');
      expect(healthScore).toHaveProperty('churnProbability');
      expect(healthScore).toHaveProperty('factors');
      expect(healthScore).toHaveProperty('recommendations');
      expect(typeof healthScore.overallHealthScore).toBe('number');
    });

    it('should set correct health status based on score', async () => {
      const accountWithHighScore = {
        ...mockAccount,
        healthScore: new Decimal('85'),
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(accountWithHighScore);

      const healthScore = await service.getHealthScore(tenantId, accountId);

      expect(healthScore.healthStatus).toBe('Excellent');
    });

    it('should set correct health status for low score', async () => {
      const accountWithLowScore = {
        ...mockAccount,
        healthScore: new Decimal('30'),
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(accountWithLowScore);

      const healthScore = await service.getHealthScore(tenantId, accountId);

      expect(healthScore.healthStatus).toBe('At Risk');
    });

    it('should provide recommendations', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);

      const healthScore = await service.getHealthScore(tenantId, accountId);

      expect(healthScore.recommendations).toBeInstanceOf(Array);
      expect(healthScore.recommendations.length).toBeGreaterThan(0);
      expect(typeof healthScore.recommendations[0]).toBe('string');
    });
  });

  describe('getEngagementMetrics', () => {
    it('should return engagement metrics', async () => {
      const mockActivities = [
        { id: 'act-1', activityType: 'CALL', activityDate: new Date() },
        { id: 'act-2', activityType: 'MEETING', activityDate: new Date() },
      ];
      const mockInteractions = [
        { id: 'int-1', interactionType: 'EMAIL', interactionDate: new Date() },
      ];

      mockPrismaService.crmActivity.findMany.mockResolvedValue(mockActivities);
      mockPrismaService.crmInteraction.findMany.mockResolvedValue(mockInteractions);

      const metrics = await service.getEngagementMetrics(tenantId, accountId);

      expect(metrics).toHaveProperty('totalActivities');
      expect(metrics).toHaveProperty('totalInteractions');
      expect(metrics).toHaveProperty('thisMonthActivities');
      expect(metrics).toHaveProperty('thisMonthInteractions');
      expect(metrics).toHaveProperty('activityTypeBreakdown');
      expect(metrics).toHaveProperty('engagementTrend');
      expect(metrics.totalActivities).toBe(2);
      expect(metrics.totalInteractions).toBe(1);
    });
  });

  describe('getRevenueHistory', () => {
    it('should return revenue history', async () => {
      const mockInvoices = [
        { totalAmount: new Decimal('5000'), invoiceDate: new Date('2024-01-01'), status: 'PAID' },
        { totalAmount: new Decimal('3000'), invoiceDate: new Date('2024-02-01'), status: 'PAID' },
      ];

      mockPrismaService.invoice.findMany.mockResolvedValue(mockInvoices);

      const revenue = await service.getRevenueHistory(tenantId, accountId);

      expect(revenue).toHaveProperty('totalRevenue');
      expect(revenue).toHaveProperty('paidRevenue');
      expect(revenue).toHaveProperty('unpaidRevenue');
      expect(revenue).toHaveProperty('invoiceCount');
      expect(revenue).toHaveProperty('averageInvoiceValue');
      expect(revenue).toHaveProperty('monthlyRevenue');
      expect(revenue).toHaveProperty('paymentHealth');
      expect(revenue.invoiceCount).toBe(2);
    });

    it('should handle no invoices gracefully', async () => {
      mockPrismaService.invoice.findMany.mockResolvedValue([]);

      const revenue = await service.getRevenueHistory(tenantId, accountId);

      expect(revenue.totalRevenue).toBe(0);
      expect(revenue.invoiceCount).toBe(0);
    });
  });

  describe('getOpportunityMetrics', () => {
    it('should return opportunity metrics', async () => {
      const mockOpportunities = [
        { id: 'opp-1', status: 'OPEN', amount: new Decimal('50000'), expectedRevenue: new Decimal('50000') },
        { id: 'opp-2', status: 'WON', amount: new Decimal('100000') },
        { id: 'opp-3', status: 'LOST', amount: new Decimal('30000') },
      ];

      mockPrismaService.crmOpportunity.findMany.mockResolvedValue(mockOpportunities);

      const metrics = await service.getOpportunityMetrics(tenantId, accountId);

      expect(metrics).toHaveProperty('totalOpportunities');
      expect(metrics).toHaveProperty('openOpportunities');
      expect(metrics).toHaveProperty('wonOpportunities');
      expect(metrics).toHaveProperty('lostOpportunities');
      expect(metrics).toHaveProperty('openPipelineValue');
      expect(metrics).toHaveProperty('wonValue');
      expect(metrics).toHaveProperty('winRate');
      expect(metrics.totalOpportunities).toBe(3);
      expect(metrics.openOpportunities).toBe(1);
      expect(metrics.wonOpportunities).toBe(1);
      expect(metrics.lostOpportunities).toBe(1);
    });
  });
});
