import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { ChartOfAccountsService } from './chart-of-accounts.service';
import { PrismaService } from '../../../common/prisma/prisma.service';

describe('ChartOfAccountsService', () => {
  let service: ChartOfAccountsService;
  let prismaService: PrismaService;

  const mockAccount = {
    id: 'account-1',
    tenantId: 'tenant-123',
    code: '1000',
    name: 'Cash',
    description: 'Cash in bank',
    type: 'ASSET',
    subType: 'Current Asset',
    parentAccountId: null,
    normalBalance: 'DEBIT',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    childAccounts: [],
  };

  const mockAssetAccount = {
    id: 'account-asset',
    tenantId: 'tenant-123',
    code: '1100',
    name: 'Accounts Receivable',
    description: 'Customer accounts',
    type: 'ASSET',
    subType: 'Current Asset',
    parentAccountId: null,
    normalBalance: 'DEBIT',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    childAccounts: [],
  };

  const mockLiabilityAccount = {
    id: 'account-liability',
    tenantId: 'tenant-123',
    code: '2000',
    name: 'Accounts Payable',
    description: 'Vendor accounts',
    type: 'LIABILITY',
    subType: 'Current Liability',
    parentAccountId: null,
    normalBalance: 'CREDIT',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    childAccounts: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChartOfAccountsService,
        {
          provide: PrismaService,
          useValue: {
            account: {
              findFirst: jest.fn(),
              findUnique: jest.fn(),
              findMany: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
              count: jest.fn(),
            },
            journalEntryLine: {
              findMany: jest.fn(),
              count: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<ChartOfAccountsService>(ChartOfAccountsService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createAccount', () => {
    it('should create a new account successfully', async () => {
      const createDto = {
        code: '1000',
        name: 'Cash',
        description: 'Cash in bank',
        type: 'ASSET' as const,
        normalBalance: 'DEBIT' as const,
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prismaService.account, 'create').mockResolvedValue(mockAccount);

      const result = await service.createAccount('tenant-123', createDto);

      expect(result.code).toBe('1000');
      expect(result.name).toBe('Cash');
      expect(result.type).toBe('ASSET');
      expect(prismaService.account.create).toHaveBeenCalled();
    });

    it('should throw ConflictException if code already exists', async () => {
      const createDto = {
        code: '1000',
        name: 'Cash',
        type: 'ASSET' as const,
        normalBalance: 'DEBIT' as const,
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(mockAccount);

      await expect(service.createAccount('tenant-123', createDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw NotFoundException if parent account does not exist', async () => {
      const createDto = {
        code: '1001',
        name: 'Sub Account',
        type: 'ASSET' as const,
        parentAccountId: 'non-existent',
        normalBalance: 'DEBIT' as const,
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prismaService.account, 'findUnique').mockResolvedValue(null);

      await expect(service.createAccount('tenant-123', createDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException for invalid normal balance', async () => {
      const createDto = {
        code: '1000',
        name: 'Cash',
        type: 'LIABILITY' as const,
        normalBalance: 'DEBIT' as const,
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(null);

      await expect(service.createAccount('tenant-123', createDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should validate normal balance for ASSET type (must be DEBIT)', async () => {
      const createDto = {
        code: '1000',
        name: 'Cash',
        type: 'ASSET' as const,
        normalBalance: 'CREDIT' as const,
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(null);

      await expect(service.createAccount('tenant-123', createDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should validate normal balance for REVENUE type (must be CREDIT)', async () => {
      const createDto = {
        code: '4000',
        name: 'Revenue',
        type: 'REVENUE' as const,
        normalBalance: 'DEBIT' as const,
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(null);

      await expect(service.createAccount('tenant-123', createDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getAccount', () => {
    it('should retrieve an account by ID', async () => {
      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue({
        ...mockAccount,
        childAccounts: [],
      });

      const result = await service.getAccount('tenant-123', 'account-1');

      expect(result.id).toBe('account-1');
      expect(result.code).toBe('1000');
      expect(prismaService.account.findFirst).toHaveBeenCalledWith({
        where: { id: 'account-1', tenantId: 'tenant-123' },
        include: { childAccounts: { where: { isActive: true } } },
      });
    });

    it('should throw NotFoundException if account does not exist', async () => {
      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(null);

      await expect(
        service.getAccount('tenant-123', 'non-existent'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAccountByCode', () => {
    it('should retrieve an account by code', async () => {
      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue({
        ...mockAccount,
        childAccounts: [],
      });

      const result = await service.getAccountByCode('tenant-123', '1000');

      expect(result.code).toBe('1000');
      expect(prismaService.account.findFirst).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-123', code: '1000' },
        include: { childAccounts: { where: { isActive: true } } },
      });
    });

    it('should throw NotFoundException if code does not exist', async () => {
      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(null);

      await expect(
        service.getAccountByCode('tenant-123', '9999'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAccounts', () => {
    it('should retrieve all active accounts', async () => {
      jest.spyOn(prismaService.account, 'findMany').mockResolvedValue([
        mockAssetAccount,
        mockLiabilityAccount,
      ]);

      const result = await service.getAccounts('tenant-123');

      expect(result.length).toBe(2);
      expect(prismaService.account.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-123', isActive: true },
        include: { childAccounts: { where: { isActive: true } } },
        orderBy: [{ type: 'asc' }, { code: 'asc' }],
      });
    });

    it('should filter accounts by type', async () => {
      jest.spyOn(prismaService.account, 'findMany').mockResolvedValue([mockAssetAccount]);

      const result = await service.getAccounts('tenant-123', 'ASSET');

      expect(result[0].type).toBe('ASSET');
    });

    it('should include inactive accounts when requested', async () => {
      jest
        .spyOn(prismaService.account, 'findMany')
        .mockResolvedValue([mockAssetAccount]);

      await service.getAccounts('tenant-123', undefined, true, true);

      expect(prismaService.account.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-123' },
        include: { childAccounts: { where: {} } },
        orderBy: [{ type: 'asc' }, { code: 'asc' }],
      });
    });
  });

  describe('getAccountsByType', () => {
    it('should retrieve accounts filtered by type', async () => {
      jest.spyOn(prismaService.account, 'findMany').mockResolvedValue([mockAssetAccount]);

      const result = await service.getAccountsByType('tenant-123', 'ASSET');

      expect(result[0].type).toBe('ASSET');
      expect(prismaService.account.findMany).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-123',
          type: 'ASSET',
          isActive: true,
        },
        include: { childAccounts: { where: { isActive: true } } },
        orderBy: { code: 'asc' },
      });
    });
  });

  describe('updateAccount', () => {
    it('should update an account', async () => {
      const updateDto = {
        name: 'Updated Cash',
        description: 'Updated description',
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue({
        ...mockAccount,
        childAccounts: [],
      });

      jest.spyOn(prismaService.account, 'update').mockResolvedValue({
        ...mockAccount,
        name: 'Updated Cash',
        description: 'Updated description',
        childAccounts: [],
      });

      const result = await service.updateAccount('tenant-123', 'account-1', updateDto);

      expect(result.name).toBe('Updated Cash');
      expect(prismaService.account.update).toHaveBeenCalled();
    });
  });

  describe('deactivateAccount', () => {
    it('should deactivate an account', async () => {
      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue({
        ...mockAccount,
        childAccounts: [],
      });

      jest.spyOn(prismaService.account, 'count').mockResolvedValue(0);

      jest.spyOn(prismaService.account, 'update').mockResolvedValue({
        ...mockAccount,
        isActive: false,
        childAccounts: [],
      });

      const result = await service.deactivateAccount('tenant-123', 'account-1');

      expect(result.isActive).toBe(false);
    });

    it('should throw error if account has active children', async () => {
      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue({
        ...mockAccount,
        childAccounts: [],
      });

      jest.spyOn(prismaService.account, 'count').mockResolvedValue(2);

      await expect(
        service.deactivateAccount('tenant-123', 'account-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getAccountHierarchy', () => {
    it('should retrieve account hierarchy tree', async () => {
      const hierarchyData = [
        {
          ...mockAccount,
          childAccounts: [
            {
              id: 'child-1',
              code: '1001',
              name: 'Sub-Cash',
              type: 'ASSET',
              normalBalance: 'DEBIT',
              parentAccountId: 'account-1',
              isActive: true,
              childAccounts: [],
            },
          ],
        },
      ];

      jest.spyOn(prismaService.account, 'findMany').mockResolvedValue(hierarchyData);

      const result = await service.getAccountHierarchy('tenant-123');

      expect(result.length).toBe(1);
      expect(result[0].childAccounts).toBeDefined();
    });
  });

  describe('getAccountBalance', () => {
    it('should calculate account balance correctly for DEBIT normal account', async () => {
      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue({
        ...mockAccount,
        childAccounts: [],
      });

      jest.spyOn(prismaService.journalEntryLine, 'findMany').mockResolvedValue([
        {
          id: 'line-1',
          journalEntryId: 'entry-1',
          accountId: 'account-1',
          debit: { toNumber: () => 1000 },
          credit: null,
          description: 'Debit entry',
          sequence: 1,
        },
        {
          id: 'line-2',
          journalEntryId: 'entry-2',
          accountId: 'account-1',
          debit: null,
          credit: { toNumber: () => 200 },
          description: 'Credit entry',
          sequence: 1,
        },
      ]);

      const result = await service.getAccountBalance('tenant-123', 'account-1');

      expect(result.totalDebits).toBe(1000);
      expect(result.totalCredits).toBe(200);
      expect(result.balance).toBe(800);
    });

    it('should calculate account balance correctly for CREDIT normal account', async () => {
      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue({
        ...mockLiabilityAccount,
        childAccounts: [],
      });

      jest.spyOn(prismaService.journalEntryLine, 'findMany').mockResolvedValue([
        {
          id: 'line-1',
          journalEntryId: 'entry-1',
          accountId: 'account-liability',
          debit: null,
          credit: { toNumber: () => 5000 },
          description: 'Credit entry',
          sequence: 1,
        },
        {
          id: 'line-2',
          journalEntryId: 'entry-2',
          accountId: 'account-liability',
          debit: { toNumber: () => 1000 },
          credit: null,
          description: 'Debit entry',
          sequence: 1,
        },
      ]);

      const result = await service.getAccountBalance('tenant-123', 'account-liability');

      expect(result.totalDebits).toBe(1000);
      expect(result.totalCredits).toBe(5000);
      expect(result.balance).toBe(4000);
    });
  });

  describe('getAllAccountBalances', () => {
    it('should retrieve all account balances', async () => {
      jest
        .spyOn(prismaService.account, 'findMany')
        .mockResolvedValueOnce([mockAssetAccount, mockLiabilityAccount]);

      jest
        .spyOn(service as any, 'getAccountBalance')
        .mockResolvedValueOnce({
          accountId: 'account-asset',
          code: '1100',
          name: 'Accounts Receivable',
          normalBalance: 'DEBIT',
          totalDebits: 5000,
          totalCredits: 1000,
          balance: 4000,
        })
        .mockResolvedValueOnce({
          accountId: 'account-liability',
          code: '2000',
          name: 'Accounts Payable',
          normalBalance: 'CREDIT',
          totalDebits: 500,
          totalCredits: 3000,
          balance: 2500,
        });

      const result = await service.getAllAccountBalances('tenant-123');

      expect(result.length).toBe(2);
      expect(result[0].balance).toBe(4000);
      expect(result[1].balance).toBe(2500);
    });
  });

  describe('getAccountSummary', () => {
    it('should retrieve account summary with balance and entry count', async () => {
      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue({
        ...mockAccount,
        childAccounts: [],
      });

      jest.spyOn(prismaService.journalEntryLine, 'findMany').mockResolvedValue([]);

      jest.spyOn(prismaService.journalEntryLine, 'count').mockResolvedValue(5);

      const result = await service.getAccountSummary('tenant-123', 'account-1');

      expect(result.account).toBeDefined();
      expect(result.balance).toBeDefined();
      expect(result.entryCount).toBe(5);
    });
  });
});
