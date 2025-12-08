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
import { SegmentService } from '../services/segment.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('crm/segments')
@UseGuards(AuthGuard('jwt'))
export class SegmentController {
  constructor(private segmentService: SegmentService) {}

  /**
   * Create a new segment
   */
  @Post()
  async create(@Request() req, @Body() createSegmentDto: any) {
    return this.segmentService.create(req.user.tenantId, createSegmentDto);
  }

  /**
   * Get segment by ID
   */
  @Get(':id')
  async findOne(@Request() req, @Param('id') id: string) {
    return this.segmentService.findOne(req.user.tenantId, id);
  }

  /**
   * Get all segments with filtering
   */
  @Get()
  async findAll(
    @Request() req,
    @Query('segmentType') segmentType?: string,
    @Query('isActive') isActive?: string,
  ) {
    const filters = {
      ...(segmentType && { segmentType }),
      ...(isActive !== undefined && { isActive: isActive === 'true' }),
    };

    return this.segmentService.findAll(req.user.tenantId, filters);
  }

  /**
   * Update segment
   */
  @Put(':id')
  async update(@Request() req, @Param('id') id: string, @Body() updateSegmentDto: any) {
    return this.segmentService.update(req.user.tenantId, id, updateSegmentDto);
  }

  /**
   * Delete segment
   */
  @Delete(':id')
  async delete(@Request() req, @Param('id') id: string) {
    await this.segmentService.delete(req.user.tenantId, id);
    return { statusCode: HttpStatus.OK, message: 'Segment deleted successfully' };
  }

  /**
   * Add account to segment
   */
  @Post(':id/accounts/:accountId')
  async addAccountToSegment(
    @Request() req,
    @Param('id') segmentId: string,
    @Param('accountId') accountId: string,
  ) {
    await this.segmentService.addAccountToSegment(req.user.tenantId, segmentId, accountId);
    return { message: 'Account added to segment successfully' };
  }

  /**
   * Remove account from segment
   */
  @Delete(':id/accounts/:accountId')
  async removeAccountFromSegment(
    @Request() req,
    @Param('id') segmentId: string,
    @Param('accountId') accountId: string,
  ) {
    await this.segmentService.removeAccountFromSegment(req.user.tenantId, segmentId, accountId);
    return { message: 'Account removed from segment successfully' };
  }

  /**
   * Get segment members with pagination
   */
  @Get(':id/members')
  async getSegmentMembers(
    @Request() req,
    @Param('id') segmentId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.segmentService.getSegmentMembers(
      req.user.tenantId,
      segmentId,
      skip ? parseInt(skip) : 0,
      take ? parseInt(take) : 20,
    );
  }

  /**
   * Refresh dynamic segment (re-evaluate and update membership)
   */
  @Post(':id/refresh')
  async refreshSegment(@Request() req, @Param('id') segmentId: string) {
    await this.segmentService.refreshSegment(req.user.tenantId, segmentId);
    return { message: 'Segment refreshed successfully' };
  }

  /**
   * Get segment statistics
   */
  @Get(':id/statistics')
  async getSegmentStatistics(@Request() req, @Param('id') segmentId: string) {
    return this.segmentService.getSegmentStatistics(req.user.tenantId, segmentId);
  }

  /**
   * Perform RFM segmentation
   */
  @Post('analysis/rfm')
  async performRFMSegmentation(@Request() req) {
    const rfmScores = await this.segmentService.performRFMSegmentation(req.user.tenantId);
    return {
      analysisType: 'RFM',
      timestamp: new Date(),
      segmentCount: rfmScores.size,
      segments: Array.from(rfmScores.entries()).map(([accountId, scores]) => ({
        accountId,
        ...scores,
      })),
    };
  }

  /**
   * Perform behavioral segmentation
   */
  @Post('analysis/behavioral')
  async performBehavioralSegmentation(@Request() req) {
    const segments = await this.segmentService.performBehavioralSegmentation(req.user.tenantId);
    return {
      analysisType: 'Behavioral',
      timestamp: new Date(),
      segmentCount: segments.size,
      segments: Array.from(segments.entries()).map(([accountId, segment]) => ({
        accountId,
        segment,
      })),
    };
  }

  /**
   * Perform value-based segmentation
   */
  @Post('analysis/value-based')
  async performValueBasedSegmentation(@Request() req) {
    const segments = await this.segmentService.performValueBasedSegmentation(req.user.tenantId);
    return {
      analysisType: 'Value-Based',
      timestamp: new Date(),
      segmentCount: segments.size,
      segments: Array.from(segments.entries()).map(([accountId, segment]) => ({
        accountId,
        segment,
      })),
    };
  }
}
