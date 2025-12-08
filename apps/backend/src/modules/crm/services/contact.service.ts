// @ts-nocheck
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CrmContact, CrmContactStatus, Prisma } from '@prisma/client';

export interface CreateContactDto {
  accountId?: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  salutation?: string;
  title?: string;
  department?: string;
  email?: string;
  emailSecondary?: string;
  phone?: string;
  phoneMobile?: string;
  phoneWork?: string;
  mailingAddress?: string;
  mailingCity?: string;
  mailingState?: string;
  mailingCountry?: string;
  mailingPostalCode?: string;
  linkedInUrl?: string;
  twitterHandle?: string;
  skypeId?: string;
  contactOwnerUserId?: string;
  reportingToContactId?: string;
  isPrimary?: boolean;
  emailOptOut?: boolean;
  smsOptOut?: boolean;
  phoneOptOut?: boolean;
  preferredContactMethod?: string;
  description?: string;
  tags?: string[];
}

export interface UpdateContactDto {
  firstName?: string;
  lastName?: string;
  title?: string;
  department?: string;
  email?: string;
  phone?: string;
  phoneMobile?: string;
  linkedInUrl?: string;
  contactOwnerUserId?: string;
  isPrimary?: boolean;
  emailOptOut?: boolean;
  preferredContactMethod?: string;
  description?: string;
  tags?: string[];
}

