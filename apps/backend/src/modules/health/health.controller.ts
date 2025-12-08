import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HealthService } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Check API health status' })
  @ApiResponse({
    status: 200,
    description: 'API is healthy',
    schema: {
      example: {
        status: 'ok',
        timestamp: '2024-11-30T00:00:00Z',
        uptime: 1234.56,
        database: 'connected',
        environment: 'development',
      },
    },
  })
  async checkHealth() {
    return this.healthService.getHealth();
  }

  @Get('ready')
  @ApiOperation({ summary: 'Check if API is ready to accept requests' })
  @ApiResponse({
    status: 200,
    description: 'API is ready',
  })
  async checkReady() {
    return this.healthService.isReady();
  }
}
