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
import { ContactService } from '../services/contact.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('crm/contacts')
@UseGuards(AuthGuard('jwt'))
export class ContactController {
  constructor(private contactService: ContactService) {}

  /**
   * Create a new contact
   */
  @Post()
  async create(@Request() req, @Body() createContactDto: any) {
    return this.contactService.create(req.user.tenantId, createContactDto);
  }

  /**
   * Get contact by ID
   */
  @Get(':id')
  async findOne(@Request() req, @Param('id') id: string) {
    return this.contactService.findOne(req.user.tenantId, id);
  }

  /**
   * Get all contacts with pagination and filtering
   */
  @Get()
  async findAll(
    @Request() req,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('accountId') accountId?: string,
    @Query('status') status?: string,
    @Query('isPrimary') isPrimary?: string,
    @Query('jobTitle') jobTitle?: string,
  ) {
    const filters = {
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
      ...(accountId && { accountId }),
      ...(status && { status }),
      ...(isPrimary !== undefined && { isPrimary: isPrimary === 'true' }),
      ...(jobTitle && { jobTitle }),
    };

    return this.contactService.findAll(req.user.tenantId, filters);
  }

  /**
   * Update contact
   */
  @Put(':id')
  async update(@Request() req, @Param('id') id: string, @Body() updateContactDto: any) {
    return this.contactService.update(req.user.tenantId, id, updateContactDto);
  }

  /**
   * Delete contact
   */
  @Delete(':id')
  async delete(@Request() req, @Param('id') id: string) {
    await this.contactService.delete(req.user.tenantId, id);
    return { statusCode: HttpStatus.OK, message: 'Contact deleted successfully' };
  }

  /**
   * Get contact hierarchy (reporting structure)
   */
  @Get(':id/hierarchy')
  async getHierarchy(@Request() req, @Param('id') id: string) {
    return this.contactService.getHierarchy(req.user.tenantId, id);
  }

  /**
   * Get all contacts for an account
   */
  @Get('account/:accountId/contacts')
  async getAccountContacts(
    @Request() req,
    @Param('accountId') accountId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.contactService.getAccountContacts(req.user.tenantId, accountId, {
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 20,
    });
  }

  /**
   * Set a contact as primary for their account
   */
  @Post(':id/set-primary')
  async setPrimaryContact(@Request() req, @Param('id') id: string) {
    return this.contactService.setPrimaryContact(req.user.tenantId, id);
  }

  /**
   * Deactivate a contact
   */
  @Post(':id/deactivate')
  async deactivateContact(@Request() req, @Param('id') id: string) {
    return this.contactService.deactivate(req.user.tenantId, id);
  }

  /**
   * Update communication preferences for contact
   */
  @Put(':id/communication-preferences')
  async updateCommunicationPreferences(
    @Request() req,
    @Param('id') id: string,
    @Body() preferencesDto: any,
  ) {
    const contact = await this.contactService.findOne(req.user.tenantId, id);
    const updated = await this.contactService.update(req.user.tenantId, id, {
      ...preferencesDto,
    });
    return updated;
  }
}
