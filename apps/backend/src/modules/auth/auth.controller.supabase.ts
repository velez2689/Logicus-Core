import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  Headers,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.supabase';
import { LoginDto } from './dto/login.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { SupabaseAuthGuard } from './guards/supabase-auth.guard';

interface AuthRequest {
  user: {
    userId: string;
    email: string;
    tenantId: string;
  };
  body: any;
}

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup/:tenantId')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user with Supabase' })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
    schema: {
      example: {
        message: 'Sign up successful',
        user: {
          id: 'uuid',
          email: 'user@example.com',
          firstName: 'John',
          lastName: 'Doe',
          createdAt: '2024-11-30T00:00:00Z',
        },
      },
    },
  })
  async signUp(@Body() dto: SignUpDto, @Req() req) {
    const tenantId = req.params.tenantId;
    return this.authService.signUp(tenantId, dto);
  }

  @Post('login/:tenantId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'User login via Supabase' })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
    schema: {
      example: {
        accessToken: 'supabase_jwt_token',
        refreshToken: 'supabase_refresh_token',
        user: {
          id: 'uuid',
          email: 'user@example.com',
          firstName: 'John',
          lastName: 'Doe',
          roles: ['Admin'],
        },
      },
    },
  })
  async login(@Body() dto: LoginDto, @Req() req) {
    const tenantId = req.params.tenantId;
    return this.authService.login(tenantId, dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh Supabase access token' })
  @ApiResponse({
    status: 200,
    description: 'Access token refreshed successfully',
    schema: {
      example: {
        accessToken: 'new_supabase_jwt_token',
        refreshToken: 'new_supabase_refresh_token',
      },
    },
  })
  async refresh(
    @Body('refreshToken') refreshToken: string,
    @Req() req,
  ) {
    const tenantId = req.headers['x-tenant-id'] || req.body.tenantId;
    return this.authService.refreshAccessToken(refreshToken, tenantId);
  }

  @Post('logout')
  @UseGuards(SupabaseAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'User logout' })
  @ApiResponse({
    status: 200,
    description: 'Logged out successfully',
  })
  async logout(@Req() req: AuthRequest) {
    return this.authService.logout(req.user.userId, req.user.tenantId);
  }

  @Post('me')
  @UseGuards(SupabaseAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get current user info (Supabase)' })
  @ApiResponse({
    status: 200,
    description: 'Current user information',
  })
  async getCurrentUser(@Headers('authorization') auth: string) {
    const token = auth?.replace('Bearer ', '');
    if (!token) {
      throw new Error('No token provided');
    }
    return this.authService.getCurrentUser(token);
  }
}
