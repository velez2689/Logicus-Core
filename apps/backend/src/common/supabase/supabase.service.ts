import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService implements OnModuleInit {
  private supabaseClient: SupabaseClient;
  private readonly logger = new Logger(SupabaseService.name);

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseKey = this.configService.get<string>('SUPABASE_KEY');
    const supabaseServiceKey = this.configService.get<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );

    if (!supabaseUrl || !supabaseKey) {
      this.logger.error('Supabase credentials not configured');
      throw new Error('SUPABASE_URL and SUPABASE_KEY are required');
    }

    // Use service role key for backend operations (admin privileges)
    this.supabaseClient = createClient(supabaseUrl, supabaseServiceKey || supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    this.logger.log('Supabase service initialized');
  }

  getClient(): SupabaseClient {
    return this.supabaseClient;
  }

  /**
   * Get Supabase auth admin client
   * Note: This should only be used on the backend for admin operations
   */
  getAuthClient() {
    return this.supabaseClient.auth;
  }

  /**
   * Verify access token and get user from Supabase
   */
  async verifyAccessToken(token: string) {
    try {
      const {
        data: { user },
        error,
      } = await this.supabaseClient.auth.getUser(token);

      if (error || !user) {
        this.logger.warn('Token verification failed');
        return null;
      }

      return user;
    } catch (error) {
      this.logger.error('Error verifying token:', error);
      return null;
    }
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string) {
    try {
      const { data, error } = await this.supabaseClient
        .from('users')
        .select('*')
        .eq('email', email)
        .single();

      if (error) {
        return null;
      }

      return data;
    } catch (error) {
      this.logger.error('Error fetching user by email:', error);
      return null;
    }
  }

  /**
   * Create a new auth user in Supabase
   */
  async createAuthUser(email: string, password: string) {
    try {
      const { data, error } = await this.supabaseClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true, // Auto-confirm in development
      });

      if (error) {
        this.logger.error('Error creating auth user:', error);
        return null;
      }

      return data.user;
    } catch (error) {
      this.logger.error('Error in createAuthUser:', error);
      return null;
    }
  }

  /**
   * Delete an auth user
   */
  async deleteAuthUser(userId: string) {
    try {
      const { error } = await this.supabaseClient.auth.admin.deleteUser(userId);

      if (error) {
        this.logger.error('Error deleting auth user:', error);
        return false;
      }

      return true;
    } catch (error) {
      this.logger.error('Error in deleteAuthUser:', error);
      return false;
    }
  }

  /**
   * Create user profile in database
   */
  async createUserProfile(
    supabaseUserId: string,
    tenantId: string,
    email: string,
    firstName: string,
    lastName: string,
  ) {
    try {
      const { data, error } = await this.supabaseClient
        .from('users')
        .insert({
          supabase_id: supabaseUserId,
          tenant_id: tenantId,
          email,
          first_name: firstName,
          last_name: lastName,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        this.logger.error('Error creating user profile:', error);
        return null;
      }

      return data;
    } catch (error) {
      this.logger.error('Error in createUserProfile:', error);
      return null;
    }
  }

  /**
   * Sign out user session
   */
  async signOut(accessToken: string) {
    try {
      const { error } = await this.supabaseClient.auth.signOut();

      if (error) {
        this.logger.error('Error signing out:', error);
        return false;
      }

      return true;
    } catch (error) {
      this.logger.error('Error in signOut:', error);
      return false;
    }
  }

  /**
   * Get user with role information
   */
  async getUserWithRoles(userId: string, tenantId: string) {
    try {
      const { data, error } = await this.supabaseClient
        .from('user_roles')
        .select(`
          user:users(*),
          role:roles(id, name, permissions)
        `)
        .eq('user_id', userId)
        .eq('tenant_id', tenantId);

      if (error) {
        return null;
      }

      return data;
    } catch (error) {
      this.logger.error('Error fetching user with roles:', error);
      return null;
    }
  }
}
