import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { LeadService } from './lead.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

describe('LeadService', () => {
  let service: LeadService;
  let prisma: PrismaService;

  const mockPrismaService = {
    crmLead: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    crmAccount: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    crmContact: {
      create: jest.fn(),
    },
    crmOpportunity: {
      create: jest.fn(),
    },
  };

  const tenantId = 'tenant-123';
  const leadId = 'lead-123';

  const mockLead = {
    id: leadId,
    tenantId,
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
    phone: '555-1234',
    company: 'Acme Inc',
    jobTitle: 'CEO',
    industry: 'Technology',
    score: new Decimal('85'),
    grade: 'A',
    demographicScore: new Decimal('25'),
    behavioralScore: new Decimal('20'),
    engagementScore: new Decimal('25'),
    firmographicScore: new Decimal('15'),
    hasBudget: true,
    hasAuthority: true,
    hasNeed: true,
    hasTimeline: true,
    bantScore: 4,
    qualificationStatus: 'QUALIFIED',
    status: 'QUALIFIED',
    leadSource: 'WEB',
    assignedToUserId: 'user-123',
    emailOpens: 5,
    emailClicks: 2,
    webVisits: 8,
    formSubmissions: 1,
    lastActivityDate: new Date(),
    utmSource: 'google',
    utmMedium: 'cpc',
    utmCampaign: 'q4_2024',
    convertedAccountId: null,
    convertedContactId: null,
    convertedOpportunityId: null,
    convertedDate: null,
    leadScoreHistory: JSON.stringify([]),
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'system',
    updatedBy: 'system',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LeadService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<LeadService>(LeadService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new lead', async () => {
      const createLeadDto = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        company: 'Acme Inc',
        jobTitle: 'CEO',
      };

      mockPrismaService.crmLead.findFirst.mockResolvedValue(null);
      mockPrismaService.crmLead.create.mockResolvedValue(mockLead);

      const result = await service.create(tenantId, createLeadDto);

      expect(result).toEqual(mockLead);
      expect(mockPrismaService.crmLead.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId,
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
        }),
      });
    });

    it('should throw BadRequestException if email already exists', async () => {
      const createLeadDto = {
        email: 'john@example.com',
        firstName: 'John',
        lastName: 'Doe',
      };

      mockPrismaService.crmLead.findFirst.mockResolvedValue(mockLead);

      await expect(service.create(tenantId, createLeadDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findOne', () => {
    it('should return a lead by ID', async () => {
      mockPrismaService.crmLead.findFirst.mockResolvedValue(mockLead);

      const result = await service.findOne(tenantId, leadId);

      expect(result).toEqual(mockLead);
      expect(mockPrismaService.crmLead.findFirst).toHaveBeenCalledWith({
        where: { id: leadId, tenantId },
      });
    });

    it('should throw NotFoundException if lead not found', async () => {
      mockPrismaService.crmLead.findFirst.mockResolvedValue(null);

      await expect(service.findOne(tenantId, leadId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all leads with pagination', async () => {
      const mockLeads = [mockLead];
      mockPrismaService.crmLead.findMany.mockResolvedValue(mockLeads);

      const result = await service.findAll(tenantId, { skip: 0, take: 20 });

      expect(result.data).toEqual(mockLeads);
      expect(result.total).toBeDefined();
    });

    it('should filter leads by grade', async () => {
      const mockLeads = [mockLead];
      mockPrismaService.crmLead.findMany.mockResolvedValue(mockLeads);

      await service.findAll(tenantId, { grade: 'A' });

      expect(mockPrismaService.crmLead.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            grade: 'A',
          }),
        }),
      );
    });
  });

  describe('scoreLead', () => {
    it('should calculate 4-dimensional lead score', async () => {
      const leadWithEngagement = {
        ...mockLead,
        numberOfEmployees: 100,
        annualRevenue: new Decimal('10000000'),
        emailOpens: 10,
        emailClicks: 5,
        webVisits: 20,
        formSubmissions: 2,
        lastActivityDate: new Date(),
      };

      mockPrismaService.crmLead.findFirst.mockResolvedValue(leadWithEngagement);
      mockPrismaService.crmLead.update.mockResolvedValue(leadWithEngagement);

      const score = await service.scoreLead(tenantId, leadId);

      expect(typeof score).toBe('number');
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should assign grade based on score', async () => {
      mockPrismaService.crmLead.findFirst.mockResolvedValue(mockLead);
      mockPrismaService.crmLead.update.mockResolvedValue({
        ...mockLead,
        score: new Decimal('85'),
        grade: 'A',
      });

      await service.scoreLead(tenantId, leadId);

      expect(mockPrismaService.crmLead.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            grade: expect.any(String),
          }),
        }),
      );
    });
  });

  describe('qualifyLead', () => {
    it('should return BANT qualification status', async () => {
      mockPrismaService.crmLead.findFirst.mockResolvedValue(mockLead);
      mockPrismaService.crmLead.update.mockResolvedValue(mockLead);

      const qualification = await service.qualifyLead(tenantId, leadId);

      expect(qualification).toHaveProperty('bantScore');
      expect(qualification).toHaveProperty('qualificationStatus');
      expect(['QUALIFIED', 'IN_PROGRESS', 'NEW']).toContain(
        qualification.qualificationStatus,
      );
    });
  });

  describe('assignLead', () => {
    it('should assign lead to a user', async () => {
      const userId = 'user-456';
      mockPrismaService.crmLead.findFirst.mockResolvedValue(mockLead);
      mockPrismaService.crmLead.update.mockResolvedValue({
        ...mockLead,
        assignedToUserId: userId,
      });

      const result = await service.assignLead(tenantId, leadId, userId);

      expect(result.assignedToUserId).toBe(userId);
      expect(mockPrismaService.crmLead.update).toHaveBeenCalled();
    });
  });

  describe('convertLead', () => {
    it('should convert lead to account and contact', async () => {
      const conversionDto = {
        accountName: 'Acme Inc',
        contactEmail: 'john@acme.com',
      };

      mockPrismaService.crmLead.findFirst.mockResolvedValue(mockLead);
      mockPrismaService.crmAccount.create.mockResolvedValue({
        id: 'account-123',
        accountName: 'Acme Inc',
      });
      mockPrismaService.crmContact.create.mockResolvedValue({
        id: 'contact-123',
        email: 'john@acme.com',
      });
      mockPrismaService.crmLead.update.mockResolvedValue({
        ...mockLead,
        status: 'CONVERTED',
        convertedAccountId: 'account-123',
        convertedContactId: 'contact-123',
      });

      const result = await service.convertLead(tenantId, leadId, conversionDto);

      expect(result.convertedAccountId).toBe('account-123');
      expect(result.convertedContactId).toBe('contact-123');
      expect(mockPrismaService.crmAccount.create).toHaveBeenCalled();
      expect(mockPrismaService.crmContact.create).toHaveBeenCalled();
    });
  });

  describe('trackEmailOpen', () => {
    it('should increment email open count and update engagement', async () => {
      mockPrismaService.crmLead.findFirst.mockResolvedValue(mockLead);
      mockPrismaService.crmLead.update.mockResolvedValue({
        ...mockLead,
        emailOpens: 6,
      });

      await service.trackEmailOpen(tenantId, leadId);

      expect(mockPrismaService.crmLead.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            emailOpens: expect.any(Number),
            lastActivityDate: expect.any(Date),
          }),
        }),
      );
    });
  });

  describe('trackEmailClick', () => {
    it('should increment email click count', async () => {
      mockPrismaService.crmLead.findFirst.mockResolvedValue(mockLead);
      mockPrismaService.crmLead.update.mockResolvedValue({
        ...mockLead,
        emailClicks: 3,
      });

      await service.trackEmailClick(tenantId, leadId);

      expect(mockPrismaService.crmLead.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            emailClicks: expect.any(Number),
          }),
        }),
      );
    });
  });

  describe('trackWebsiteVisit', () => {
    it('should increment web visit count', async () => {
      mockPrismaService.crmLead.findFirst.mockResolvedValue(mockLead);
      mockPrismaService.crmLead.update.mockResolvedValue({
        ...mockLead,
        webVisits: 9,
      });

      await service.trackWebsiteVisit(tenantId, leadId);

      expect(mockPrismaService.crmLead.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            webVisits: expect.any(Number),
          }),
        }),
      );
    });
  });

  describe('rescoreAllLeads', () => {
    it('should rescore all leads in tenant', async () => {
      const leads = [mockLead, mockLead];
      mockPrismaService.crmLead.findMany.mockResolvedValue(leads);
      mockPrismaService.crmLead.update.mockResolvedValue(mockLead);

      await service.rescoreAllLeads(tenantId);

      expect(mockPrismaService.crmLead.findMany).toHaveBeenCalledWith({
        where: { tenantId },
      });
      expect(mockPrismaService.crmLead.update).toHaveBeenCalledTimes(
        leads.length,
      );
    });
  });
});
