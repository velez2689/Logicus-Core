import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ContactService } from './contact.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

describe('ContactService', () => {
  let service: ContactService;
  let prisma: PrismaService;

  const mockPrismaService = {
    crmContact: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    crmAccount: {
      findFirst: jest.fn(),
    },
    crmActivity: {
      findMany: jest.fn(),
    },
    crmInteraction: {
      findMany: jest.fn(),
    },
  };

  const tenantId = 'tenant-123';
  const contactId = 'contact-123';
  const accountId = 'account-123';

  const mockContact = {
    id: contactId,
    tenantId,
    accountId,
    firstName: 'John',
    lastName: 'Smith',
    email: 'john.smith@example.com',
    phone: '555-1234',
    jobTitle: 'CTO',
    department: 'Engineering',
    reportingToContactId: null,
    isPrimary: true,
    status: 'ACTIVE',
    emailOptOut: false,
    smsOptOut: false,
    phoneOptOut: false,
    relationshipScore: new Decimal('80'),
    lastContactDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'system',
    updatedBy: 'system',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ContactService>(ContactService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new contact', async () => {
      const createContactDto = {
        accountId,
        firstName: 'John',
        lastName: 'Smith',
        email: 'john.smith@example.com',
        jobTitle: 'CTO',
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue({ id: accountId });
      mockPrismaService.crmContact.create.mockResolvedValue(mockContact);

      const result = await service.create(tenantId, createContactDto);

      expect(result).toEqual(mockContact);
      expect(mockPrismaService.crmContact.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if account not found', async () => {
      const createContactDto = {
        accountId: 'invalid-id',
        firstName: 'John',
        lastName: 'Smith',
      };

      mockPrismaService.crmAccount.findFirst.mockResolvedValue(null);

      await expect(service.create(tenantId, createContactDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findOne', () => {
    it('should return a contact by ID', async () => {
      mockPrismaService.crmContact.findFirst.mockResolvedValue(mockContact);

      const result = await service.findOne(tenantId, contactId);

      expect(result).toEqual(mockContact);
    });

    it('should throw NotFoundException if contact not found', async () => {
      mockPrismaService.crmContact.findFirst.mockResolvedValue(null);

      await expect(service.findOne(tenantId, contactId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all contacts with pagination', async () => {
      mockPrismaService.crmContact.findMany.mockResolvedValue([mockContact]);

      const result = await service.findAll(tenantId, { skip: 0, take: 20 });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBeDefined();
    });

    it('should filter by status', async () => {
      mockPrismaService.crmContact.findMany.mockResolvedValue([mockContact]);

      await service.findAll(tenantId, { status: 'ACTIVE' });

      expect(mockPrismaService.crmContact.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'ACTIVE',
          }),
        }),
      );
    });
  });

  describe('update', () => {
    it('should update a contact', async () => {
      const updateContactDto = { jobTitle: 'VP Engineering' };

      mockPrismaService.crmContact.findFirst.mockResolvedValue(mockContact);
      mockPrismaService.crmContact.update.mockResolvedValue({
        ...mockContact,
        jobTitle: 'VP Engineering',
      });

      const result = await service.update(tenantId, contactId, updateContactDto);

      expect(result.jobTitle).toBe('VP Engineering');
    });
  });

  describe('getAccountContacts', () => {
    it('should return all contacts for an account', async () => {
      mockPrismaService.crmContact.findMany.mockResolvedValue([mockContact]);

      const result = await service.getAccountContacts(tenantId, accountId, {
        skip: 0,
        take: 20,
      });

      expect(result.data).toHaveLength(1);
      expect(mockPrismaService.crmContact.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            accountId,
          }),
        }),
      );
    });
  });

  describe('setPrimaryContact', () => {
    it('should set contact as primary for their account', async () => {
      mockPrismaService.crmContact.findFirst.mockResolvedValue(mockContact);
      mockPrismaService.crmContact.update.mockResolvedValue({
        ...mockContact,
        isPrimary: true,
      });
      mockPrismaService.crmContact.findMany.mockResolvedValue([mockContact]);

      const result = await service.setPrimaryContact(tenantId, contactId);

      expect(result.isPrimary).toBe(true);
      expect(mockPrismaService.crmContact.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            isPrimary: true,
          }),
        }),
      );
    });
  });

  describe('deactivate', () => {
    it('should deactivate a contact', async () => {
      mockPrismaService.crmContact.findFirst.mockResolvedValue(mockContact);
      mockPrismaService.crmContact.update.mockResolvedValue({
        ...mockContact,
        status: 'INACTIVE',
      });

      const result = await service.deactivate(tenantId, contactId);

      expect(result.status).toBe('INACTIVE');
    });
  });

  describe('getHierarchy', () => {
    it('should return contact hierarchy', async () => {
      const subordinates = [
        { ...mockContact, id: 'contact-2', reportingToContactId: contactId },
      ];

      mockPrismaService.crmContact.findFirst.mockResolvedValue(mockContact);
      mockPrismaService.crmContact.findMany.mockResolvedValue(subordinates);

      const result = await service.getHierarchy(tenantId, contactId);

      expect(result).toBeDefined();
      expect(result.subordinates).toEqual(expect.any(Array));
    });
  });
});
