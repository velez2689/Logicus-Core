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
import { LeadService } from '../services/lead.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('crm/leads')
@UseGuards(AuthGuard('jwt'))
export class LeadController {
  constructor(private leadService: LeadService) {}

  /**
   * Create a new lead
   */
  @Post()
  async create(@Request() req, @Body() createLeadDto: any) {
    return this.leadService.create(req.user.tenantId, createLeadDto);
  }

  /**
   * Get lead by ID
   */
  @Get(':id')
  async findOne(@Request() req, @Param('id') id: string) {
    return this.leadService.findOne(req.user.tenantId, id);
  }

  /**
   * Get all leads with pagination, filtering, and sorting
   */
  @Get()
  async findAll(
    @Request() req,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('status') status?: string,
    @Query('grade') grade?: string,
    @Query('leadSource') leadSource?: string,
    @Query('industry') industry?: string,
    @Query('minScore') minScore?: string,
    @Query('maxScore') maxScore?: string,
  ) {
    const filters = {
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
      ...(status && { status }),
      ...(grade && { grade }),
      ...(leadSource && { leadSource }),
      ...(industry && { industry }),
      ...(minScore && { minScore: parseInt(minScore) }),
      ...(maxScore && { maxScore: parseInt(maxScore) }),
    };

    return this.leadService.findAll(req.user.tenantId, filters);
  }

  /**
   * Update lead
   */
  @Put(':id')
  async update(@Request() req, @Param('id') id: string, @Body() updateLeadDto: any) {
    return this.leadService.update(req.user.tenantId, id, updateLeadDto);
  }

  /**
   * Delete lead
   */
  @Delete(':id')
  async delete(@Request() req, @Param('id') id: string) {
    await this.leadService.delete(req.user.tenantId, id);
    return { statusCode: HttpStatus.OK, message: 'Lead deleted successfully' };
  }

  /**
   * Score a lead (calculate all 4 dimensions)
   */
  @Post(':id/score')
  async scoreLead(@Request() req, @Param('id') id: string) {
    const score = await this.leadService.scoreLead(req.user.tenantId, id);
    const lead = await this.leadService.findOne(req.user.tenantId, id);
    return {
      leadId: id,
      score,
      grade: lead.grade,
      leadScoreHistory: lead.leadScoreHistory,
    };
  }

  /**
   * Check BANT qualification status
   */
  @Post(':id/qualify')
  async qualifyLead(@Request() req, @Param('id') id: string) {
    const qualification = await this.leadService.qualifyLead(req.user.tenantId, id);
    return {
      leadId: id,
      ...qualification,
    };
  }

  /**
   * Assign lead to user
   */
  @Post(':id/assign')
  async assignLead(
    @Request() req,
    @Param('id') id: string,
    @Body() { assignedToUserId }: { assignedToUserId: string },
  ) {
    return this.leadService.assignLead(req.user.tenantId, id, assignedToUserId);
  }

  /**
   * Convert lead to account, contact, and opportunity
   */
  @Post(':id/convert')
  async convertLead(@Request() req, @Param('id') id: string, @Body() conversionDto: any) {
    return this.leadService.convertLead(req.user.tenantId, id, conversionDto);
  }

  /**
   * Track email open event
   */
  @Post(':id/track-email-open')
  async trackEmailOpen(@Request() req, @Param('id') id: string) {
    await this.leadService.trackEmailOpen(req.user.tenantId, id);
    return {
      leadId: id,
      event: 'email_open',
      timestamp: new Date(),
    };
  }

  /**
   * Track email click event
   */
  @Post(':id/track-email-click')
  async trackEmailClick(@Request() req, @Param('id') id: string) {
    await this.leadService.trackEmailClick(req.user.tenantId, id);
    return {
      leadId: id,
      event: 'email_click',
      timestamp: new Date(),
    };
  }

  /**
   * Track website visit event
   */
  @Post(':id/track-website-visit')
  async trackWebsiteVisit(@Request() req, @Param('id') id: string) {
    await this.leadService.trackWebsiteVisit(req.user.tenantId, id);
    return {
      leadId: id,
      event: 'website_visit',
      timestamp: new Date(),
    };
  }

  /**
   * Re-score all leads in tenant
   */
  @Post('batch/rescore')
  async rescoreAllLeads(@Request() req) {
    await this.leadService.rescoreAllLeads(req.user.tenantId);
    return { message: 'All leads rescored successfully' };
  }

  /**
   * Get leads by grade
   */
  @Get('grade/:grade')
  async getLeadsByGrade(
    @Request() req,
    @Param('grade') grade: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.findAll(req, skip, take, undefined, grade);
  }

  /**
   * Get leads by source
   */
  @Get('source/:source')
  async getLeadsBySource(
    @Request() req,
    @Param('source') source: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.findAll(req, skip, take, undefined, undefined, source);
  }

  /**
   * Get leads assigned to user
   */
  @Get('assignee/:userId')
  async getLeadsByAssignee(
    @Request() req,
    @Param('userId') userId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.leadService.findAll(req.user.tenantId, {
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
      assignedToUserId: userId,
    });
  }
}
