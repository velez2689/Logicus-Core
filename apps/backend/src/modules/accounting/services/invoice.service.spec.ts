import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

describe('InvoiceService', () => {
  let service: InvoiceService;
  let prismaService: PrismaService;

  const mockCustomer = {
    id: 'customer-123',
    tenantId: 'tenant-123',
    code: 'CUST001',
    name: 'Acme Corporation',
    email: 'contact@acme.com',
    phone: '555-1234',
    billingAddress: '123 Main St',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockInvoice = {
    id: 'invoice-123',
    tenantId: 'tenant-123',
    invoiceNumber: 'INV-1001',
    customerId: 'customer-123',
    invoiceDate: new Date('2024-12-01'),
    dueDate: new Date('2024-12-31'),
    status: 'draft',
    subTotal: new Decimal('1000.00'),
    taxAmount: new Decimal('100.00'),
    totalAmount: new Decimal('1100.00'),
    paidAmount: new Decimal('0.00'),
    notes: 'Test invoice',
    terms: 'NET30',
    poNumber: 'PO-001',
    sentDate: null,
    paidDate: null,
    journalEntryId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    customer: mockCustomer,
    lineItems: [],
    payments: [],
  };

  const mockLineItem = {
    id: 'line-1',
    invoiceId: 'invoice-123',
    description: 'Service Fee',
    quantity: new Decimal('1'),
    unitPrice: new Decimal('1000.00'),
    amount: new Decimal('1000.00'),
    taxRate: new Decimal('10'),
    taxAmount: new Decimal('100.00'),
    sequence: 1,
    createdAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvoiceService,
        {
          provide: PrismaService,
          useValue: {
            customer: {
              findUnique: jest.fn(),
            },
            invoice: {
              create: jest.fn(),
              findUnique: jest.fn(),
              findFirst: jest.fn(),
              findMany: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              aggregate: jest.fn(),
              count: jest.fn(),
            },
            invoiceLineItem: {
              deleteMany: jest.fn(),
            },
            payment: {
              create: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<InvoiceService>(InvoiceService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createInvoice', () => {
    it('should create a new invoice successfully', async () => {
      const createDto = {
        customerId: 'customer-123',
        invoiceDate: new Date('2024-12-01'),
        dueDate: new Date('2024-12-31'),
        lineItems: [
          {
            description: 'Service Fee',
            quantity: 1,
            unitPrice: 1000,
            taxRate: 10,
          },
        ],
        notes: 'Test invoice',
      };

      jest.spyOn(prismaService.customer, 'findUnique').mockResolvedValue(mockCustomer);
      jest.spyOn(prismaService.invoice, 'create').mockResolvedValue({
        ...mockInvoice,
        lineItems: [mockLineItem],
      });

      const result = await service.createInvoice('tenant-123', createDto);

      expect(result.invoiceNumber).toBe('INV-1001');
      expect(result.totalAmount).toEqual(new Decimal('1100.00'));
      expect(result.status).toBe('draft');
      expect(prismaService.customer.findUnique).toHaveBeenCalledWith({
        where: { id: 'customer-123' },
      });
      expect(prismaService.invoice.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException for non-existent customer', async () => {
      const createDto = {
        customerId: 'non-existent',
        invoiceDate: new Date(),
        lineItems: [
          {
            description: 'Service',
            quantity: 1,
            unitPrice: 100,
          },
        ],
      };

      jest.spyOn(prismaService.customer, 'findUnique').mockResolvedValue(null);

      await expect(service.createInvoice('tenant-123', createDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException for empty line items', async () => {
      const createDto = {
        customerId: 'customer-123',
        invoiceDate: new Date(),
        lineItems: [],
      };

      jest.spyOn(prismaService.customer, 'findUnique').mockResolvedValue(mockCustomer);

      await expect(service.createInvoice('tenant-123', createDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should calculate correct totals with multiple line items', async () => {
      const createDto = {
        customerId: 'customer-123',
        invoiceDate: new Date(),
        lineItems: [
          {
            description: 'Item 1',
            quantity: 2,
            unitPrice: 100,
            taxRate: 10,
          },
          {
            description: 'Item 2',
            quantity: 1,
            unitPrice: 50,
            taxRate: 10,
          },
        ],
      };

      jest.spyOn(prismaService.customer, 'findUnique').mockResolvedValue(mockCustomer);
      jest.spyOn(prismaService.invoice, 'create').mockResolvedValue({
        ...mockInvoice,
        subTotal: new Decimal('250.00'),
        taxAmount: new Decimal('25.00'),
        totalAmount: new Decimal('275.00'),
      });

      const result = await service.createInvoice('tenant-123', createDto);

      expect(result.subTotal).toEqual(new Decimal('250.00'));
      expect(result.taxAmount).toEqual(new Decimal('25.00'));
      expect(result.totalAmount).toEqual(new Decimal('275.00'));
    });
  });

  describe('getInvoice', () => {
    it('should retrieve an invoice by ID', async () => {
      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        lineItems: [mockLineItem],
      });

      const result = await service.getInvoice('tenant-123', 'invoice-123');

      expect(result.id).toBe('invoice-123');
      expect(result.invoiceNumber).toBe('INV-1001');
      expect(prismaService.invoice.findFirst).toHaveBeenCalledWith({
        where: {
          id: 'invoice-123',
          tenantId: 'tenant-123',
        },
        include: {
          customer: expect.any(Object),
          lineItems: true,
          payments: true,
        },
      });
    });

    it('should throw NotFoundException for non-existent invoice', async () => {
      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue(null);

      await expect(service.getInvoice('tenant-123', 'non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('sendInvoice', () => {
    it('should mark invoice as sent', async () => {
      const sentInvoice = {
        ...mockInvoice,
        status: 'sent',
        sentDate: new Date(),
      };

      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        lineItems: [mockLineItem],
      });
      jest.spyOn(prismaService.invoice, 'update').mockResolvedValue({
        ...sentInvoice,
        lineItems: [mockLineItem],
      });

      const result = await service.sendInvoice('tenant-123', 'invoice-123');

      expect(result.status).toBe('sent');
      expect(result.sentDate).toBeDefined();
      expect(prismaService.invoice.update).toHaveBeenCalled();
    });

    it('should throw error when sending non-draft invoice', async () => {
      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        status: 'sent',
        lineItems: [mockLineItem],
      });

      await expect(service.sendInvoice('tenant-123', 'invoice-123')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('recordPayment', () => {
    it('should record a payment successfully', async () => {
      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        lineItems: [mockLineItem],
      });

      jest.spyOn(prismaService.payment, 'create').mockResolvedValue({
        id: 'payment-1',
        tenantId: 'tenant-123',
        invoiceId: 'invoice-123',
        amount: new Decimal('550.00'),
        paymentDate: new Date(),
        paymentMethod: 'bank_transfer',
        referenceNumber: 'TXN-001',
        notes: null,
        createdAt: new Date(),
      });

      jest.spyOn(prismaService.invoice, 'update').mockResolvedValue({
        ...mockInvoice,
        paidAmount: new Decimal('550.00'),
        lineItems: [mockLineItem],
      });

      const result = await service.recordPayment(
        'tenant-123',
        'invoice-123',
        550,
        'bank_transfer',
        'TXN-001',
      );

      expect(result.payment.amount).toEqual(new Decimal('550.00'));
      expect(prismaService.payment.create).toHaveBeenCalled();
    });

    it('should throw error when payment exceeds balance', async () => {
      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        lineItems: [mockLineItem],
      });

      await expect(
        service.recordPayment('tenant-123', 'invoice-123', 2000, 'check'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should mark invoice as paid when fully paid', async () => {
      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        lineItems: [mockLineItem],
      });

      jest.spyOn(prismaService.payment, 'create').mockResolvedValue({
        id: 'payment-1',
        tenantId: 'tenant-123',
        invoiceId: 'invoice-123',
        amount: new Decimal('1100.00'),
        paymentDate: new Date(),
        paymentMethod: 'cash',
        referenceNumber: null,
        notes: null,
        createdAt: new Date(),
      });

      jest.spyOn(prismaService.invoice, 'update').mockResolvedValue({
        ...mockInvoice,
        status: 'paid',
        paidAmount: new Decimal('1100.00'),
        paidDate: new Date(),
        lineItems: [mockLineItem],
      });

      const result = await service.recordPayment(
        'tenant-123',
        'invoice-123',
        1100,
        'cash',
      );

      expect(result.invoice.status).toBe('paid');
    });
  });

  describe('updateInvoice', () => {
    it('should update a draft invoice', async () => {
      const updateDto = {
        notes: 'Updated notes',
        dueDate: new Date('2025-01-15'),
      };

      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        lineItems: [mockLineItem],
      });

      jest.spyOn(prismaService.invoice, 'update').mockResolvedValue({
        ...mockInvoice,
        notes: 'Updated notes',
        dueDate: new Date('2025-01-15'),
        lineItems: [mockLineItem],
      });

      const result = await service.updateInvoice('tenant-123', 'invoice-123', updateDto);

      expect(result.notes).toBe('Updated notes');
      expect(prismaService.invoice.update).toHaveBeenCalled();
    });

    it('should throw error when updating non-draft invoice', async () => {
      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        status: 'sent',
        lineItems: [mockLineItem],
      });

      await expect(
        service.updateInvoice('tenant-123', 'invoice-123', { notes: 'Update' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteInvoice', () => {
    it('should delete a draft invoice', async () => {
      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        lineItems: [mockLineItem],
      });

      jest.spyOn(prismaService.invoice, 'delete').mockResolvedValue(mockInvoice);

      await service.deleteInvoice('tenant-123', 'invoice-123');

      expect(prismaService.invoice.delete).toHaveBeenCalled();
    });

    it('should throw error when deleting non-draft invoice', async () => {
      jest.spyOn(prismaService.invoice, 'findFirst').mockResolvedValue({
        ...mockInvoice,
        status: 'paid',
        lineItems: [mockLineItem],
      });

      await expect(service.deleteInvoice('tenant-123', 'invoice-123')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getInvoiceSummary', () => {
    it('should return invoice summary statistics', async () => {
      jest.spyOn(prismaService.invoice, 'aggregate').mockResolvedValueOnce({
        _sum: {
          totalAmount: new Decimal('10000'),
        },
      } as any);

      jest.spyOn(prismaService.invoice, 'aggregate').mockResolvedValueOnce({
        _sum: {
          totalAmount: new Decimal('5000'),
        },
      } as any);

      jest.spyOn(prismaService.invoice, 'aggregate').mockResolvedValueOnce({
        _sum: {
          totalAmount: new Decimal('3000'),
        },
      } as any);

      jest.spyOn(prismaService.invoice, 'aggregate').mockResolvedValueOnce({
        _sum: {
          totalAmount: new Decimal('1000'),
        },
      } as any);

      const result = await service.getInvoiceSummary('tenant-123');

      expect(result.totalAmount).toBeDefined();
      expect(result.sentAmount).toBeDefined();
      expect(result.paidAmount).toBeDefined();
      expect(result.overdueAmount).toBeDefined();
      expect(prismaService.invoice.aggregate).toHaveBeenCalledTimes(4);
    });
  });
});
