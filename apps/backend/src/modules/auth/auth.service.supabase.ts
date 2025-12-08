// @ts-nocheck
import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '../../common/supabase/supabase.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SignUpDto } from './dto/sign-up.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly supabase: SupabaseService,
    private readonly prisma: PrismaService,
  ) {}

  async signUp(tenantId: string, dto: SignUpDto) {
    this.logger.log(`Sign up attempt for email: ${dto.email}`);

    // Check if user already exists in database
    const existingUser = await this.prisma.user.findUnique({
      where: {
        users_tenant_id_email_key: {
          tenantId,
          email: dto.email,
        },
      },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Create auth user in Supabase
    const supabaseUser = await this.supabase.createAuthUser(dto.email, dto.password);

    if (!supabaseUser) {
      throw new BadRequestException('Failed to create user in authentication service');
    }

    // Create user profile in database
    const userProfile = await this.supabase.createUserProfile(
      supabaseUser.id,
      tenantId,
      dto.email,
      dto.firstName,
      dto.lastName,
    );

    if (!userProfile) {
      // Rollback: Delete Supabase user if profile creation fails
      await this.supabase.deleteAuthUser(supabaseUser.id);
      throw new BadRequestException('Failed to create user profile');
    }

    this.logger.log(`User created successfully: ${dto.email}`);

    return {
      message: 'Sign up successful',
      user: {
        id: userProfile.id,
        email: userProfile.email,
        firstName: userProfile.first_name,
        lastName: userProfile.last_name,
        createdAt: userProfile.created_at,
      },
    };
  }

  async login(tenantId: string, dto: LoginDto) {
    this.logger.log(`Login attempt for email: ${dto.email}`);

    try {
      // Use Supabase auth to verify credentials
      const supabaseClient = this.supabase.getClient();

      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: dto.email,
        password: dto.password,
      });

      if (error || !data.user || !data.session) {
        throw new UnauthorizedException('Invalid email or password');
      }

      // Get user profile from database
      const userProfile = await this.prisma.user.findUnique({
        where: {
          users_tenant_id_email_key: {
            tenantId,
            email: dto.email,
          },
        },
        include: {
          userRoles: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  permissions: true,
                },
              },
            },
          },
        },
      });

      if (!userProfile) {
        throw new UnauthorizedException('User profile not found');
      }

      if (!userProfile.is_active) {
        throw new UnauthorizedException('User account is inactive');
      }

      // Update last login timestamp
      await this.prisma.user.update({
        where: { id: userProfile.id },
        data: { last_login_at: new Date() },
      });

      this.logger.log(`Login successful for user: ${dto.email}`);

      return {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        user: {
          id: userProfile.id,
          email: userProfile.email,
          firstName: userProfile.first_name,
          lastName: userProfile.last_name,
          roles: userProfile.userRoles.map((ur) => ur.role.name),
        },
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.error('Login error:', error);
      throw new UnauthorizedException('Authentication failed');
    }
  }

  async refreshAccessToken(refreshToken: string, tenantId: string) {
    try {
      const supabaseClient = this.supabase.getClient();

      const { data, error } = await supabaseClient.auth.refreshSession({
        refresh_token: refreshToken,
      });

      if (error || !data.session) {
        throw new UnauthorizedException('Invalid or expired refresh token');
      }

      return {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
      };
    } catch (error) {
      this.logger.error('Token refresh error:', error);
      throw new UnauthorizedException('Failed to refresh token');
    }
  }

  async logout(userId: string, tenantId: string) {
    try {
      const supabaseClient = this.supabase.getClient();
      await supabaseClient.auth.signOut();

      this.logger.log(`Logout successful for user: ${userId}`);
      return { message: 'Logged out successfully' };
    } catch (error) {
      this.logger.error('Logout error:', error);
      throw new BadRequestException('Failed to logout');
    }
  }

  async getCurrentUser(accessToken: string) {
    try {
      const supabaseClient = this.supabase.getClient();

      const {
        data: { user },
        error,
      } = await supabaseClient.auth.getUser(accessToken);

      if (error || !user) {
        throw new UnauthorizedException('Invalid token');
      }

      // Get full user profile from database
      const userProfile = await this.prisma.user.findUnique({
        where: { supabase_id: user.id },
        include: {
          userRoles: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  permissions: true,
                },
              },
            },
          },
        },
      });

      if (!userProfile) {
        throw new UnauthorizedException('User profile not found');
      }

      return {
        user: {
          id: userProfile.id,
          email: userProfile.email,
          firstName: userProfile.first_name,
          lastName: userProfile.last_name,
          roles: userProfile.userRoles.map((ur) => ur.role.name),
        },
      };
    } catch (error) {
      this.logger.error('Error fetching current user:', error);
      throw new UnauthorizedException('Failed to fetch user');
    }
  }
}
