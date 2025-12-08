import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  HttpStatus,
  Res,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Response } from 'express';
import { InvoiceService, CreateInvoiceDto, UpdateInvoiceDto } from '../services/invoice.service';
import { SupabaseAuthGuard } from '../../../modules/auth/guards/supabase-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Accounting - Invoices')
@ApiBearerAuth()
@UseGuards(SupabaseAuthGuard)
@Controller('api/accounting/:tenantId/invoices')
export class InvoiceController {
  constructor(private invoiceService: InvoiceService) {}

  /**
   * Create a new invoice
   */
  @Post()
  @ApiOperation({ summary: 'Create a new invoice' })
  @ApiResponse({
    status: 201,
    description: 'Invoice created successfully',
  })
  async createInvoice(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateInvoiceDto,
    @Res() res: Response,
  ) {
    const invoice = await this.invoiceService.createInvoice(tenantId, dto);

    return res.status(HttpStatus.CREATED).json({
      message: 'Invoice created successfully',
      data: invoice,
    });
  }

  /**
   * Get invoice by ID
   */
  @Get(':invoiceId')
  @ApiOperation({ summary: 'Get invoice details' })
  @ApiResponse({
    status: 200,
    description: 'Invoice details retrieved',
  })
  async getInvoice(
    @Param('tenantId') tenantId: string,
    @Param('invoiceId') invoiceId: string,
    @Res() res: Response,
  ) {
    const invoice = await this.invoiceService.getInvoice(tenantId, invoiceId);

    return res.status(HttpStatus.OK).json({
      data: invoice,
    });
  }

  /**
   * List all invoices with pagination and filtering
   */
  @Get()
  @ApiOperation({ summary: 'List all invoices' })
  @ApiResponse({
    status: 200,
    description: 'Invoices retrieved',
  })
  async getInvoices(
    @Param('tenantId') tenantId: string,
    @Query('status') status?: string,
    @Query('customerId') customerId?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Res() res?: Response,
  ) {
    const result = await this.invoiceService.getInvoices(
      tenantId,
      status,
      customerId,
      skip ? parseInt(skip, 10) : 0,
      take ? parseInt(take, 10) : 20,
    );

    const response = {
      data: result.data,
      pagination: {
        total: result.total,
        skip: result.skip,
        take: result.take,
        pages: result.pages,
      },
    };

    if (res) {
      return res.status(HttpStatus.OK).json(response);
    }

    return response;
  }

  /**
   * Update invoice (draft only)
   */
  @Put(':invoiceId')
  @ApiOperation({ summary: 'Update invoice details' })
  @ApiResponse({
    status: 200,
    description: 'Invoice updated successfully',
  })
  async updateInvoice(
    @Param('tenantId') tenantId: string,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: UpdateInvoiceDto,
    @Res() res: Response,
  ) {
    const invoice = await this.invoiceService.updateInvoice(tenantId, invoiceId, dto);

    return res.status(HttpStatus.OK).json({
      message: 'Invoice updated successfully',
      data: invoice,
    });
  }

  /**
   * Send invoice (mark as sent)
   */
  @Post(':invoiceId/send')
  @ApiOperation({ summary: 'Send invoice to customer' })
  @ApiResponse({
    status: 200,
    description: 'Invoice sent successfully',
  })
  async sendInvoice(
    @Param('tenantId') tenantId: string,
    @Param('invoiceId') invoiceId: string,
    @Res() res: Response,
  ) {
    const invoice = await this.invoiceService.sendInvoice(tenantId, invoiceId);

    return res.status(HttpStatus.OK).json({
      message: 'Invoice sent successfully',
      data: invoice,
    });
  }

  /**
   * Record payment against invoice
   */
  @Post(':invoiceId/payments')
  @ApiOperation({ summary: 'Record payment against invoice' })
  @ApiResponse({
    status: 201,
    description: 'Payment recorded successfully',
  })
  async recordPayment(
    @Param('tenantId') tenantId: string,
    @Param('invoiceId') invoiceId: string,
    @Body()
    dto: {
      amount: number;
      paymentMethod: string;
      referenceNumber?: string;
    },
    @Res() res: Response,
  ) {
    const result = await this.invoiceService.recordPayment(
      tenantId,
      invoiceId,
      dto.amount,
      dto.paymentMethod,
      dto.referenceNumber,
    );

    return res.status(HttpStatus.CREATED).json({
      message: 'Payment recorded successfully',
      data: result,
    });
  }

  /**
   * Mark invoice as paid
   */
  @Post(':invoiceId/mark-paid')
  @ApiOperation({ summary: 'Mark invoice as paid' })
  @ApiResponse({
    status: 200,
    description: 'Invoice marked as paid',
  })
  async markAsPaid(
    @Param('tenantId') tenantId: string,
    @Param('invoiceId') invoiceId: string,
    @Res() res: Response,
  ) {
    const invoice = await this.invoiceService.markAsPaid(tenantId, invoiceId);

    return res.status(HttpStatus.OK).json({
      message: 'Invoice marked as paid',
      data: invoice,
    });
  }

  /**
   * Delete invoice (draft only)
   */
  @Delete(':invoiceId')
  @ApiOperation({ summary: 'Delete invoice' })
  @ApiResponse({
    status: 200,
    description: 'Invoice deleted successfully',
  })
  async deleteInvoice(
    @Param('tenantId') tenantId: string,
    @Param('invoiceId') invoiceId: string,
    @Res() res: Response,
  ) {
    await this.invoiceService.deleteInvoice(tenantId, invoiceId);

    return res.status(HttpStatus.OK).json({
      message: 'Invoice deleted successfully',
    });
  }

  /**
   * Get invoice summary statistics
   */
  @Get('summary/statistics')
  @ApiOperation({ summary: 'Get invoice summary statistics' })
  @ApiResponse({
    status: 200,
    description: 'Invoice summary retrieved',
  })
  async getInvoiceSummary(
    @Param('tenantId') tenantId: string,
    @Res() res: Response,
  ) {
    const summary = await this.invoiceService.getInvoiceSummary(tenantId);

    return res.status(HttpStatus.OK).json({
      data: summary,
    });
  }
}
