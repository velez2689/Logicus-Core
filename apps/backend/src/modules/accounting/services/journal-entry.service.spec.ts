import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { JournalEntryService } from './journal-entry.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

describe('JournalEntryService', () => {
  let service: JournalEntryService;
  let prismaService: PrismaService;

  const mockAccount = {
    id: 'account-1',
    tenantId: 'tenant-123',
    code: '1000',
    name: 'Cash',
    type: 'ASSET',
    normalBalance: 'DEBIT',
    isActive: true,
  };

  const mockAccount2 = {
    id: 'account-2',
    tenantId: 'tenant-123',
    code: '2000',
    name: 'Accounts Payable',
    type: 'LIABILITY',
    normalBalance: 'CREDIT',
    isActive: true,
  };

  const mockJournalEntry = {
    id: 'entry-1',
    tenantId: 'tenant-123',
    entryDate: new Date('2024-12-01'),
    description: 'Test entry',
    reference: 'REF-001',
    memo: 'Test memo',
    status: 'draft',
    postedDate: null,
    postedBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    lineItems: [],
  };

  const mockLineItem = {
    id: 'line-1',
    journalEntryId: 'entry-1',
    accountId: 'account-1',
    debit: new Decimal('1000.00'),
    credit: null,
    description: 'Debit entry',
    sequence: 1,
  };

  const mockLineItem2 = {
    id: 'line-2',
    journalEntryId: 'entry-1',
    accountId: 'account-2',
    debit: null,
    credit: new Decimal('1000.00'),
    description: 'Credit entry',
    sequence: 2,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JournalEntryService,
        {
          provide: PrismaService,
          useValue: {
            account: {
              findFirst: jest.fn(),
              findUnique: jest.fn(),
              findMany: jest.fn(),
            },
            journalEntry: {
              create: jest.fn(),
              findFirst: jest.fn(),
              findMany: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              count: jest.fn(),
            },
            journalEntryLine: {
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<JournalEntryService>(JournalEntryService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createJournalEntry', () => {
    it('should create a balanced journal entry successfully', async () => {
      const createDto = {
        entryDate: new Date('2024-12-01'),
        description: 'Test entry',
        reference: 'REF-001',
        lineItems: [
          {
            accountId: 'account-1',
            debit: 1000,
            description: 'Debit',
          },
          {
            accountId: 'account-2',
            credit: 1000,
            description: 'Credit',
          },
        ],
      };

      jest
        .spyOn(prismaService.account, 'findFirst')
        .mockResolvedValueOnce(mockAccount)
        .mockResolvedValueOnce(mockAccount2);

      jest.spyOn(prismaService.journalEntry, 'create').mockResolvedValue({
        ...mockJournalEntry,
        lineItems: [mockLineItem, mockLineItem2],
      });

      const result = await service.createJournalEntry('tenant-123', createDto);

      expect(result.status).toBe('draft');
      expect(result.lineItems.length).toBe(2);
      expect(prismaService.journalEntry.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException for less than 2 line items', async () => {
      const createDto = {
        entryDate: new Date(),
        description: 'Invalid entry',
        lineItems: [
          {
            accountId: 'account-1',
            debit: 1000,
          },
        ],
      };

      await expect(
        service.createJournalEntry('tenant-123', createDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when debits do not equal credits', async () => {
      const createDto = {
        entryDate: new Date(),
        description: 'Unbalanced entry',
        lineItems: [
          {
            accountId: 'account-1',
            debit: 1000,
          },
          {
            accountId: 'account-2',
            credit: 500,
          },
        ],
      };

      jest
        .spyOn(prismaService.account, 'findFirst')
        .mockResolvedValueOnce(mockAccount)
        .mockResolvedValueOnce(mockAccount2);

      await expect(
        service.createJournalEntry('tenant-123', createDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when line item has both debit and credit', async () => {
      const createDto = {
        entryDate: new Date(),
        description: 'Invalid line item',
        lineItems: [
          {
            accountId: 'account-1',
            debit: 500,
            credit: 500,
          },
          {
            accountId: 'account-2',
            debit: 0,
            credit: 1000,
          },
        ],
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(mockAccount);

      await expect(
        service.createJournalEntry('tenant-123', createDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when line item has neither debit nor credit', async () => {
      const createDto = {
        entryDate: new Date(),
        description: 'Invalid line item',
        lineItems: [
          {
            accountId: 'account-1',
          },
          {
            accountId: 'account-2',
            credit: 1000,
          },
        ],
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(mockAccount);

      await expect(
        service.createJournalEntry('tenant-123', createDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException for non-existent account', async () => {
      const createDto = {
        entryDate: new Date(),
        description: 'Invalid entry',
        lineItems: [
          {
            accountId: 'non-existent',
            debit: 1000,
          },
          {
            accountId: 'account-2',
            credit: 1000,
          },
        ],
      };

      jest.spyOn(prismaService.account, 'findFirst').mockResolvedValue(null);

      await expect(
        service.createJournalEntry('tenant-123', createDto),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getJournalEntry', () => {
    it('should retrieve a journal entry by ID', async () => {
      jest.spyOn(prismaService.journalEntry, 'findFirst').mockResolvedValue({
        ...mockJournalEntry,
        lineItems: [mockLineItem, mockLineItem2],
      });

      const result = await service.getJournalEntry('tenant-123', 'entry-1');

      expect(result.id).toBe('entry-1');
      expect(result.lineItems.length).toBe(2);
      expect(prismaService.journalEntry.findFirst).toHaveBeenCalledWith({
        where: { id: 'entry-1', tenantId: 'tenant-123' },
        include: { lineItems: { orderBy: { sequence: 'asc' } } },
      });
    });

    it('should throw NotFoundException if entry does not exist', async () => {
      jest.spyOn(prismaService.journalEntry, 'findFirst').mockResolvedValue(null);

      await expect(
        service.getJournalEntry('tenant-123', 'non-existent'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getJournalEntries', () => {
    it('should retrieve all journal entries with pagination', async () => {
      jest.spyOn(prismaService.journalEntry, 'findMany').mockResolvedValue([
        { ...mockJournalEntry, lineItems: [mockLineItem, mockLineItem2] },
      ]);

      jest.spyOn(prismaService.journalEntry, 'count').mockResolvedValue(1);

      const result = await service.getJournalEntries('tenant-123', undefined, undefined, undefined, 0, 20);

      expect(result.data.length).toBe(1);
      expect(result.total).toBe(1);
      expect(result.pages).toBe(1);
    });

    it('should filter entries by status', async () => {
      jest.spyOn(prismaService.journalEntry, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.journalEntry, 'count').mockResolvedValue(0);

      await service.getJournalEntries('tenant-123', 'posted');

      const callArgs = jest.spyOn(prismaService.journalEntry, 'findMany').mock.calls[0][0];
      expect(callArgs.where.status).toBe('posted');
    });

    it('should filter entries by date range', async () => {
      const startDate = new Date('2024-12-01');
      const endDate = new Date('2024-12-31');

      jest.spyOn(prismaService.journalEntry, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.journalEntry, 'count').mockResolvedValue(0);

      await service.getJournalEntries('tenant-123', undefined, startDate, endDate);

      const callArgs = jest.spyOn(prismaService.journalEntry, 'findMany').mock.calls[0][0];
      expect(callArgs.where.entryDate).toBeDefined();
    });
  });

  describe('postJournalEntry', () => {
    it('should post a draft journal entry', async () => {
      jest.spyOn(prismaService.journalEntry, 'findFirst').mockResolvedValue({
        ...mockJournalEntry,
        lineItems: [mockLineItem, mockLineItem2],
      });

      jest.spyOn(prismaService.journalEntry, 'update').mockResolvedValue({
        ...mockJournalEntry,
        status: 'posted',
        postedDate: new Date(),
        postedBy: 'user-123',
        lineItems: [mockLineItem, mockLineItem2],
      });

      const result = await service.postJournalEntry('tenant-123', 'entry-1', 'user-123');

      expect(result.status).toBe('posted');
      expect(result.postedBy).toBe('user-123');
      expect(prismaService.journalEntry.update).toHaveBeenCalled();
    });

    it('should throw BadRequestException when posting non-draft entry', async () => {
      jest.spyOn(prismaService.journalEntry, 'findFirst').mockResolvedValue({
        ...mockJournalEntry,
        status: 'posted',
        lineItems: [mockLineItem, mockLineItem2],
      });

      await expect(
        service.postJournalEntry('tenant-123', 'entry-1', 'user-123'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('voidJournalEntry', () => {
    it('should void a journal entry and create reversing entry', async () => {
      jest.spyOn(prismaService.journalEntry, 'findFirst').mockResolvedValue({
        ...mockJournalEntry,
        status: 'posted',
        lineItems: [mockLineItem, mockLineItem2],
      });

      jest.spyOn(prismaService.journalEntry, 'create').mockResolvedValue({
        id: 'entry-2',
        tenantId: 'tenant-123',
        entryDate: new Date(),
        description: 'REVERSING: Test entry',
        reference: 'REV-entry-1',
        status: 'posted',
        postedDate: new Date(),
        postedBy: null,
        memo: 'Reversing entry for entry-1',
        lineItems: [
          { ...mockLineItem, debit: null, credit: new Decimal('1000.00') },
          { ...mockLineItem2, debit: new Decimal('1000.00'), credit: null },
        ],
      });

      jest.spyOn(prismaService.journalEntry, 'update').mockResolvedValue({
        ...mockJournalEntry,
        status: 'void',
        lineItems: [mockLineItem, mockLineItem2],
      });

      const result = await service.voidJournalEntry('tenant-123', 'entry-1');

      expect(result.status).toBe('void');
      expect(prismaService.journalEntry.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException when voiding already void entry', async () => {
      jest.spyOn(prismaService.journalEntry, 'findFirst').mockResolvedValue({
        ...mockJournalEntry,
        status: 'void',
        lineItems: [mockLineItem, mockLineItem2],
      });

      await expect(
        service.voidJournalEntry('tenant-123', 'entry-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteJournalEntry', () => {
    it('should delete a draft journal entry', async () => {
      jest.spyOn(prismaService.journalEntry, 'findFirst').mockResolvedValue({
        ...mockJournalEntry,
        lineItems: [mockLineItem, mockLineItem2],
      });

      jest.spyOn(prismaService.journalEntry, 'delete').mockResolvedValue(mockJournalEntry);

      await service.deleteJournalEntry('tenant-123', 'entry-1');

      expect(prismaService.journalEntry.delete).toHaveBeenCalledWith({
        where: { id: 'entry-1' },
      });
    });

    it('should throw BadRequestException when deleting non-draft entry', async () => {
      jest.spyOn(prismaService.journalEntry, 'findFirst').mockResolvedValue({
        ...mockJournalEntry,
        status: 'posted',
        lineItems: [mockLineItem, mockLineItem2],
      });

      await expect(
        service.deleteJournalEntry('tenant-123', 'entry-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getTrialBalance', () => {
    it('should generate trial balance with all accounts', async () => {
      const accountWithEntries = {
        ...mockAccount,
        journalEntries: [
          { debit: new Decimal('1000.00'), credit: null },
          { debit: null, credit: new Decimal('200.00') },
        ],
      };

      const account2WithEntries = {
        ...mockAccount2,
        journalEntries: [
          { debit: null, credit: new Decimal('800.00') },
        ],
      };

      jest
        .spyOn(prismaService.account, 'findMany')
        .mockResolvedValue([accountWithEntries, account2WithEntries]);

      const result = await service.getTrialBalance('tenant-123');

      expect(result.accounts.length).toBe(2);
      expect(result.totalDebits).toBe(1000);
      expect(result.totalCredits).toBe(1000);
      expect(result.totalBalance).toBe(0);
    });
  });

  describe('getAccountGL', () => {
    it('should retrieve general ledger for an account with running balance', async () => {
      jest.spyOn(prismaService.journalEntryLine, 'findMany').mockResolvedValue([
        {
          debit: new Decimal('1000.00'),
          credit: null,
          journalEntry: {
            id: 'entry-1',
            entryDate: new Date('2024-12-01'),
            description: 'Debit entry',
            reference: 'REF-001',
          },
        },
        {
          debit: null,
          credit: new Decimal('200.00'),
          journalEntry: {
            id: 'entry-2',
            entryDate: new Date('2024-12-02'),
            description: 'Credit entry',
            reference: 'REF-002',
          },
        },
      ]);

      jest.spyOn(prismaService.account, 'findUnique').mockResolvedValue(mockAccount);

      const result = await service.getAccountGL('tenant-123', 'account-1');

      expect(result.length).toBe(2);
      expect(result[0].balance).toBe(1000);
      expect(result[1].balance).toBe(800);
    });

    it('should filter GL entries by date range', async () => {
      const startDate = new Date('2024-12-01');
      const endDate = new Date('2024-12-31');

      jest.spyOn(prismaService.journalEntryLine, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.account, 'findUnique').mockResolvedValue(mockAccount);

      await service.getAccountGL('tenant-123', 'account-1', startDate, endDate);

      const callArgs = jest.spyOn(prismaService.journalEntryLine, 'findMany').mock.calls[0][0];
      expect(callArgs.where.journalEntry.entryDate).toBeDefined();
    });

    it('should throw NotFoundException for non-existent account', async () => {
      jest.spyOn(prismaService.journalEntryLine, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.account, 'findUnique').mockResolvedValue(null);

      await expect(
        service.getAccountGL('tenant-123', 'non-existent'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getJournalEntrySummary', () => {
    it('should return summary of entries by status', async () => {
      jest.spyOn(prismaService.journalEntry, 'count')
        .mockResolvedValueOnce(5)  // draft
        .mockResolvedValueOnce(10) // posted
        .mockResolvedValueOnce(2)  // void
        .mockResolvedValueOnce(17); // total

      const result = await service.getJournalEntrySummary('tenant-123');

      expect(result.draft).toBe(5);
      expect(result.posted).toBe(10);
      expect(result.void).toBe(2);
      expect(result.total).toBe(17);
    });
  });
});
