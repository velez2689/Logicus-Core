// @ts-nocheck
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class TaxCalculatorService {
  constructor(private prisma: PrismaService) {}

  /**
   * Calculate tax for an amount based on jurisdiction and applicable tax rates
   */
  async calculateTax(
    tenantId: string,
    amount: Decimal | number,
    country: string,
    state?: string,
    city?: string,
  ): Promise<{
    amount: Decimal;
    taxAmount: Decimal;
    taxRate: Decimal;
    totalAmount: Decimal;
  }> {
    const decimalAmount = amount instanceof Decimal ? amount : new Decimal(amount);

    // Find applicable tax rates for jurisdiction
    const taxJurisdictions = await this.prisma.taxJurisdiction.findMany({
      where: {
        tenantId,
        country,
        state: state || null,
        city: city || null,
        isActive: true,
      },
      include: {
        taxRate: {
          where: {
            isActive: true,
          },
        },
      },
      orderBy: [
        { city: 'desc' }, // Most specific first (city > state > country)
        { state: 'desc' },
      ],
    });

    if (taxJurisdictions.length === 0) {
      // No tax applies
      return {
        amount: decimalAmount,
        taxAmount: new Decimal(0),
        taxRate: new Decimal(0),
        totalAmount: decimalAmount,
      };
    }

    // Use the most specific jurisdiction's tax rate
    const jurisdiction = taxJurisdictions[0];
    const taxRate = new Decimal(jurisdiction.taxRate.rate);
    const taxAmount = decimalAmount.times(taxRate).dividedBy(100);
    const totalAmount = decimalAmount.plus(taxAmount);

    return {
      amount: decimalAmount,
      taxAmount: taxAmount.decimalPlaces(2),
      taxRate,
      totalAmount: totalAmount.decimalPlaces(2),
    };
  }

  /**
   * Batch calculate tax for multiple items
   */
  async batchCalculateTax(
    tenantId: string,
    items: Array<{
      amount: number;
      country: string;
      state?: string;
      city?: string;
    }>,
  ): Promise<
    Array<{
      amount: Decimal;
      taxAmount: Decimal;
      taxRate: Decimal;
      totalAmount: Decimal;
    }>
  > {
    return Promise.all(
      items.map((item) =>
        this.calculateTax(tenantId, item.amount, item.country, item.state, item.city),
      ),
    );
  }

  /**
   * Get all tax rates for a tenant
   */
  async getTaxRates(tenantId: string) {
    return this.prisma.taxRate.findMany({
      where: {
        tenantId,
        isActive: true,
      },
      include: {
        jurisdictions: {
          where: {
            isActive: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  /**
   * Create or update a tax rate
   */
  async setTaxRate(
    tenantId: string,
    code: string,
    name: string,
    rate: number,
    applicableFrom: Date,
    description?: string,
  ) {
    if (rate < 0 || rate > 100) {
      throw new BadRequestException('Tax rate must be between 0 and 100');
    }

    const existing = await this.prisma.taxRate.findFirst({
      where: {
        tenantId,
        code,
      },
    });

    if (existing) {
      return this.prisma.taxRate.update({
        where: { id: existing.id },
        data: {
          name,
          rate: new Decimal(rate),
          description,
          applicableFrom,
        },
      });
    } else {
      return this.prisma.taxRate.create({
        data: {
          tenantId,
          code,
          name,
          rate: new Decimal(rate),
          description,
          applicableFrom,
        },
      });
    }
  }

  /**
   * Add tax jurisdiction
   */
  async addTaxJurisdiction(
    tenantId: string,
    taxRateCode: string,
    country: string,
    state?: string,
    city?: string,
  ) {
    const taxRate = await this.prisma.taxRate.findFirst({
      where: {
        tenantId,
        code: taxRateCode,
      },
    });

    if (!taxRate) {
      throw new BadRequestException(`Tax rate not found: ${taxRateCode}`);
    }

    return this.prisma.taxJurisdiction.create({
      data: {
        tenantId,
        taxRateId: taxRate.id,
        country,
        state,
        city,
      },
    });
  }

  /**
   * Get applicable tax rate for jurisdiction
   */
  async getApplicableTaxRate(
    tenantId: string,
    country: string,
    state?: string,
    city?: string,
  ): Promise<Decimal | null> {
    const jurisdiction = await this.prisma.taxJurisdiction.findFirst({
      where: {
        tenantId,
        country,
        state: state || null,
        city: city || null,
        isActive: true,
      },
      include: {
        taxRate: {
          where: { isActive: true },
        },
      },
      orderBy: [{ city: 'desc' }, { state: 'desc' }],
    });

    return jurisdiction?.taxRate?.rate || null;
  }

  /**
   * Apply tax rate to invoice line items
   */
  async applyTaxRatesToInvoice(
    tenantId: string,
    items: Array<{
      amount: Decimal;
      quantity: Decimal;
      unitPrice: Decimal;
      taxRate: Decimal;
    }>,
  ): Promise<
    Array<{
      amount: Decimal;
      taxAmount: Decimal;
      totalAmount: Decimal;
    }>
  > {
    return items.map((item) => {
      const taxAmount = item.amount.times(item.taxRate).dividedBy(100);
      const totalAmount = item.amount.plus(taxAmount);

      return {
        amount: item.amount,
        taxAmount: taxAmount.decimalPlaces(2),
        totalAmount: totalAmount.decimalPlaces(2),
      };
    });
  }

  /**
   * Calculate total tax for invoice
   */
  calculateInvoiceTax(items: Array<{ amount: Decimal; taxRate: Decimal }>): Decimal {
    return items.reduce((total, item) => {
      const taxAmount = item.amount.times(item.taxRate).dividedBy(100);
      return total.plus(taxAmount);
    }, new Decimal(0));
  }

  /**
   * Deactivate tax rate (soft delete)
   */
  async deactivateTaxRate(tenantId: string, taxRateCode: string) {
    const taxRate = await this.prisma.taxRate.findFirst({
      where: {
        tenantId,
        code: taxRateCode,
      },
    });

    if (!taxRate) {
      throw new BadRequestException(`Tax rate not found: ${taxRateCode}`);
    }

    return this.prisma.taxRate.update({
      where: { id: taxRate.id },
      data: {
        isActive: false,
      },
    });
  }

  /**
   * Get tax audit trail (for compliance)
   */
  async getTaxAuditTrail(
    tenantId: string,
    startDate: Date,
    endDate: Date,
  ) {
    // This would be implemented with audit logging
    // For now, return summary of taxed invoices
    const invoices = await this.prisma.invoice.findMany({
      where: {
        tenantId,
        invoiceDate: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        id: true,
        invoiceNumber: true,
        invoiceDate: true,
        totalAmount: true,
        taxAmount: true,
      },
      orderBy: {
        invoiceDate: 'asc',
      },
    });

    const totalRevenue = invoices.reduce(
      (sum, inv) => sum.plus(inv.totalAmount),
      new Decimal(0),
    );
    const totalTaxCollected = invoices.reduce(
      (sum, inv) => sum.plus(inv.taxAmount),
      new Decimal(0),
    );

    return {
      period: {
        startDate,
        endDate,
      },
      invoiceCount: invoices.length,
      totalRevenue: totalRevenue.decimalPlaces(2),
      totalTaxCollected: totalTaxCollected.decimalPlaces(2),
      effectiveTaxRate: totalRevenue.greaterThan(0)
        ? totalTaxCollected.dividedBy(totalRevenue).times(100).decimalPlaces(2)
        : new Decimal(0),
      invoices,
    };
  }
}