@Injectable()
export class ContactService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new contact
   */
  async create(tenantId: string, dto: CreateContactDto): Promise<CrmContact> {
    // Validate account if provided
    if (dto.accountId) {
      const account = await this.prisma.crmAccount.findFirst({
        where: { id: dto.accountId, tenantId },
      });

      if (!account) {
        throw new NotFoundException(`Account not found: ${dto.accountId}`);
      }
    }

    // Validate reporting-to contact if provided
    if (dto.reportingToContactId) {
      const reportingTo = await this.prisma.crmContact.findFirst({
        where: { id: dto.reportingToContactId, tenantId },
      });

      if (!reportingTo) {
        throw new NotFoundException(`Contact not found: ${dto.reportingToContactId}`);
      }
    }

    const contact = await this.prisma.crmContact.create({
      data: {
        tenantId,
        accountId: dto.accountId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        middleName: dto.middleName,
        salutation: dto.salutation,
        title: dto.title,
        department: dto.department,
        email: dto.email,
        emailSecondary: dto.emailSecondary,
        phone: dto.phone,
        phoneMobile: dto.phoneMobile,
        phoneWork: dto.phoneWork,
        mailingAddress: dto.mailingAddress,
        mailingCity: dto.mailingCity,
        mailingState: dto.mailingState,
        mailingCountry: dto.mailingCountry,
        mailingPostalCode: dto.mailingPostalCode,
        linkedInUrl: dto.linkedInUrl,
        twitterHandle: dto.twitterHandle,
        skypeId: dto.skypeId,
        contactOwnerUserId: dto.contactOwnerUserId,
        reportingToContactId: dto.reportingToContactId,
        isPrimary: dto.isPrimary || false,
        emailOptOut: dto.emailOptOut || false,
        smsOptOut: dto.smsOptOut || false,
        phoneOptOut: dto.phoneOptOut || false,
        preferredContactMethod: dto.preferredContactMethod,
        status: CrmContactStatus.ACTIVE,
        description: dto.description,
        tags: dto.tags || [],
      },
    });

    // If this is a primary contact, unset others in the account
    if (dto.isPrimary && dto.accountId) {
      await this.prisma.crmContact.updateMany({
        where: {
          accountId: dto.accountId,
          id: { not: contact.id },
          status: CrmContactStatus.ACTIVE,
        },
        data: {
          isPrimary: false,
        },
      });
    }

    return contact;
  }

  /**
   * Get contact by ID
   */
  async findOne(tenantId: string, id: string): Promise<CrmContact> {
    const contact = await this.prisma.crmContact.findFirst({
      where: { id, tenantId },
    });

    if (!contact) {
      throw new NotFoundException(`Contact not found: ${id}`);
    }

    return contact;
  }

  /**
   * Get all contacts with filtering
   */
  async findAll(
    tenantId: string,
    filters?: {
      accountId?: string;
      contactOwnerUserId?: string;
      status?: CrmContactStatus;
      search?: string;
      skip?: number;
      take?: number;
    }
  ) {
    const skip = filters?.skip || 0;
    const take = filters?.take || 20;

    const where: Prisma.CrmContactWhereInput = {
      tenantId,
      ...(filters?.accountId && { accountId: filters.accountId }),
      ...(filters?.contactOwnerUserId && { contactOwnerUserId: filters.contactOwnerUserId }),
      ...(filters?.status && { status: filters.status }),
      ...(filters?.search && {
        OR: [
          { firstName: { contains: filters.search, mode: 'insensitive' } },
          { lastName: { contains: filters.search, mode: 'insensitive' } },
          { email: { contains: filters.search, mode: 'insensitive' } },
          { title: { contains: filters.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [contacts, total] = await Promise.all([
      this.prisma.crmContact.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.crmContact.count({ where }),
    ]);

    return {
      data: contacts,
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Update contact
   */
  async update(tenantId: string, id: string, dto: UpdateContactDto): Promise<CrmContact> {
    const contact = await this.findOne(tenantId, id);

    const updated = await this.prisma.crmContact.update({
      where: { id },
      data: {
        firstName: dto.firstName ?? contact.firstName,
        lastName: dto.lastName ?? contact.lastName,
        title: dto.title ?? contact.title,
        department: dto.department ?? contact.department,
        email: dto.email ?? contact.email,
        phone: dto.phone ?? contact.phone,
        phoneMobile: dto.phoneMobile ?? contact.phoneMobile,
        linkedInUrl: dto.linkedInUrl ?? contact.linkedInUrl,
        contactOwnerUserId: dto.contactOwnerUserId ?? contact.contactOwnerUserId,
        emailOptOut: dto.emailOptOut ?? contact.emailOptOut,
        preferredContactMethod: dto.preferredContactMethod ?? contact.preferredContactMethod,
        description: dto.description ?? contact.description,
        tags: dto.tags ?? contact.tags,
        updatedAt: new Date(),
      },
    });

    // Handle primary contact change
    if (dto.isPrimary && contact.accountId) {
      await this.prisma.crmContact.updateMany({
        where: {
          accountId: contact.accountId,
          id: { not: id },
          status: CrmContactStatus.ACTIVE,
        },
        data: {
          isPrimary: false,
        },
      });

      await this.prisma.crmContact.update({
        where: { id },
        data: { isPrimary: true },
      });
    }

    return updated;
  }

  /**
   * Get contact hierarchy (reports, subordinates)
   */
  async getHierarchy(tenantId: string, contactId: string): Promise<any> {
    const contact = await this.findOne(tenantId, contactId);

    const subordinates = await this.prisma.crmContact.findMany({
      where: {
        tenantId,
        reportingToContactId: contactId,
        status: CrmContactStatus.ACTIVE,
      },
    });

    return {
      contact,
      subordinates,
      reportingTo: contact.reportingToContactId ? await this.findOne(tenantId, contact.reportingToContactId) : null,
    };
  }

  /**
   * Get all contacts for an account
   */
  async getAccountContacts(tenantId: string, accountId: string): Promise<CrmContact[]> {
    // Validate account exists
    const account = await this.prisma.crmAccount.findFirst({
      where: { id: accountId, tenantId },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    return this.prisma.crmContact.findMany({
      where: {
        tenantId,
        accountId,
        status: CrmContactStatus.ACTIVE,
      },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    });
  }

  /**
   * Set as primary contact for account
   */
  async setPrimaryContact(tenantId: string, contactId: string): Promise<CrmContact> {
    const contact = await this.findOne(tenantId, contactId);

    if (!contact.accountId) {
      throw new BadRequestException('Contact must be associated with an account');
    }

    // Unset other primary contacts
    await this.prisma.crmContact.updateMany({
      where: {
        accountId: contact.accountId,
        id: { not: contactId },
        status: CrmContactStatus.ACTIVE,
      },
      data: {
        isPrimary: false,
      },
    });

    return this.prisma.crmContact.update({
      where: { id: contactId },
      data: {
        isPrimary: true,
      },
    });
  }

  /**
   * Deactivate contact
   */
  async deactivate(tenantId: string, contactId: string): Promise<CrmContact> {
    const contact = await this.findOne(tenantId, contactId);

    return this.prisma.crmContact.update({
      where: { id: contactId },
      data: {
        status: CrmContactStatus.INACTIVE,
      },
    });
  }

  /**
   * Update last contact date
   */
  async updateLastContactDate(tenantId: string, contactId: string): Promise<void> {
    await this.prisma.crmContact.update({
      where: { id: contactId },
      data: {
        lastContactDate: new Date(),
      },
    });
  }

  /**
   * Calculate relationship score based on interactions
   */
  async calculateRelationshipScore(tenantId: string, contactId: string): Promise<number> {
    const contact = await this.findOne(tenantId, contactId);

    // Get activities for this contact
    const activities = await this.prisma.crmActivity.findMany({
      where: {
        tenantId,
        contactId,
      },
      orderBy: { activityDate: 'desc' },
      take: 50,
    });

    if (activities.length === 0) {
      return 0;
    }

    let score = 0;
    const activityTypeScores = {
      CALL: 10,
      EMAIL: 5,
      MEETING: 15,
      DEMO: 20,
      PRESENTATION: 20,
      NOTE: 2,
      OTHER: 5,
    };

    for (const activity of activities) {
      const baseScore = activityTypeScores[activity.activityType] || 0;
      const daysSinceActivity =
        (new Date().getTime() - activity.activityDate.getTime()) / (1000 * 60 * 60 * 24);

      let multiplier = 1;
      if (daysSinceActivity <= 7) multiplier = 2;
      else if (daysSinceActivity <= 30) multiplier = 1.5;
      else if (daysSinceActivity <= 90) multiplier = 1;
      else multiplier = 0.5;

      score += baseScore * multiplier;
    }

    const normalizedScore = Math.min((score / activities.length) * 5, 100);
    return Math.round(normalizedScore);
  }
}
