import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { SegmentService } from './segment.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

describe('SegmentService', () => {
  let service: SegmentService;
  let prisma: PrismaService;

  const mockPrismaService = {
    crmSegment: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    crmAccountSegment: {
      findUnique: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    crmAccount: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    invoice: {
      findMany: jest.fn(),
    },
  };

  const tenantId = 'tenant-123';
  const segmentId = 'segment-123';
  const accountId = 'account-123';

  const mockSegment = {
    id: segmentId,
    tenantId,
    segmentName: 'High Value Customers',
    description: 'Customers with CLV > $100k',
    segmentType: 'VALUE_BASED',
    criteria: { field: 'lifetimeValue', operator: 'greaterThan', value: 100000 },
    isDynamic: true,
    isActive: true,
    memberCount: 15,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SegmentService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<SegmentService>(SegmentService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new segment', async () => {
      const createSegmentDto = {
        segmentName: 'High Value Customers',
        segmentType: 'VALUE_BASED',
      };

      mockPrismaService.crmSegment.findFirst.mockResolvedValue(null);
      mockPrismaService.crmSegment.create.mockResolvedValue(mockSegment);

      const result = await service.create(tenantId, createSegmentDto);

      expect(result).toEqual(mockSegment);
      expect(mockPrismaService.crmSegment.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException if segment name already exists', async () => {
      const createSegmentDto = {
        segmentName: 'High Value Customers',
        segmentType: 'VALUE_BASED',
      };

      mockPrismaService.crmSegment.findFirst.mockResolvedValue(mockSegment);

      await expect(service.create(tenantId, createSegmentDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findOne', () => {
    it('should return a segment by ID', async () => {
      mockPrismaService.crmSegment.findFirst.mockResolvedValue(mockSegment);

      const result = await service.findOne(tenantId, segmentId);

      expect(result).toEqual(mockSegment);
    });

    it('should throw NotFoundException if segment not found', async () => {
      mockPrismaService.crmSegment.findFirst.mockResolvedValue(null);

      await expect(service.findOne(tenantId, segmentId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all segments', async () => {
      mockPrismaService.crmSegment.findMany.mockResolvedValue([mockSegment]);

      const result = await service.findAll(tenantId);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(mockSegment);
    });

    it('should filter by segment type', async () => {
      mockPrismaService.crmSegment.findMany.mockResolvedValue([mockSegment]);

      await service.findAll(tenantId, { segmentType: 'VALUE_BASED' });

      expect(mockPrismaService.crmSegment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            segmentType: 'VALUE_BASED',
          }),
        }),
      );
    });
  });

  describe('update', () => {
    it('should update a segment', async () => {
      const updateSegmentDto = { segmentName: 'Updated name' };

      mockPrismaService.crmSegment.findFirst.mockResolvedValue(mockSegment);
      mockPrismaService.crmSegment.update.mockResolvedValue({
        ...mockSegment,
        segmentName: 'Updated name',
      });

      const result = await service.update(tenantId, segmentId, updateSegmentDto);

      expect(result.segmentName).toBe('Updated name');
    });
  });

  describe('delete', () => {
    it('should delete a segment', async () => {
      mockPrismaService.crmSegment.findFirst.mockResolvedValue(mockSegment);
      mockPrismaService.crmAccountSegment.deleteMany.mockResolvedValue({});
      mockPrismaService.crmSegment.delete.mockResolvedValue(mockSegment);

      await service.delete(tenantId, segmentId);

      expect(mockPrismaService.crmAccountSegment.deleteMany).toHaveBeenCalledWith({
        where: { segmentId },
      });
      expect(mockPrismaService.crmSegment.delete).toHaveBeenCalled();
    });
  });

  describe('addAccountToSegment', () => {
    it('should add account to segment', async () => {
      mockPrismaService.crmSegment.findFirst.mockResolvedValue(mockSegment);
      mockPrismaService.crmAccount.findFirst.mockResolvedValue({ id: accountId });
      mockPrismaService.crmAccountSegment.findUnique.mockResolvedValue(null);
      mockPrismaService.crmAccountSegment.create.mockResolvedValue({
        id: 'membership-123',
      });
      mockPrismaService.crmAccountSegment.count.mockResolvedValue(16);
      mockPrismaService.crmSegment.update.mockResolvedValue({
        ...mockSegment,
        memberCount: 16,
      });

      await service.addAccountToSegment(tenantId, segmentId, accountId);

      expect(mockPrismaService.crmAccountSegment.create).toHaveBeenCalled();
      expect(mockPrismaService.crmSegment.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            memberCount: 16,
          }),
        }),
      );
    });

    it('should throw NotFoundException if account not found', async () => {
      mockPrismaService.crmSegment.findFirst.mockResolvedValue(mockSegment);
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(null);

      await expect(
        service.addAccountToSegment(tenantId, segmentId, 'invalid-id'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getSegmentMembers', () => {
    it('should return segment members with pagination', async () => {
      const mockMembers = [
        { id: 'membership-1', account: { id: accountId, accountName: 'Acme' } },
      ];

      mockPrismaService.crmSegment.findFirst.mockResolvedValue(mockSegment);
      mockPrismaService.crmAccountSegment.findMany.mockResolvedValue(mockMembers);
      mockPrismaService.crmAccountSegment.count.mockResolvedValue(1);

      const result = await service.getSegmentMembers(tenantId, segmentId, 0, 20);

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('evaluateCriteria', () => {
    it('should evaluate single condition', async () => {
      const account = { lifetimeValue: 150000 };
      const criteria = { field: 'lifetimeValue', operator: 'greaterThan', value: 100000 };

      const result = await service.evaluateCriteria(account, criteria);

      expect(result).toBe(true);
    });

    it('should evaluate AND logic', async () => {
      const account = { lifetimeValue: 150000, status: 'CUSTOMER' };
      const criteria = {
        operator: 'AND',
        conditions: [
          { field: 'lifetimeValue', operator: 'greaterThan', value: 100000 },
          { field: 'status', operator: 'equals', value: 'CUSTOMER' },
        ],
      };

      const result = await service.evaluateCriteria(account, criteria);

      expect(result).toBe(true);
    });

    it('should evaluate OR logic', async () => {
      const account = { status: 'PROSPECT', industry: 'Technology' };
      const criteria = {
        operator: 'OR',
        conditions: [
          { field: 'status', operator: 'equals', value: 'CUSTOMER' },
          { field: 'industry', operator: 'equals', value: 'Technology' },
        ],
      };

      const result = await service.evaluateCriteria(account, criteria);

      expect(result).toBe(true);
    });
  });

  describe('performRFMSegmentation', () => {
    it('should perform RFM analysis', async () => {
      const mockAccount = {
        id: accountId,
        lifetimeValue: new Decimal('250000'),
      };
      const mockInvoices = [
        { invoiceDate: new Date(), totalAmount: new Decimal('5000') },
      ];

      mockPrismaService.crmAccount.findMany.mockResolvedValue([mockAccount]);
      mockPrismaService.invoice.findMany.mockResolvedValue(mockInvoices);

      const result = await service.performRFMSegmentation(tenantId);

      expect(result).toBeInstanceOf(Map);
      expect(result.size).toBeGreaterThan(0);
    });
  });

  describe('performBehavioralSegmentation', () => {
    it('should perform behavioral segmentation', async () => {
      const mockAccount = { id: accountId };

      mockPrismaService.crmAccount.findMany.mockResolvedValue([mockAccount]);
      mockPrismaService.crmActivity.count = jest.fn().mockResolvedValue(10);
      mockPrismaService.crmInteraction.count = jest.fn().mockResolvedValue(5);
      mockPrismaService.crmOpportunity.count = jest.fn().mockResolvedValue(2);

      const result = await service.performBehavioralSegmentation(tenantId);

      expect(result).toBeInstanceOf(Map);
      expect(result.size).toBeGreaterThan(0);
    });
  });

  describe('performValueBasedSegmentation', () => {
    it('should perform value-based segmentation', async () => {
      const mockAccount = {
        id: accountId,
        lifetimeValue: new Decimal('150000'),
      };

      mockPrismaService.crmAccount.findMany.mockResolvedValue([mockAccount]);

      const result = await service.performValueBasedSegmentation(tenantId);

      expect(result).toBeInstanceOf(Map);
      expect(result.size).toBeGreaterThan(0);
    });
  });

  describe('getSegmentStatistics', () => {
    it('should return segment statistics', async () => {
      const mockMembers = [
        {
          id: 'membership-1',
          account: {
            id: accountId,
            totalRevenue: new Decimal('100000'),
            healthScore: new Decimal('85'),
            accountType: 'CUSTOMER',
          },
        },
      ];

      mockPrismaService.crmSegment.findFirst.mockResolvedValue(mockSegment);
      mockPrismaService.crmAccountSegment.findMany.mockResolvedValue(mockMembers);

      const stats = await service.getSegmentStatistics(tenantId, segmentId);

      expect(stats).toHaveProperty('segmentId');
      expect(stats).toHaveProperty('memberCount');
      expect(stats).toHaveProperty('totalRevenue');
      expect(stats).toHaveProperty('averageRevenue');
      expect(stats).toHaveProperty('averageHealthScore');
      expect(stats).toHaveProperty('accountTypes');
    });
  });
});
