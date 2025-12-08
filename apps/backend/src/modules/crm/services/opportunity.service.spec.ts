import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { OpportunityService } from './opportunity.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

describe('OpportunityService', () => {
  let service: OpportunityService;
  let prisma: PrismaService;

  const mockPrismaService = {
    crmOpportunity: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    crmAccount: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    crmPipelineStage: {
      findFirst: jest.fn(),
    },
    crmOpportunityStageHistory: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    crmOpportunityProduct: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  const tenantId = 'tenant-123';
  const opportunityId = 'opp-123';
  const accountId = 'account-123';

  const mockOpportunity = {
    id: opportunityId,
    tenantId,
    accountId,
    name: 'Enterprise Deal',
    description: 'Large opportunity',
    amount: new Decimal('100000'),
    probability: 75,
    expectedRevenue: new Decimal('75000'),
    pipelineId: 'pipeline-123',
    stageId: 'stage-123',
    status: 'OPEN',
    forecastCategory: 'COMMIT',
    closeDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    openedDate: new Date(),
    closedDate: null,
    wonDate: null,
    wonReasonId: null,
    lostDate: null,
    lostReasonId: null,
    ownerUserId: 'user-123',
    nextStepDate: new Date(),
    nextStep: 'Send proposal',
    competitors: [],
    decisionMakerId: 'contact-123',
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'system',
    updatedBy: 'system',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OpportunityService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<OpportunityService>(OpportunityService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new opportunity', async () => {
      const createOppDto = {
        accountId,
        name: 'Enterprise Deal',
        amount: '100000',
        pipelineId: 'pipeline-123',
        stageId: 'stage-123',
        ownerUserId: 'user-123',
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue({
        id: accountId,
      });
      mockPrismaService.crmOpportunity.create.mockResolvedValue(mockOpportunity);

      const result = await service.create(tenantId, createOppDto);

      expect(result).toEqual(mockOpportunity);
      expect(mockPrismaService.crmOpportunity.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if account not found', async () => {
      const createOppDto = {
        accountId: 'invalid-id',
        name: 'Deal',
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(null);

      await expect(service.create(tenantId, createOppDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findOne', () => {
    it('should return an opportunity by ID', async () => {
      mockPrismaService.crmOpportunity.findFirst.mockResolvedValue(mockOpportunity);

      const result = await service.findOne(tenantId, opportunityId);

      expect(result).toEqual(mockOpportunity);
      expect(mockPrismaService.crmOpportunity.findFirst).toHaveBeenCalledWith({
        where: { id: opportunityId, tenantId },
      });
    });

    it('should throw NotFoundException if opportunity not found', async () => {
      mockPrismaService.crmOpportunity.findFirst.mockResolvedValue(null);

      await expect(service.findOne(tenantId, opportunityId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('moveToStage', () => {
    it('should move opportunity to new stage', async () => {
      const newStageId = 'stage-456';

      mockPrismaService.crmOpportunity.findFirst.mockResolvedValue(mockOpportunity);
      mockPrismaService.crmPipelineStage.findFirst.mockResolvedValue({
        id: newStageId,
        sequence: 3,
      });
      mockPrismaService.crmOpportunity.update.mockResolvedValue({
        ...mockOpportunity,
        stageId: newStageId,
      });
      mockPrismaService.crmOpportunityStageHistory.create.mockResolvedValue({
        id: 'history-123',
      });

      const result = await service.moveToStage(tenantId, opportunityId, newStageId);

      expect(result.stageId).toBe(newStageId);
      expect(mockPrismaService.crmOpportunityStageHistory.create).toHaveBeenCalled();
    });
  });

  describe('markAsWon', () => {
    it('should mark opportunity as won', async () => {
      const winDto = { wonReasonId: 'reason-123', closingComments: 'Great client' };

      mockPrismaService.crmOpportunity.findFirst.mockResolvedValue(mockOpportunity);
      mockPrismaService.crmAccount.findFirst.mockResolvedValue({ id: accountId });
      mockPrismaService.crmOpportunity.update.mockResolvedValue({
        ...mockOpportunity,
        status: 'WON',
        wonDate: new Date(),
      });

      const result = await service.markAsWon(tenantId, opportunityId, winDto);

      expect(result.status).toBe('WON');
      expect(mockPrismaService.crmOpportunity.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: 'WON',
          }),
        }),
      );
    });
  });

  describe('markAsLost', () => {
    it('should mark opportunity as lost', async () => {
      const loseDto = { lostReasonId: 'reason-456', closingComments: 'Budget issues' };

      mockPrismaService.crmOpportunity.findFirst.mockResolvedValue(mockOpportunity);
      mockPrismaService.crmOpportunity.update.mockResolvedValue({
        ...mockOpportunity,
        status: 'LOST',
        lostDate: new Date(),
      });

      const result = await service.markAsLost(tenantId, opportunityId, loseDto);

      expect(result.status).toBe('LOST');
      expect(mockPrismaService.crmOpportunity.update).toHaveBeenCalled();
    });
  });

  describe('addProduct', () => {
    it('should add product to opportunity', async () => {
      const productDto = {
        productName: 'Premium License',
        quantity: 2,
        unitPrice: '5000',
      };

      mockPrismaService.crmOpportunity.findFirst.mockResolvedValue(mockOpportunity);
      mockPrismaService.crmOpportunityProduct.create.mockResolvedValue({
        id: 'product-123',
        ...productDto,
      });

      await service.addProduct(tenantId, opportunityId, productDto);

      expect(mockPrismaService.crmOpportunityProduct.create).toHaveBeenCalled();
    });
  });

  describe('getProducts', () => {
    it('should return products for opportunity', async () => {
      const mockProducts = [
        { id: 'prod-1', productName: 'License' },
        { id: 'prod-2', productName: 'Support' },
      ];

      mockPrismaService.crmOpportunity.findFirst.mockResolvedValue(mockOpportunity);
      mockPrismaService.crmOpportunityProduct.findMany.mockResolvedValue(mockProducts);

      const result = await service.getProducts(tenantId, opportunityId);

      expect(result).toEqual(mockProducts);
      expect(mockPrismaService.crmOpportunityProduct.findMany).toHaveBeenCalledWith({
        where: { opportunityId },
      });
    });
  });

  describe('getPipelineMetrics', () => {
    it('should return pipeline metrics', async () => {
      const mockOpps = [
        { ...mockOpportunity, stageId: 'stage-1', amount: new Decimal('50000') },
        { ...mockOpportunity, stageId: 'stage-2', amount: new Decimal('75000') },
      ];

      mockPrismaService.crmOpportunity.findMany.mockResolvedValue(mockOpps);

      const result = await service.getPipelineMetrics(tenantId, 'pipeline-123');

      expect(result).toHaveProperty('totalOpportunities');
      expect(result).toHaveProperty('totalValue');
      expect(result).toHaveProperty('byStage');
    });
  });

  describe('getForecast', () => {
    it('should return sales forecast', async () => {
      const mockOpps = [
        {
          ...mockOpportunity,
          forecastCategory: 'COMMIT',
          expectedRevenue: new Decimal('75000'),
        },
        {
          ...mockOpportunity,
          forecastCategory: 'BEST_CASE',
          expectedRevenue: new Decimal('50000'),
        },
      ];

      mockPrismaService.crmOpportunity.findMany.mockResolvedValue(mockOpps);

      const result = await service.getForecast(tenantId, 'pipeline-123');

      expect(result).toHaveProperty('commit');
      expect(result).toHaveProperty('bestCase');
      expect(result).toHaveProperty('pipeline');
    });
  });

  describe('findAll', () => {
    it('should return opportunities with pagination', async () => {
      mockPrismaService.crmOpportunity.findMany.mockResolvedValue([mockOpportunity]);

      const result = await service.findAll(tenantId, { skip: 0, take: 20 });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBeDefined();
    });

    it('should filter by status', async () => {
      mockPrismaService.crmOpportunity.findMany.mockResolvedValue([mockOpportunity]);

      await service.findAll(tenantId, { status: 'WON' });

      expect(mockPrismaService.crmOpportunity.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'WON',
          }),
        }),
      );
    });
  });
});
