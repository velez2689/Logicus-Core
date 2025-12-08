import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class RevenueAnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getRevenueOverview(tenantId: string, monthsBack: number = 12) {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - monthsBack);

    const invoices = await this.prisma.invoice.findMany({
      where: {
        tenantId,
        createdAt: { gte: startDate },
        status: { in: ['paid', 'sent'] },
      },
      include: {
        customer: true,
        lineItems: true,
      },
    });

    const totalRevenue = invoices.reduce((sum, inv) => sum.plus(inv.totalAmount), new Decimal(0));
    const paidRevenue = invoices
      .filter(inv => inv.status === 'paid')
      .reduce((sum, inv) => sum.plus(inv.totalAmount), new Decimal(0));
    const pendingRevenue = invoices
      .filter(inv => inv.status === 'sent')
      .reduce((sum, inv) => sum.plus(inv.totalAmount), new Decimal(0));

    return {
      totalRevenue: totalRevenue.toNumber(),
      paidRevenue: paidRevenue.toNumber(),
      pendingRevenue: pendingRevenue.toNumber(),
      invoiceCount: invoices.length,
      averageInvoiceValue: (totalRevenue.dividedBy(invoices.length || 1)).toNumber(),
    };
  }

  async getMonthlyRevenueTrend(tenantId: string, monthsBack: number = 12) {
    const invoices = await this.prisma.invoice.findMany({
      where: {
        tenantId,
        status: { in: ['paid', 'sent'] },
      },
    });

    const monthlyData: Record<string, { month: string; revenue: number; invoices: number }> = {};

    invoices.forEach(invoice => {
      const monthKey = new Date(invoice.createdAt).toISOString().slice(0, 7);
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { month: monthKey, revenue: 0, invoices: 0 };
      }
      monthlyData[monthKey].revenue += invoice.totalAmount.toNumber();
      monthlyData[monthKey].invoices += 1;
    });

    return Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));
  }

  async getTopCustomersByRevenue(tenantId: string, limit: number = 10) {
    const customers = await this.prisma.customer.findMany({
      where: { tenantId },
      include: {
        invoices: {
          where: { status: { in: ['paid', 'sent'] } },
        },
      },
    });

    const customerRevenue = customers
      .map(customer => ({
        customerId: customer.id,
        customerName: customer.name,
        totalRevenue: customer.invoices.reduce((sum, inv) => sum + inv.totalAmount.toNumber(), 0),
        invoiceCount: customer.invoices.length,
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, limit);

    return customerRevenue;
  }

  async getRevenueByProductCategory(tenantId: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: { tenantId, status: { in: ['paid', 'sent'] } },
      include: {
        lineItems: true,
      },
    });

    const categoryRevenue: Record<string, { category: string; revenue: number; quantity: number }> = {};

    invoices.forEach(invoice => {
      invoice.lineItems.forEach(item => {
        const category = item.description.split(' ')[0] || 'Other';
        if (!categoryRevenue[category]) {
          categoryRevenue[category] = { category, revenue: 0, quantity: 0 };
        }
        categoryRevenue[category].revenue += item.amount.toNumber();
        categoryRevenue[category].quantity += item.quantity.toNumber();
      });
    });

    return Object.values(categoryRevenue).sort((a, b) => b.revenue - a.revenue);
  }
}
