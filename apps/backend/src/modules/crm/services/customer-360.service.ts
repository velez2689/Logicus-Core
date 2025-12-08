// @ts-nocheck
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';

export interface Customer360View {
  account: any;
  contacts: any[];
  opportunities: any[];
  activities: any[];
  interactions: any[];
  documents: any[];
  tasks: any[];
  invoices: any[];
  insights: {
    relationshipScore: number;
    healthScore: number;
    churnProbability: number;
    lifetimeValue: number;
    engagementMetrics: any;
  };
}

@Injectable()
export class Customer360Service {
  constructor(private prisma: PrismaService) {}

  /**
   * Get complete 360° view of a customer
   */
  async getCustomer360(tenantId: string, accountId: string): Promise<Customer360View> {
    // Validate account
    const account = await this.prisma.crmAccount.findFirst({
      where: { id: accountId, tenantId },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    // Fetch all related data in parallel
    const [contacts, opportunities, activities, interactions, documents, tasks, invoices] = await Promise.all([
      this.getAccountContacts(tenantId, accountId),
      this.getAccountOpportunities(tenantId, accountId),
      this.getAccountActivities(tenantId, accountId),
      this.getAccountInteractions(tenantId, accountId),
      this.getAccountDocuments(tenantId, accountId),
      this.getAccountTasks(tenantId, accountId),
      this.getAccountInvoices(tenantId, accountId),
    ]);

    // Get insights
    const insights = await this.getRelationshipInsights(tenantId, accountId);

    return {
      account,
      contacts,
      opportunities,
      activities,
      interactions,
      documents,
      tasks,
      invoices,
      insights,
    };
  }

  /**
   * Get account contacts
   */
  private async getAccountContacts(tenantId: string, accountId: string): Promise<any[]> {
    return this.prisma.crmContact.findMany({
      where: { tenantId, accountId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    });
  }

  /**
   * Get account opportunities
   */
  private async getAccountOpportunities(tenantId: string, accountId: string): Promise<any[]> {
    return this.prisma.crmOpportunity.findMany({
      where: { tenantId, accountId },
      include: { pipelineStage: true },
      orderBy: { closeDate: 'asc' },
    });
  }

  /**
   * Get account activities
   */
  private async getAccountActivities(tenantId: string, accountId: string): Promise<any[]> {
    return this.prisma.crmActivity.findMany({
      where: { tenantId, accountId },
      orderBy: { activityDate: 'desc' },
      take: 20,
    });
  }

  /**
   * Get account interactions
   */
  private async getAccountInteractions(tenantId: string, accountId: string): Promise<any[]> {
    return this.prisma.crmInteraction.findMany({
      where: { tenantId, accountId },
      orderBy: { interactionDate: 'desc' },
      take: 20,
    });
  }

  /**
   * Get account documents
   */
  private async getAccountDocuments(tenantId: string, accountId: string): Promise<any[]> {
    return this.prisma.crmDocument.findMany({
      where: { tenantId, accountId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get account tasks
   */
  private async getAccountTasks(tenantId: string, accountId: string): Promise<any[]> {
    return this.prisma.crmTask.findMany({
      where: { tenantId, accountId, status: { not: 'COMPLETED' } },
      orderBy: { dueDate: 'asc' },
    });
  }

  /**
   * Get account invoices
   */
  private async getAccountInvoices(tenantId: string, accountId: string): Promise<any[]> {
    return this.prisma.invoice.findMany({
      where: { tenantId, customerId: accountId },
      orderBy: { invoiceDate: 'desc' },
      take: 10,
    });
  }

  /**
   * Get relationship insights
   */
  private async getRelationshipInsights(tenantId: string, accountId: string): Promise<any> {
    const account = await this.prisma.crmAccount.findFirst({
      where: { id: accountId, tenantId },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    // Get metrics
    const relationshipScore = account.relationshipScore?.toNumber() || 0;
    const healthScore = account.healthScore?.toNumber() || 0;
    const churnProbability = account.churnProbability?.toNumber() || 0;
    const lifetimeValue = account.lifetimeValue?.toNumber() || 0;

    // Get engagement metrics
    const engagementMetrics = await this.getEngagementMetrics(tenantId, accountId);

    // Get revenue metrics
    const revenueHistory = await this.getRevenueHistory(tenantId, accountId);

    // Get opportunity metrics
    const opportunityMetrics = await this.getOpportunityMetrics(tenantId, accountId);

    return {
      relationshipScore: Math.round(relationshipScore),
      healthScore: Math.round(healthScore),
      churnProbability: Math.round(churnProbability),
      lifetimeValue: Math.round(lifetimeValue),
      engagementMetrics,
      revenueHistory,
      opportunityMetrics,
      customerSince: account.customerSince,
      lastContactDate: account.lastContactDate,
    };
  }

  /**
   * Get engagement metrics
   */
  private async getEngagementMetrics(tenantId: string, accountId: string): Promise<any> {
    const activities = await this.prisma.crmActivity.findMany({
      where: { tenantId, accountId },
    });

    const interactions = await this.prisma.crmInteraction.findMany({
      where: { tenantId, accountId },
    });

    const activityTypeCount: any = {};
    for (const activity of activities) {
      activityTypeCount[activity.activityType] = (activityTypeCount[activity.activityType] || 0) + 1;
    }

    const thisMonthActivities = activities.filter(a => {
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      return a.activityDate >= monthAgo;
    }).length;

    const thisMonthInteractions = interactions.filter(i => {
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      return i.interactionDate >= monthAgo;
    }).length;

    return {
      totalActivities: activities.length,
      totalInteractions: interactions.length,
      thisMonthActivities,
      thisMonthInteractions,
      activityTypeBreakdown: activityTypeCount,
      engagementTrend: thisMonthActivities + thisMonthInteractions > 0 ? 'Active' : 'Inactive',
    };
  }

  /**
   * Get revenue history
   */
  private async getRevenueHistory(tenantId: string, accountId: string): Promise<any> {
    const invoices = await this.prisma.invoice.findMany({
      where: { tenantId, customerId: accountId },
      orderBy: { invoiceDate: 'asc' },
    });

    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0);
    const paidRevenue = invoices
      .filter(inv => inv.status === 'PAID')
      .reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0);

    // Calculate monthly revenue trend
    const monthlyRevenue: any = {};
    for (const invoice of invoices) {
      const month = invoice.invoiceDate.toISOString().substring(0, 7); // YYYY-MM
      monthlyRevenue[month] = (monthlyRevenue[month] || 0) + invoice.totalAmount.toNumber();
    }

    return {
      totalRevenue: Math.round(totalRevenue),
      paidRevenue: Math.round(paidRevenue),
      unpaidRevenue: Math.round(totalRevenue - paidRevenue),
      invoiceCount: invoices.length,
      averageInvoiceValue: invoices.length > 0 ? Math.round(totalRevenue / invoices.length) : 0,
      monthlyRevenue,
      paymentHealth: paidRevenue / totalRevenue > 0.9 ? 'Excellent' : paidRevenue / totalRevenue > 0.7 ? 'Good' : 'At Risk',
    };
  }

  /**
   * Get opportunity metrics
   */
  private async getOpportunityMetrics(tenantId: string, accountId: string): Promise<any> {
    const opportunities = await this.prisma.crmOpportunity.findMany({
      where: { tenantId, accountId },
    });

    const openOpportunities = opportunities.filter(o => o.status === 'OPEN');
    const wonOpportunities = opportunities.filter(o => o.status === 'WON');
    const lostOpportunities = opportunities.filter(o => o.status === 'LOST');

    const openValue = openOpportunities.reduce(
      (sum, opp) => sum + (opp.expectedRevenue?.toNumber() || 0),
      0
    );

    const wonValue = wonOpportunities.reduce((sum, opp) => sum + opp.amount.toNumber(), 0);

    return {
      totalOpportunities: opportunities.length,
      openOpportunities: openOpportunities.length,
      wonOpportunities: wonOpportunities.length,
      lostOpportunities: lostOpportunities.length,
      openPipelineValue: Math.round(openValue),
      wonValue: Math.round(wonValue),
      winRate: opportunities.length > 0 ? Math.round((wonOpportunities.length / opportunities.length) * 100) : 0,
      averageDealSize: opportunities.length > 0 ? Math.round(wonValue / wonOpportunities.length || 0) : 0,
    };
  }

  /**
   * Get account summary
   */
  async getAccountSummary(tenantId: string, accountId: string): Promise<any> {
    const account = await this.prisma.crmAccount.findFirst({
      where: { id: accountId, tenantId },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    return {
      id: account.id,
      accountNumber: account.accountNumber,
      accountName: account.accountName,
      accountType: account.accountType,
      status: account.status,
      industry: account.industry,
      website: account.website,
      phone: account.phone,
      billingAddress: account.billingAddress,
      billingCity: account.billingCity,
      billingState: account.billingState,
      billingCountry: account.billingCountry,
      numberOfEmployees: account.numberOfEmployees,
      annualRevenue: account.annualRevenue?.toNumber(),
      accountOwnerUserId: account.accountOwnerUserId,
      customerSince: account.customerSince,
      lastContactDate: account.lastContactDate,
    };
  }

  /**
   * Get health score details
   */
  async getHealthScore(tenantId: string, accountId: string): Promise<any> {
    const account = await this.prisma.crmAccount.findFirst({
      where: { id: accountId, tenantId },
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    const healthScore = account.healthScore?.toNumber() || 0;
    const relationshipScore = account.relationshipScore?.toNumber() || 0;
    const churnProbability = account.churnProbability?.toNumber() || 0;

    let healthStatus = 'Excellent';
    if (healthScore >= 80) healthStatus = 'Excellent';
    else if (healthScore >= 60) healthStatus = 'Good';
    else if (healthScore >= 40) healthStatus = 'Fair';
    else healthStatus = 'At Risk';

    return {
      overallHealthScore: Math.round(healthScore),
      healthStatus,
      relationshipScore: Math.round(relationshipScore),
      churnProbability: Math.round(churnProbability),
      factors: {
        relationship: {
          score: Math.round(relationshipScore),
          weight: 40,
        },
        antiChurn: {
          score: 100 - Math.round(churnProbability),
          weight: 40,
        },
        clv: {
          score: Math.min((account.lifetimeValue?.toNumber() || 0) / 1000, 100),
          weight: 20,
        },
      },
      recommendations: this.getHealthRecommendations(healthScore, churnProbability),
    };
  }

  /**
   * Get health recommendations based on scores
   */
  private getHealthRecommendations(healthScore: number, churnProbability: number): string[] {
    const recommendations: string[] = [];

    if (healthScore < 40) {
      recommendations.push('Schedule immediate business review');
      recommendations.push('Increase engagement frequency');
      recommendations.push('Review contract terms');
    } else if (healthScore < 60) {
      recommendations.push('Plan quarterly business reviews');
      recommendations.push('Identify expansion opportunities');
    }

    if (churnProbability > 70) {
      recommendations.push('Contact account owner immediately');
      recommendations.push('Prepare retention strategy');
    } else if (churnProbability > 40) {
      recommendations.push('Monitor account activity closely');
      recommendations.push('Schedule customer check-in');
    }

    if (recommendations.length === 0) {
      recommendations.push('Continue current engagement strategy');
      recommendations.push('Look for expansion opportunities');
    }

    return recommendations;
  }
}
