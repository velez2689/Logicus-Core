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
import { TaskService } from '../services/task.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('crm/tasks')
@UseGuards(AuthGuard('jwt'))
export class TaskController {
  constructor(private taskService: TaskService) {}

  /**
   * Create a new task
   */
  @Post()
  async create(@Request() req, @Body() createTaskDto: any) {
    return this.taskService.create(req.user.tenantId, createTaskDto);
  }

  /**
   * Get task by ID
   */
  @Get(':id')
  async findOne(@Request() req, @Param('id') id: string) {
    return this.taskService.findOne(req.user.tenantId, id);
  }

  /**
   * Get all tasks with pagination and filtering
   */
  @Get()
  async findAll(
    @Request() req,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('assignedToUserId') assignedToUserId?: string,
    @Query('accountId') accountId?: string,
    @Query('contactId') contactId?: string,
    @Query('opportunityId') opportunityId?: string,
    @Query('overdue') overdue?: string,
  ) {
    const filters = {
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
      ...(status && { status }),
      ...(priority && { priority }),
      ...(assignedToUserId && { assignedToUserId }),
      ...(accountId && { accountId }),
      ...(contactId && { contactId }),
      ...(opportunityId && { opportunityId }),
      ...(overdue && { overdue: overdue === 'true' }),
    };

    return this.taskService.findAll(req.user.tenantId, filters);
  }

  /**
   * Update task
   */
  @Put(':id')
  async update(@Request() req, @Param('id') id: string, @Body() updateTaskDto: any) {
    return this.taskService.update(req.user.tenantId, id, updateTaskDto);
  }

  /**
   * Delete task
   */
  @Delete(':id')
  async delete(@Request() req, @Param('id') id: string) {
    await this.taskService.delete(req.user.tenantId, id);
    return { statusCode: HttpStatus.OK, message: 'Task deleted successfully' };
  }

  /**
   * Start a task
   */
  @Post(':id/start')
  async startTask(@Request() req, @Param('id') id: string) {
    return this.taskService.start(req.user.tenantId, id);
  }

  /**
   * Complete a task
   */
  @Post(':id/complete')
  async completeTask(@Request() req, @Param('id') id: string, @Body() completeTaskDto?: any) {
    return this.taskService.complete(req.user.tenantId, id, completeTaskDto);
  }

  /**
   * Defer a task to a new due date
   */
  @Post(':id/defer')
  async deferTask(@Request() req, @Param('id') id: string, @Body() { newDueDate }: { newDueDate: Date }) {
    return this.taskService.defer(req.user.tenantId, id, new Date(newDueDate));
  }

  /**
   * Get tasks assigned to a user
   */
  @Get('assignee/:userId/tasks')
  async getTasksByAssignee(
    @Request() req,
    @Param('userId') userId: string,
    @Query('status') status?: string,
    @Query('overdue') overdue?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.taskService.getTasksByAssignee(req.user.tenantId, userId, {
      status,
      overdue: overdue === 'true',
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
    });
  }

  /**
   * Get overdue tasks
   */
  @Get('status/overdue')
  async getOverdueTasks(@Request() req, @Query('userId') userId?: string) {
    return this.taskService.getOverdueTasks(req.user.tenantId, userId);
  }

  /**
   * Get upcoming tasks
   */
  @Get('status/upcoming')
  async getUpcomingTasks(
    @Request() req,
    @Query('days') days?: string,
    @Query('userId') userId?: string,
  ) {
    return this.taskService.getUpcomingTasks(
      req.user.tenantId,
      days ? parseInt(days) : 7,
      userId,
    );
  }

  /**
   * Get task statistics for a user
   */
  @Get('stats/user/:userId')
  async getUserTaskStats(@Request() req, @Param('userId') userId: string) {
    return this.taskService.getUserTaskStats(req.user.tenantId, userId);
  }
}
