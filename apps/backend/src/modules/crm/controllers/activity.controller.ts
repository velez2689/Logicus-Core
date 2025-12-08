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
import { ActivityService } from '../services/activity.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('crm/activities')
@UseGuards(AuthGuard('jwt'))
export class ActivityController {
  constructor(private activityService: ActivityService) {}

  /**
   * Create a new activity
   */
  @Post()
  async create(@Request() req, @Body() createActivityDto: any) {
    return this.activityService.create(req.user.tenantId, createActivityDto);
  }

  /**
   * Get activity by ID
   */
  @Get(':id')
  async findOne(@Request() req, @Param('id') id: string) {
    return this.activityService.findOne(req.user.tenantId, id);
  }

  /**
   * Get all activities with pagination and filtering
   */
  @Get()
  async findAll(
    @Request() req,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('activityType') activityType?: string,
    @Query('status') status?: string,
    @Query('accountId') accountId?: string,
    @Query('contactId') contactId?: string,
    @Query('assignedToUserId') assignedToUserId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const filters = {
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
      ...(activityType && { activityType }),
      ...(status && { status }),
      ...(accountId && { accountId }),
      ...(contactId && { contactId }),
      ...(assignedToUserId && { assignedToUserId }),
      ...(startDate && { startDate: new Date(startDate) }),
      ...(endDate && { endDate: new Date(endDate) }),
    };

    return this.activityService.findAll(req.user.tenantId, filters);
  }

  /**
   * Update activity
   */
  @Put(':id')
  async update(@Request() req, @Param('id') id: string, @Body() updateActivityDto: any) {
    return this.activityService.update(req.user.tenantId, id, updateActivityDto);
  }

  /**
   * Delete activity
   */
  @Delete(':id')
  async delete(@Request() req, @Param('id') id: string) {
    await this.activityService.delete(req.user.tenantId, id);
    return { statusCode: HttpStatus.OK, message: 'Activity deleted successfully' };
  }

  /**
   * Complete an activity
   */
  @Post(':id/complete')
  async completeActivity(@Request() req, @Param('id') id: string, @Body() completeActivityDto: any) {
    return this.activityService.complete(req.user.tenantId, id, completeActivityDto);
  }

  /**
   * Cancel an activity
   */
  @Post(':id/cancel')
  async cancelActivity(@Request() req, @Param('id') id: string) {
    return this.activityService.cancel(req.user.tenantId, id);
  }

  /**
   * Get account timeline
   */
  @Get('account/:accountId/timeline')
  async getAccountTimeline(
    @Request() req,
    @Param('accountId') accountId: string,
    @Query('take') take?: string,
  ) {
    return this.activityService.getAccountTimeline(req.user.tenantId, accountId, take ? parseInt(take) : 50);
  }

  /**
   * Get contact timeline
   */
  @Get('contact/:contactId/timeline')
  async getContactTimeline(
    @Request() req,
    @Param('contactId') contactId: string,
    @Query('take') take?: string,
  ) {
    return this.activityService.getContactTimeline(req.user.tenantId, contactId, take ? parseInt(take) : 50);
  }

  /**
   * Get opportunity timeline
   */
  @Get('opportunity/:opportunityId/timeline')
  async getOpportunityTimeline(
    @Request() req,
    @Param('opportunityId') opportunityId: string,
    @Query('take') take?: string,
  ) {
    return this.activityService.getOpportunityTimeline(
      req.user.tenantId,
      opportunityId,
      take ? parseInt(take) : 50,
    );
  }

  /**
   * Get activity summary for user
   */
  @Get('summary/user/:userId')
  async getActivitySummaryByUser(
    @Request() req,
    @Param('userId') userId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.activityService.getActivitySummaryByUser(
      req.user.tenantId,
      userId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  /**
   * Get activity effectiveness metrics
   */
  @Get('metrics/effectiveness')
  async getActivityEffectiveness(
    @Request() req,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.activityService.getActivityEffectiveness(
      req.user.tenantId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }
}
