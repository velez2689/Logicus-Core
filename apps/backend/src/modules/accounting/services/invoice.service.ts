import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

export interface CreateInvoiceDto {
  customerId: string;
  invoiceDate: Date;
  dueDate?: Date;
  lineItems: {
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate?: number;
  }[];
  notes?: string;
  terms?: string;
  poNumber?: string;
}

export interface UpdateInvoiceDto {
  dueDate?: Date;
  notes?: string;
  terms?: string;
  poNumber?: string;
  lineItems?: {
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate?: number;
  }[];
}

export interface InvoiceResponse {
  id: string;
  invoiceNumber: string;
  customerId: string;
  invoiceDate: Date;
  dueDate: Date | null;
  status: string;
  subTotal: Decimal;
  taxAmount: Decimal;
  totalAmount: Decimal;
  paidAmount: Decimal;
  notes: string | null;
  terms: string | null;
  poNumber: string | null;
  customer: {
    name: string;
    email: string | null;
    billingAddress: string | null;
  } | null;
  lineItems: Array<{
    id: string;
    description: string;
    quantity: Decimal;
    unitPrice: Decimal;
    amount: Decimal;
    taxRate: Decimal;
    taxAmount: Decimal;
  }>;
  payments: Array<{
    id: string;
    amount: Decimal;
    paymentDate: Date;
    paymentMethod: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class InvoiceService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new invoice with line items
   */
  async createInvoice(tenantId: string, dto: CreateInvoiceDto): Promise<InvoiceResponse> {
    // Validate line items
    if (!dto.lineItems || dto.lineItems.length === 0) {
      throw new BadRequestException('Invoice must have at least one line item');
    }

    // Validate customer exists
    const customer = await this.prisma.customer.findUnique({
      where: {
        id: dto.customerId,
      },
    });

    if (!customer || customer.tenantId !== tenantId) {
      throw new NotFoundException(`Customer not found: ${dto.customerId}`);
    }

    // Calculate totals
    let subTotal = new Decimal(0);
    let totalTax = new Decimal(0);

    const lineItemsData = dto.lineItems.map((item, index) => {
      const quantity = new Decimal(item.quantity);
      const unitPrice = new Decimal(item.unitPrice);
      const amount = quantity.times(unitPrice);
      const taxRate = new Decimal(item.taxRate || 0);
      const taxAmount = amount.times(taxRate).dividedBy(100);

      subTotal = subTotal.plus(amount);
      totalTax = totalTax.plus(taxAmount);

      return {
        description: item.description,
        quantity,
        unitPrice,
        amount,
        taxRate,
        taxAmount,
        sequence: index + 1,
      };
    });

    const totalAmount = subTotal.plus(totalTax);

    // Generate invoice number
    const invoiceNumber = await this.generateInvoiceNumber(tenantId);

    // Create invoice with line items in a transaction for atomicity
    const invoice = await this.prisma.$transaction(async (tx) => {
      return tx.invoice.create({
        data: {
          tenantId,
          invoiceNumber,
          customerId: dto.customerId,
          invoiceDate: dto.invoiceDate,
          dueDate: dto.dueDate,
          subTotal,
          taxAmount: totalTax,
          totalAmount,
          notes: dto.notes,
          terms: dto.terms,
          poNumber: dto.poNumber,
          lineItems: {
            createMany: {
              data: lineItemsData,
            },
          },
        },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              billingAddress: true,
            },
          },
          lineItems: true,
          payments: true,
        },
      });
    });

    return this.formatInvoiceResponse(invoice);
  }

  /**
   * Get invoice by ID
   */
  async getInvoice(tenantId: string, invoiceId: string): Promise<InvoiceResponse> {
    const invoice = await this.prisma.invoice.findFirst({
      where: {
        id: invoiceId,
        tenantId,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            billingAddress: true,
          },
        },
        lineItems: true,
        payments: true,
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice not found: ${invoiceId}`);
    }

    return this.formatInvoiceResponse(invoice);
  }

  /**
   * Get all invoices for a tenant with pagination
   */
  async getInvoices(
    tenantId: string,
    status?: string,
    customerId?: string,
    skip: number = 0,
    take: number = 20,
  ) {
    const where: any = { tenantId };
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        include: {
          customer: {
            select: {
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          invoiceDate: 'desc',
        },
        skip,
        take,
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return {
      data: invoices,
      total,
      skip,
      take,
      pages: Math.ceil(total / take),
    };
  }

  /**
   * Update invoice (only if in draft status)
   */
  async updateInvoice(
    tenantId: string,
    invoiceId: string,
    dto: UpdateInvoiceDto,
  ): Promise<InvoiceResponse> {
    const invoice = await this.getInvoice(tenantId, invoiceId);

    // Can only update draft invoices
    if (invoice.status !== 'draft') {
      throw new BadRequestException(`Cannot update ${invoice.status} invoice`);
    }

    let updatedInvoice: any;

    if (dto.lineItems) {
      // Delete existing line items and create new ones
      await this.prisma.invoiceLineItem.deleteMany({
        where: { invoiceId },
      });

      // Recalculate totals
      let subTotal = new Decimal(0);
      let totalTax = new Decimal(0);

      const lineItemsData = dto.lineItems.map((item, index) => {
        const quantity = new Decimal(item.quantity);
        const unitPrice = new Decimal(item.unitPrice);
        const amount = quantity.times(unitPrice);
        const taxRate = new Decimal(item.taxRate || 0);
        const taxAmount = amount.times(taxRate).dividedBy(100);

        subTotal = subTotal.plus(amount);
        totalTax = totalTax.plus(taxAmount);

        return {
          description: item.description,
          quantity,
          unitPrice,
          amount,
          taxRate,
          taxAmount,
          sequence: index + 1,
        };
      });

      const totalAmount = subTotal.plus(totalTax);

      updatedInvoice = await this.prisma.invoice.update({
        where: { id: invoiceId },
        data: {
          dueDate: dto.dueDate,
          notes: dto.notes,
          terms: dto.terms,
          poNumber: dto.poNumber,
          subTotal,
          taxAmount: totalTax,
          totalAmount,
          lineItems: {
            createMany: {
              data: lineItemsData,
            },
          },
        },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              billingAddress: true,
            },
          },
          lineItems: true,
          payments: true,
        },
      });
    } else {
      updatedInvoice = await this.prisma.invoice.update({
        where: { id: invoiceId },
        data: {
          dueDate: dto.dueDate,
          notes: dto.notes,
          terms: dto.terms,
          poNumber: dto.poNumber,
        },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              billingAddress: true,
            },
          },
          lineItems: true,
          payments: true,
        },
      });
    }

    return this.formatInvoiceResponse(updatedInvoice);
  }

  /**
   * Mark invoice as sent
   */
  async sendInvoice(tenantId: string, invoiceId: string): Promise<InvoiceResponse> {
    const invoice = await this.getInvoice(tenantId, invoiceId);

    if (invoice.status !== 'draft') {
      throw new BadRequestException(`Cannot send ${invoice.status} invoice`);
    }

    const updated = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        status: 'sent',
        sentDate: new Date(),
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            billingAddress: true,
          },
        },
        lineItems: true,
        payments: true,
      },
    });

    return this.formatInvoiceResponse(updated);
  }

  /**
   * Mark invoice as paid
   */
  async markAsPaid(tenantId: string, invoiceId: string): Promise<InvoiceResponse> {
    const invoice = await this.getInvoice(tenantId, invoiceId);

    if (invoice.status === 'paid') {
      throw new ConflictException('Invoice is already paid');
    }

    const updated = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        status: 'paid',
        paidAmount: invoice.totalAmount,
        paidDate: new Date(),
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            billingAddress: true,
          },
        },
        lineItems: true,
        payments: true,
      },
    });

    return this.formatInvoiceResponse(updated);
  }

  /**
   * Record a payment against an invoice
   */
  async recordPayment(
    tenantId: string,
    invoiceId: string,
    amount: number,
    paymentMethod: string,
    referenceNumber?: string,
  ) {
    const invoice = await this.getInvoice(tenantId, invoiceId);

    const paymentAmount = new Decimal(amount);
    const remainingBalance = invoice.totalAmount.minus(invoice.paidAmount);

    if (paymentAmount.greaterThan(remainingBalance)) {
      throw new BadRequestException(`Payment amount exceeds invoice balance of ${remainingBalance}`);
    }

    // Create payment record
    const payment = await this.prisma.payment.create({
      data: {
        tenantId,
        invoiceId,
        amount: paymentAmount,
        paymentDate: new Date(),
        paymentMethod,
        referenceNumber,
      },
    });

    // Update invoice paid amount
    const newPaidAmount = invoice.paidAmount.plus(paymentAmount);
    const newStatus = newPaidAmount.equals(invoice.totalAmount) ? 'paid' : invoice.status;

    const updatedInvoice = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        paidAmount: newPaidAmount,
        status: newStatus,
        paidDate: newStatus === 'paid' ? new Date() : null,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            billingAddress: true,
          },
        },
        lineItems: true,
        payments: true,
      },
    });

    return {
      payment,
      invoice: this.formatInvoiceResponse(updatedInvoice),
    };
  }

  /**
   * Delete invoice (only if draft)
   */
  async deleteInvoice(tenantId: string, invoiceId: string): Promise<void> {
    const invoice = await this.getInvoice(tenantId, invoiceId);

    if (invoice.status !== 'draft') {
      throw new BadRequestException(`Cannot delete ${invoice.status} invoice`);
    }

    await this.prisma.invoice.delete({
      where: { id: invoiceId },
    });
  }

  /**
   * Generate next invoice number
   */
  private async generateInvoiceNumber(tenantId: string): Promise<string> {
    const lastInvoice = await this.prisma.invoice.findFirst({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      select: { invoiceNumber: true },
    });

    let nextNumber = 1001;
    if (lastInvoice) {
      const lastNumber = parseInt(lastInvoice.invoiceNumber.replace(/\D/g, ''), 10);
      nextNumber = lastNumber + 1;
    }

    return `INV-${nextNumber}`;
  }

  /**
   * Format invoice response
   */
  private formatInvoiceResponse(invoice: any): InvoiceResponse {
    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      customerId: invoice.customerId,
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate,
      status: invoice.status,
      subTotal: invoice.subTotal,
      taxAmount: invoice.taxAmount,
      totalAmount: invoice.totalAmount,
      paidAmount: invoice.paidAmount,
      notes: invoice.notes,
      terms: invoice.terms,
      poNumber: invoice.poNumber,
      customer: invoice.customer,
      lineItems: invoice.lineItems,
      payments: invoice.payments,
      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt,
    };
  }

  /**
   * Get invoice summary statistics
   */
  async getInvoiceSummary(tenantId: string) {
    const [total, sent, paid, overdue] = await Promise.all([
      this.prisma.invoice.aggregate({
        where: { tenantId },
        _sum: { totalAmount: true },
      }),
      this.prisma.invoice.aggregate({
        where: { tenantId, status: 'sent' },
        _sum: { totalAmount: true },
      }),
      this.prisma.invoice.aggregate({
        where: { tenantId, status: 'paid' },
        _sum: { totalAmount: true },
      }),
      this.prisma.invoice.aggregate({
        where: {
          tenantId,
          status: 'overdue',
        },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      totalAmount: total._sum.totalAmount || 0,
      sentAmount: sent._sum.totalAmount || 0,
      paidAmount: paid._sum.totalAmount || 0,
      overdueAmount: overdue._sum.totalAmount || 0,
      // @ts-ignore - Decimal arithmetic
      pendingAmount: (sent._sum.totalAmount || 0) - (paid._sum.totalAmount || 0),
    };
  }
}
