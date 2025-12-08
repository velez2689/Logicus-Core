// @ts-nocheck
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '../../../common/supabase/supabase.service';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  private readonly logger = new Logger(SupabaseAuthGuard.name);

  constructor(
    private readonly supabase: SupabaseService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const auth = request.headers.authorization;

    if (!auth) {
      throw new UnauthorizedException('No authorization header');
    }

    const token = auth.replace('Bearer ', '');

    try {
      // Verify token with Supabase
      const supabaseClient = this.supabase.getClient();
      const {
        data: { user },
        error,
      } = await supabaseClient.auth.getUser(token);

      if (error || !user) {
        throw new UnauthorizedException('Invalid token');
      }

      // Get user profile from database
      const userProfile = await this.prisma.user.findUnique({
        where: { supabase_id: user.id },
        select: {
          id: true,
          email: true,
          tenant_id: true,
        },
      });

      if (!userProfile) {
        throw new UnauthorizedException('User profile not found');
      }

      // Attach user to request
      request.user = {
        userId: userProfile.id,
        email: userProfile.email,
        tenantId: userProfile.tenant_id,
        supabaseId: user.id,
      };

      return true;
    } catch (error) {
      this.logger.error('Auth guard error:', error);
      throw new UnauthorizedException('Authentication failed');
    }
  }
}
