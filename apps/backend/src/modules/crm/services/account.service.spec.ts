import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { AccountService } from './account.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

describe('AccountService', () => {
  let service: AccountService;
  let prisma: PrismaService;

  const mockPrismaService = {
    crmAccount: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    crmActivity: {
      findMany: jest.fn(),
    },
    crmInteraction: {
      findMany: jest.fn(),
    },
    crmOpportunity: {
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
    accountType: 'CUSTOMER',
    status: 'ACTIVE',
    industry: 'Technology',
    website: 'www.acme.com',
    phone: '555-1234',
    numberOfEmployees: 100,
    annualRevenue: new Decimal('10000000'),
    totalRevenue: new Decimal('50000'),
    relationshipScore: new Decimal('75'),
    healthScore: new Decimal('80'),
    churnProbability: new Decimal('10'),
    lifetimeValue: new Decimal('250000'),
    accountOwnerUserId: 'user-123',
    customerSince: new Date('2023-01-01'),
    lastContactDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'system',
    updatedBy: 'system',
    parentAccountId: null,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<AccountService>(AccountService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new account', async () => {
      const createAccountDto = {
        accountNumber: 'ACC-001',
        accountName: 'Acme Corp',
        accountType: 'CUSTOMER',
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(null);
      mockPrismaService.crmAccount.create.mockResolvedValue(mockAccount);

      const result = await service.create(tenantId, createAccountDto);

      expect(result).toEqual(mockAccount);
      expect(mockPrismaService.crmAccount.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId,
          accountNumber: 'ACC-001',
          accountName: 'Acme Corp',
        }),
      });
    });

    it('should throw BadRequestException if account number already exists', async () => {
      const createAccountDto = {
        accountNumber: 'ACC-001',
        accountName: 'Acme Corp',
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);

      await expect(service.create(tenantId, createAccountDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findOne', () => {
    it('should return an account by ID', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);

      const result = await service.findOne(tenantId, accountId);

      expect(result).toEqual(mockAccount);
      expect(mockPrismaService.crmAccount.findFirst).toHaveBeenCalledWith({
        where: { id: accountId, tenantId },
      });
    });

    it('should throw NotFoundException if account not found', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(null);

      await expect(service.findOne(tenantId, accountId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all accounts with pagination', async () => {
      const mockAccounts = [mockAccount];
      mockPrismaService.crmAccount.findMany.mockResolvedValue(mockAccounts);

      const result = await service.findAll(tenantId, { skip: 0, take: 20 });

      expect(result.data).toEqual(mockAccounts);
      expect(result.total).toBeDefined();
      expect(mockPrismaService.crmAccount.findMany).toHaveBeenCalled();
    });

    it('should filter accounts by status', async () => {
      const mockAccounts = [mockAccount];
      mockPrismaService.crmAccount.findMany.mockResolvedValue(mockAccounts);

      await service.findAll(tenantId, { status: 'CUSTOMER' });

      expect(mockPrismaService.crmAccount.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'CUSTOMER',
          }),
        }),
      );
    });
  });

  describe('update', () => {
    it('should update an account', async () => {
      const updateAccountDto = { accountName: 'Updated Name' };
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrismaService.crmAccount.update.mockResolvedValue({
        ...mockAccount,
        accountName: 'Updated Name',
      });

      const result = await service.update(tenantId, accountId, updateAccountDto);

      expect(result.accountName).toBe('Updated Name');
      expect(mockPrismaService.crmAccount.update).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should delete an account', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrismaService.crmAccount.delete.mockResolvedValue(mockAccount);

      await service.delete(tenantId, accountId);

      expect(mockPrismaService.crmAccount.delete).toHaveBeenCalledWith({
        where: { id: accountId },
      });
    });
  });

  describe('calculateRelationshipScore', () => {
    it('should calculate relationship score based on activities', async () => {
      const mockActivities = [
        {
          id: 'act-1',
          activityType: 'CALL',
          activityDate: new Date(),
          accountId,
        },
        {
          id: 'act-2',
          activityType: 'MEETING',
          activityDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          accountId,
        },
      ];

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrismaService.crmActivity.findMany.mockResolvedValue(mockActivities);
      mockPrismaService.crmAccount.update.mockResolvedValue(mockAccount);

      const score = await service.calculateRelationshipScore(tenantId, accountId);

      expect(typeof score).toBe('number');
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });
  });

  describe('calculateLifetimeValue', () => {
    it('should calculate CLV using hybrid approach', async () => {
      const mockInvoices = [
        { totalAmount: new Decimal('1000'), invoiceDate: new Date('2023-01-01') },
        { totalAmount: new Decimal('2000'), invoiceDate: new Date('2023-06-01') },
        { totalAmount: new Decimal('1500'), invoiceDate: new Date('2024-01-01') },
      ];

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrismaService.invoice.findMany.mockResolvedValue(mockInvoices);
      mockPrismaService.crmAccount.update.mockResolvedValue(mockAccount);

      const clv = await service.calculateLifetimeValue(tenantId, accountId);

      expect(typeof clv).toBe('number');
      expect(clv).toBeGreaterThan(0);
    });
  });

  describe('calculateChurnProbability', () => {
    it('should calculate churn probability using 5-factor model', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrismaService.crmActivity.findMany.mockResolvedValue([]);
      mockPrismaService.crmInteraction.findMany.mockResolvedValue([]);
      mockPrismaService.crmOpportunity.findMany.mockResolvedValue([]);
      mockPrismaService.invoice.findMany.mockResolvedValue([]);
      mockPrismaService.crmAccount.update.mockResolvedValue(mockAccount);

      const churnProb = await service.calculateChurnProbability(tenantId, accountId);

      expect(typeof churnProb).toBe('number');
      expect(churnProb).toBeGreaterThanOrEqual(0);
      expect(churnProb).toBeLessThanOrEqual(100);
    });
  });

  describe('calculateHealthScore', () => {
    it('should calculate health score using 3-factor weighted model', async () => {
      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrismaService.crmAccount.update.mockResolvedValue(mockAccount);

      const healthScore = await service.calculateHealthScore(tenantId, accountId);

      expect(typeof healthScore).toBe('number');
      expect(healthScore).toBeGreaterThanOrEqual(0);
      expect(healthScore).toBeLessThanOrEqual(100);
    });

    it('should set health tier based on score', async () => {
      const accountWithHighScore = {
        ...mockAccount,
        relationshipScore: new Decimal('90'),
        churnProbability: new Decimal('5'),
        lifetimeValue: new Decimal('500000'),
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(accountWithHighScore);
      mockPrismaService.crmAccount.update.mockResolvedValue(accountWithHighScore);

      await service.calculateHealthScore(tenantId, accountId);

      expect(mockPrismaService.crmAccount.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            healthScoreTier: expect.any(String),
          }),
        }),
      );
    });
  });

  describe('getHierarchy', () => {
    it('should return account hierarchy', async () => {
      const parentAccount = { ...mockAccount, id: 'parent-123' };
      const childAccounts = [
        { ...mockAccount, id: 'child-1', parentAccountId: accountId },
        { ...mockAccount, id: 'child-2', parentAccountId: accountId },
      ];

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrismaService.crmAccount.findMany.mockResolvedValue(childAccounts);

      const result = await service.getHierarchy(tenantId, accountId);

      expect(result).toBeDefined();
      expect(result.children).toEqual(expect.any(Array));
    });
  });
});
