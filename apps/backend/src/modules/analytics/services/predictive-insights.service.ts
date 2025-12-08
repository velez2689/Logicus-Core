import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class PredictiveInsightsService {
  constructor(private prisma: PrismaService) {}

  async getChurnRiskAnalysis(tenantId: string) {
    const customers = await this.prisma.customer.findMany({
      where: { tenantId },
      include: {
        invoices: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const highRisk = customers.filter(c => {
      const lastInvoice = c.invoices[0];
      return !lastInvoice || new Date(lastInvoice.createdAt) < sixMonthsAgo;
    }).length;

    const mediumRisk = customers.filter(c => {
      const lastInvoice = c.invoices[0];
      return lastInvoice && new Date(lastInvoice.createdAt) < threeMonthsAgo && new Date(lastInvoice.createdAt) >= sixMonthsAgo;
    }).length;

    return {
      totalCustomers: customers.length,
      highRiskChurn: highRisk,
      mediumRiskChurn: mediumRisk,
      lowRiskChurn: customers.length - highRisk - mediumRisk,
      estimatedChurnRate: customers.length > 0 ? ((highRisk + mediumRisk) / customers.length) * 100 : 0,
    };
  }

  async getUpsellOpportunities(tenantId: string) {
    const customers = await this.prisma.customer.findMany({
      where: { tenantId },
      include: {
        invoices: {
          where: { status: { in: ['paid', 'sent'] } },
        },
      },
    });

    const opportunities = customers
      .map(customer => {
        const totalSpend = customer.invoices.reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0);
        const avgSpend = customer.invoices.length > 0 ? totalSpend / customer.invoices.length : 0;

        return {
          customerId: customer.id,
          customerName: customer.name,
          currentLTV: totalSpend,
          invoiceCount: customer.invoices.length,
          avgInvoiceValue: avgSpend,
          upsellPotential: avgSpend > 0 && avgSpend < 5000 ? 'High' : avgSpend >= 5000 && avgSpend < 15000 ? 'Medium' : 'Low',
        };
      })
      .filter(opp => opp.upsellPotential === 'High' || opp.upsellPotential === 'Medium')
      .sort((a, b) => b.currentLTV - a.currentLTV);

    return opportunities.slice(0, 20);
  }

  async getRevenueForcast(tenantId: string, monthsAhead: number = 6) {
    const invoices = await this.prisma.invoice.findMany({
      where: { tenantId, status: { in: ['paid', 'sent'] } },
    });

    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const recentInvoices = invoices.filter(inv => new Date(inv.createdAt) > threeMonthsAgo);
    const avgMonthlyRevenue = recentInvoices.reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0) / 3;

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const sixMonthRevenue = invoices
      .filter(inv => new Date(inv.createdAt) > sixMonthsAgo)
      .reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0);

    const threeMonthRevenue = invoices
      .filter(inv => new Date(inv.createdAt) > threeMonthsAgo)
      .reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0);

    const growthRate = sixMonthRevenue > 0 ? ((threeMonthRevenue - (sixMonthRevenue - threeMonthRevenue)) / (sixMonthRevenue - threeMonthRevenue)) * 100 : 0;

    const forecast = [];
    for (let i = 1; i <= monthsAhead; i++) {
      const projectedRevenue = avgMonthlyRevenue * (1 + growthRate / 100) ** i;
      forecast.push({
        month: i,
        projectedRevenue: Math.round(projectedRevenue * 100) / 100,
      });
    }

    return {
      historicalAvgMonthly: Math.round(avgMonthlyRevenue * 100) / 100,
      estimatedGrowthRate: Math.round(growthRate * 100) / 100,
      forecast,
    };
  }

  async getGrowthMetrics(tenantId: string) {
    const [customers, invoices, opportunities] = await Promise.all([
      this.prisma.customer.findMany({ where: { tenantId } }),
      this.prisma.invoice.findMany({ where: { tenantId } }),
      this.prisma.crmOpportunity.findMany({ where: { tenantId } }),
    ]);

    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    const customersLastMonth = customers.filter(c => new Date(c.createdAt) > lastMonth).length;
    const revenueLastMonth = invoices
      .filter(inv => new Date(inv.createdAt) > lastMonth && inv.status === 'paid')
      .reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0);

    const pipelineValue = opportunities
      .filter(opp => opp.status !== 'LOST' && opp.status !== 'WON')
      .reduce((sum, opp) => sum + opp.amount.toNumber(), 0);

    return {
      monthlyCustomerGrowth: customersLastMonth,
      monthlyRevenueGrowth: Math.round(revenueLastMonth * 100) / 100,
      activePipelineValue: Math.round(pipelineValue * 100) / 100,
      totalOpportunities: opportunities.length,
      winningOpportunitiesValue: opportunities
        .filter(opp => opp.status === 'WON')
        .reduce((sum, opp) => sum + opp.amount.toNumber(), 0),
    };
  }

  async getPredictiveMetrics(tenantId: string) {
    const [churnAnalysis, opportunities, forecast, growth] = await Promise.all([
      this.getChurnRiskAnalysis(tenantId),
      this.getUpsellOpportunities(tenantId),
      this.getRevenueForcast(tenantId, 3),
      this.getGrowthMetrics(tenantId),
    ]);

    return {
      churnRisk: churnAnalysis,
      upsellOpportunities: opportunities.length,
      projectedRevenue: forecast.forecast[2]?.projectedRevenue || 0,
      growthMetrics: growth,
    };
  }
}
