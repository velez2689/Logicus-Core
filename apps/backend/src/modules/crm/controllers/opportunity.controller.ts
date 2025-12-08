// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { OpportunityService } from '../services/opportunity.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('crm/opportunities')
@UseGuards(AuthGuard('jwt'))
export class OpportunityController {
  constructor(private opportunityService: OpportunityService) {}

  /**
   * Create a new opportunity
   */
  @Post()
  async create(@Request() req, @Body() createOpportunityDto: any) {
    return this.opportunityService.create(req.user.tenantId, createOpportunityDto);
  }

  /**
   * Get opportunity by ID
   */
  @Get(':id')
  async findOne(@Request() req, @Param('id') id: string) {
    return this.opportunityService.findOne(req.user.tenantId, id);
  }

  /**
   * Get all opportunities with pagination and filtering
   */
  @Get()
  async findAll(
    @Request() req,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('status') status?: string,
    @Query('accountId') accountId?: string,
    @Query('pipelineId') pipelineId?: string,
    @Query('stageId') stageId?: string,
    @Query('minAmount') minAmount?: string,
    @Query('maxAmount') maxAmount?: string,
  ) {
    const filters = {
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
      ...(status && { status }),
      ...(accountId && { accountId }),
      ...(pipelineId && { pipelineId }),
      ...(stageId && { stageId }),
      ...(minAmount && { minAmount: parseFloat(minAmount) }),
      ...(maxAmount && { maxAmount: parseFloat(maxAmount) }),
    };

    return this.opportunityService.findAll(req.user.tenantId, filters);
  }

  /**
   * Update opportunity
   */
  @Put(':id')
  async update(@Request() req, @Param('id') id: string, @Body() updateOpportunityDto: any) {
    return this.opportunityService.update(req.user.tenantId, id, updateOpportunityDto);
  }

  /**
   * Delete opportunity
   */
  @Delete(':id')
  async delete(@Request() req, @Param('id') id: string) {
    await this.opportunityService.delete(req.user.tenantId, id);
    return { statusCode: HttpStatus.OK, message: 'Opportunity deleted successfully' };
  }

  /**
   * Move opportunity to another stage
   */
  @Post(':id/move-stage')
  async moveToStage(
    @Request() req,
    @Param('id') id: string,
    @Body() { stageId }: { stageId: string },
  ) {
    return this.opportunityService.moveToStage(req.user.tenantId, id, stageId);
  }

  /**
   * Mark opportunity as won
   */
  @Post(':id/win')
  async markAsWon(@Request() req, @Param('id') id: string, @Body() winDto: any) {
    return this.opportunityService.markAsWon(req.user.tenantId, id, winDto);
  }

  /**
   * Mark opportunity as lost
   */
  @Post(':id/lose')
  async markAsLost(@Request() req, @Param('id') id: string, @Body() loseDto: any) {
    return this.opportunityService.markAsLost(req.user.tenantId, id, loseDto);
  }

  /**
   * Add product to opportunity
   */
  @Post(':id/products')
  async addProduct(
    @Request() req,
    @Param('id') id: string,
    @Body() addProductDto: any,
  ) {
    return this.opportunityService.addProduct(req.user.tenantId, id, addProductDto);
  }

  /**
   * Get products for opportunity
   */
  @Get(':id/products')
  async getProducts(@Request() req, @Param('id') id: string) {
    return this.opportunityService.getProducts(req.user.tenantId, id);
  }

  /**
   * Get pipeline metrics
   */
  @Get('pipeline/:pipelineId/metrics')
  async getPipelineMetrics(@Request() req, @Param('pipelineId') pipelineId: string) {
    return this.opportunityService.getPipelineMetrics(req.user.tenantId, pipelineId);
  }

  /**
   * Get sales forecast
   */
  @Get('forecast/:pipelineId')
  async getForecast(@Request() req, @Param('pipelineId') pipelineId: string) {
    return this.opportunityService.getForecast(req.user.tenantId, pipelineId);
  }

  /**
   * Get opportunities by account
   */
  @Get('account/:accountId')
  async getByAccount(
    @Request() req,
    @Param('accountId') accountId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.opportunityService.findAll(req.user.tenantId, {
      accountId,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
    });
  }

  /**
   * Get opportunities by owner/assigned user
   */
  @Get('owner/:userId')
  async getByOwner(
    @Request() req,
    @Param('userId') userId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.opportunityService.findAll(req.user.tenantId, {
      ownerUserId: userId,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
    });
  }

  /**
   * Get overdue opportunities
   */
  @Get('status/overdue')
  async getOverdueOpportunities(
    @Request() req,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.opportunityService.findAll(req.user.tenantId, {
      overdue: true,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
    });
  }

  /**
   * Get opportunities by stage
   */
  @Get('stage/:stageId')
  async getByStage(
    @Request() req,
    @Param('stageId') stageId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.opportunityService.findAll(req.user.tenantId, {
      stageId,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
    });
  }
}
