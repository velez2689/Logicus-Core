// @ts-nocheck
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';
import {
  CrmLead,
  CrmLeadStatus,
  CrmLeadGrade,
  CrmQualificationStatus,
  Prisma,
} from '@prisma/client';

export interface CreateLeadDto {
  leadNumber: string;
  firstName: string;
  lastName: string;
  company?: string;
  title?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  leadSource?: string;
  leadSourceDetail?: string;
  industry?: string;
  numberOfEmployees?: number;
  annualRevenue?: number;
  campaignId?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  description?: string;
  tags?: string[];
}

export interface UpdateLeadDto {
  firstName?: string;
  lastName?: string;
  company?: string;
  title?: string;
  email?: string;
  phone?: string;
  leadSource?: string;
  industry?: string;
  description?: string;
  tags?: string[];
}

export interface ConvertLeadDto {
  accountId?: string;
  contactId?: string;
  opportunityId?: string;
}

@Injectable()
export class LeadService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new lead
   */
  async create(tenantId: string, dto: CreateLeadDto): Promise<CrmLead> {
    // Check for duplicate email
    if (dto.email) {
      const existingLead = await this.prisma.crmLead.findFirst({
        where: {
          tenantId,
          email: dto.email,
        },
      });

      if (existingLead) {
        throw new BadRequestException(`Lead with this email already exists: ${dto.email}`);
      }
    }

    const lead = await this.prisma.crmLead.create({
      data: {
        tenantId,
        leadNumber: dto.leadNumber,
        firstName: dto.firstName,
        lastName: dto.lastName,
        company: dto.company,
        title: dto.title,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        postalCode: dto.postalCode,
        leadSource: dto.leadSource,
        leadSourceDetail: dto.leadSourceDetail,
        industry: dto.industry,
        numberOfEmployees: dto.numberOfEmployees,
        annualRevenue: dto.annualRevenue ? new Decimal(dto.annualRevenue) : null,
        campaignId: dto.campaignId,
        utmSource: dto.utmSource,
        utmMedium: dto.utmMedium,
        utmCampaign: dto.utmCampaign,
        status: CrmLeadStatus.NEW,
        qualificationStatus: CrmQualificationStatus.NEW,
        description: dto.description,
        tags: dto.tags || [],
        leadScore: 0,
      },
    });

    // Auto-score the lead
    await this.scoreLead(tenantId, lead.id);

    return lead;
  }

  /**
   * Get lead by ID
   */
  async findOne(tenantId: string, id: string): Promise<CrmLead> {
    const lead = await this.prisma.crmLead.findFirst({
      where: {
        id,
        tenantId,
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead not found: ${id}`);
    }

    return lead;
  }

  /**
   * Get all leads with filtering
   */
  async findAll(
    tenantId: string,
    filters?: {
      status?: CrmLeadStatus;
      leadGrade?: CrmLeadGrade;
      leadOwnerUserId?: string;
      search?: string;
      skip?: number;
      take?: number;
    }
  ) {
    const skip = filters?.skip || 0;
    const take = filters?.take || 20;

    const where: Prisma.CrmLeadWhereInput = {
      tenantId,
      ...(filters?.status && { status: filters.status }),
      ...(filters?.leadGrade && { leadGrade: filters.leadGrade }),
      ...(filters?.leadOwnerUserId && { leadOwnerUserId: filters.leadOwnerUserId }),
      ...(filters?.search && {
        OR: [
          { firstName: { contains: filters.search, mode: 'insensitive' } },
          { lastName: { contains: filters.search, mode: 'insensitive' } },
          { email: { contains: filters.search, mode: 'insensitive' } },
          { company: { contains: filters.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [leads, total] = await Promise.all([
      this.prisma.crmLead.findMany({
        where,
        orderBy: { leadScore: 'desc' },
        skip,
        take,
      }),
      this.prisma.crmLead.count({ where }),
    ]);

    return {
      data: leads,
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Update a lead
   */
  async update(tenantId: string, id: string, dto: UpdateLeadDto): Promise<CrmLead> {
    const lead = await this.findOne(tenantId, id);

    const updated = await this.prisma.crmLead.update({
      where: { id },
      data: {
        firstName: dto.firstName ?? lead.firstName,
        lastName: dto.lastName ?? lead.lastName,
        company: dto.company ?? lead.company,
        title: dto.title ?? lead.title,
        email: dto.email ?? lead.email,
        phone: dto.phone ?? lead.phone,
        leadSource: dto.leadSource ?? lead.leadSource,
        industry: dto.industry ?? lead.industry,
        description: dto.description ?? lead.description,
        tags: dto.tags ?? lead.tags,
      },
    });

    // Re-score after update
    await this.scoreLead(tenantId, id);

    return updated;
  }

  /**
   * Score a lead using multi-dimensional scoring
   */
  async scoreLead(tenantId: string, leadId: string): Promise<number> {
    const lead = await this.findOne(tenantId, leadId);

    let score = 0;

    // 1. DEMOGRAPHIC SCORING (0-25 points)
    // Company size and revenue
    if (lead.numberOfEmployees) {
      if (lead.numberOfEmployees >= 1000) score += 10;
      else if (lead.numberOfEmployees >= 250) score += 8;
      else if (lead.numberOfEmployees >= 50) score += 5;
      else if (lead.numberOfEmployees >= 10) score += 2;
    }

    if (lead.annualRevenue) {
      const revenue = lead.annualRevenue.toNumber();
      if (revenue >= 100000000) score += 15;
      else if (revenue >= 10000000) score += 12;
      else if (revenue >= 1000000) score += 8;
      else if (revenue >= 100000) score += 3;
    }

    // 2. BEHAVIORAL SCORING (0-25 points)
    // Email engagement
    if (lead.emailOpens > 0) score += Math.min(lead.emailOpens * 2, 8);
    if (lead.emailClicks > 0) score += Math.min(lead.emailClicks * 3, 10);

    // Website engagement
    if (lead.websiteVisits > 0) score += Math.min(lead.websiteVisits, 7);

    // Form submissions
    if (lead.formSubmissions > 0) score += Math.min(lead.formSubmissions * 2, 10);

    // 3. ENGAGEMENT SCORING (0-25 points)
    // Recent activity
    if (lead.lastActivityDate) {
      const daysSinceActivity =
        (new Date().getTime() - lead.lastActivityDate.getTime()) / (1000 * 60 * 60 * 24);

      if (daysSinceActivity <= 7) score += 25;
      else if (daysSinceActivity <= 14) score += 20;
      else if (daysSinceActivity <= 30) score += 15;
      else if (daysSinceActivity <= 90) score += 8;
      else if (daysSinceActivity <= 180) score += 3;
    }

    // 4. FIRMOGRAPHIC SCORING (0-25 points)
    // Industry match (configurable)
    const targetIndustries = ['Technology', 'Finance', 'Healthcare', 'Retail'];
    if (lead.industry && targetIndustries.includes(lead.industry)) {
      score += 10;
    }

    // Title match (decision maker)
    const decisionMakerTitles = ['CEO', 'CFO', 'CTO', 'Director', 'VP', 'President', 'Manager'];
    if (lead.title && decisionMakerTitles.some(t => lead.title?.includes(t))) {
      score += 15;
    }

    // Normalize to 0-100
    const normalizedScore = Math.min(score, 100);

    // Assign grade based on score
    const grade = this.getGradeFromScore(normalizedScore);

    // Update lead with new score and grade
    const updatedLead = await this.prisma.crmLead.update({
      where: { id: leadId },
      data: {
        leadScore: normalizedScore,
        leadGrade: grade,
      },
    });

    // Record scoring history
    await this.prisma.crmLeadScoringHistory.create({
      data: {
        leadId,
        previousScore: lead.leadScore,
        newScore: normalizedScore,
        reason: 'Auto-scoring from lead service',
        scoredAt: new Date(),
      },
    });

    return normalizedScore;
  }

  /**
   * Assign lead grade based on score
   */
  private getGradeFromScore(score: number): CrmLeadGrade | null {
    if (score >= 80) return CrmLeadGrade.A;
    if (score >= 60) return CrmLeadGrade.B;
    if (score >= 40) return CrmLeadGrade.C;
    if (score >= 20) return CrmLeadGrade.D;
    return null;
  }

  /**
   * Qualify a lead using BANT framework
   */
  async qualifyLead(tenantId: string, leadId: string): Promise<CrmQualificationStatus> {
    const lead = await this.findOne(tenantId, leadId);

    // BANT: Budget, Authority, Need, Timeline
    let qualifiedFactors = 0;

    // Budget: Has annual revenue >= 100k
    if (lead.annualRevenue && lead.annualRevenue.toNumber() >= 100000) {
      qualifiedFactors++;
    }

    // Authority: Has decision-maker title
    const decisionMakerTitles = ['CEO', 'CFO', 'CTO', 'Director', 'VP', 'President'];
    if (lead.title && decisionMakerTitles.some(t => lead.title?.includes(t))) {
      qualifiedFactors++;
    }

    // Need: Has engaged (activities > 0 or recent email opens/clicks)
    if (lead.emailOpens > 0 || lead.emailClicks > 0 || lead.websiteVisits > 3) {
      qualifiedFactors++;
    }

    // Timeline: Has recent activity (within 30 days)
    if (lead.lastActivityDate) {
      const daysSinceActivity =
        (new Date().getTime() - lead.lastActivityDate.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceActivity <= 30) {
        qualifiedFactors++;
      }
    }

    let status: CrmQualificationStatus;
    if (qualifiedFactors >= 3) {
      status = CrmQualificationStatus.QUALIFIED;
    } else if (qualifiedFactors >= 2) {
      status = CrmQualificationStatus.IN_PROGRESS;
    } else {
      status = CrmQualificationStatus.NEW;
    }

    await this.prisma.crmLead.update({
      where: { id: leadId },
      data: {
        qualificationStatus: status,
      },
    });

    return status;
  }

  /**
   * Assign lead to user
   */
  async assignLead(tenantId: string, leadId: string, userId: string): Promise<CrmLead> {
    const lead = await this.findOne(tenantId, leadId);

    return this.prisma.crmLead.update({
      where: { id: leadId },
      data: {
        leadOwnerUserId: userId,
        status: CrmLeadStatus.CONTACTED,
      },
    });
  }

  /**
   * Convert lead to customer
   */
  async convertLead(
    tenantId: string,
    leadId: string,
    dto: ConvertLeadDto
  ): Promise<{ lead: CrmLead; accountId?: string; contactId?: string; opportunityId?: string }> {
    const lead = await this.findOne(tenantId, leadId);

    // Wrap entire conversion process in a transaction for atomicity
    const result = await this.prisma.$transaction(async (tx) => {
      // Update lead status
      const convertedLead = await tx.crmLead.update({
        where: { id: leadId },
        data: {
          status: CrmLeadStatus.CONVERTED,
          isConverted: true,
          convertedDate: new Date(),
          convertedAccountId: dto.accountId,
          convertedContactId: dto.contactId,
          convertedOpportunityId: dto.opportunityId,
        },
      });

      // Create account if not provided
      let accountId = dto.accountId;
      if (!accountId && lead.company) {
        const account = await tx.crmAccount.create({
          data: {
            tenantId,
            accountNumber: `ACC-${lead.id.substring(0, 8).toUpperCase()}`,
            accountName: lead.company,
            accountType: 'PROSPECT',
            industry: lead.industry,
            numberOfEmployees: lead.numberOfEmployees,
            annualRevenue: lead.annualRevenue,
            billingCity: lead.city,
            billingState: lead.state,
            billingCountry: lead.country,
            phone: lead.phone,
            status: 'ACTIVE',
          },
        });
        accountId = account.id;

        // Update lead with new account
        await tx.crmLead.update({
          where: { id: leadId },
          data: {
            convertedAccountId: accountId,
          },
        });
      }

      // Create contact if not provided
      let contactId = dto.contactId;
      if (!contactId) {
        const contact = await tx.crmContact.create({
          data: {
            tenantId,
            accountId,
            firstName: lead.firstName,
            lastName: lead.lastName,
            title: lead.title,
            email: lead.email,
            phone: lead.phone,
            mailingCity: lead.city,
            mailingState: lead.state,
            mailingCountry: lead.country,
            status: 'ACTIVE',
          },
        });
        contactId = contact.id;

        // Update lead with new contact
        await tx.crmLead.update({
          where: { id: leadId },
          data: {
            convertedContactId: contactId,
          },
        });
      }

      return {
        lead: convertedLead,
        accountId,
        contactId,
        opportunityId: dto.opportunityId,
      };
    });

    return result;
  }

  /**
   * Track email open
   */
  async trackEmailOpen(tenantId: string, leadId: string): Promise<void> {
    const lead = await this.findOne(tenantId, leadId);

    await this.prisma.crmLead.update({
      where: { id: leadId },
      data: {
        emailOpens: lead.emailOpens + 1,
        lastActivityDate: new Date(),
      },
    });

    // Re-score lead
    await this.scoreLead(tenantId, leadId);
  }

  /**
   * Track email click
   */
  async trackEmailClick(tenantId: string, leadId: string): Promise<void> {
    const lead = await this.findOne(tenantId, leadId);

    await this.prisma.crmLead.update({
      where: { id: leadId },
      data: {
        emailClicks: lead.emailClicks + 1,
        lastActivityDate: new Date(),
      },
    });

    // Re-score lead
    await this.scoreLead(tenantId, leadId);
  }

  /**
   * Track website visit
   */
  async trackWebsiteVisit(tenantId: string, leadId: string): Promise<void> {
    const lead = await this.findOne(tenantId, leadId);

    await this.prisma.crmLead.update({
      where: { id: leadId },
      data: {
        websiteVisits: lead.websiteVisits + 1,
        lastActivityDate: new Date(),
      },
    });

    // Re-score lead
    await this.scoreLead(tenantId, leadId);
  }

  /**
   * Batch rescore all leads
   */
  async rescoreAllLeads(tenantId: string): Promise<void> {
    const leads = await this.prisma.crmLead.findMany({
      where: {
        tenantId,
        isConverted: false,
      },
    });

    for (const lead of leads) {
      await this.scoreLead(tenantId, lead.id);
    }
  }

  /**
   * Delete lead by ID with comprehensive cleanup
   */
  async delete(tenantId: string, id: string): Promise<void> {
    // Verify lead exists and belongs to tenant
    const lead = await this.prisma.crmLead.findFirst({
      where: { id, tenantId },
      include: {
        scoringHistory: true,
        interactions: true,
        activities: true,
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead not found: ${id}`);
    }

    // Prevent deletion if lead has been converted
    if (lead.isConverted) {
      throw new ConflictException(
        `Cannot delete a converted lead. The lead has already been converted to an account/contact/opportunity.`
      );
    }

    // Use transaction to ensure all related records are deleted atomically
    await this.prisma.$transaction(async (tx) => {
      // Delete scoring history
      if (lead.scoringHistory && lead.scoringHistory.length > 0) {
        await tx.crmLeadScoringHistory.deleteMany({
          where: { leadId: id },
        });
      }

      // Delete interactions
      if (lead.interactions && lead.interactions.length > 0) {
        await tx.crmInteraction.deleteMany({
          where: { leadId: id },
        });
      }

      // Delete activities
      if (lead.activities && lead.activities.length > 0) {
        await tx.crmActivity.deleteMany({
          where: { leadId: id },
        });
      }

      // Finally, delete the lead itself
      await tx.crmLead.delete({
        where: { id },
      });
    });
  }
}
