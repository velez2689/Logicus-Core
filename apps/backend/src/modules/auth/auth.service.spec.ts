import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthService } from './auth.service.supabase';
import { SupabaseService } from '../../common/supabase/supabase.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SignUpDto } from './dto/sign-up.dto';
import { LoginDto } from './dto/login.dto';

describe('AuthService (Supabase)', () => {
  let service: AuthService;
  let supabaseService: SupabaseService;
  let prismaService: PrismaService;

  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
    supabase_id: 'supabase-123',
    tenant_id: 'tenant-123',
    first_name: 'John',
    last_name: 'Doe',
    is_active: true,
    email_verified: false,
    created_at: new Date(),
    updated_at: new Date(),
    last_login_at: null,
  };

  const mockSupabaseUser = {
    id: 'supabase-123',
    email: 'test@example.com',
    created_at: new Date().toISOString(),
  };

  const mockSession = {
    access_token: 'access-token',
    refresh_token: 'refresh-token',
    user: mockSupabaseUser,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: SupabaseService,
          useValue: {
            createAuthUser: jest.fn(),
            createUserProfile: jest.fn(),
            deleteAuthUser: jest.fn(),
            getClient: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            user: {
              findUnique: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    supabaseService = module.get<SupabaseService>(SupabaseService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('signUp', () => {
    it('should create a new user successfully', async () => {
      const signUpDto: SignUpDto = {
        email: 'newuser@example.com',
        password: 'TestPassword123!',
        firstName: 'John',
        lastName: 'Doe',
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(null);
      jest.spyOn(supabaseService, 'createAuthUser').mockResolvedValue(mockSupabaseUser);
      jest.spyOn(supabaseService, 'createUserProfile').mockResolvedValue(mockUser);

      const result = await service.signUp('tenant-123', signUpDto);

      expect(result.message).toBe('Sign up successful');
      expect(result.user.email).toBe(mockUser.email);
      expect(supabaseService.createAuthUser).toHaveBeenCalledWith(
        signUpDto.email,
        signUpDto.password,
      );
    });

    it('should throw ConflictException if user already exists', async () => {
      const signUpDto: SignUpDto = {
        email: 'existing@example.com',
        password: 'TestPassword123!',
        firstName: 'John',
        lastName: 'Doe',
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      await expect(service.signUp('tenant-123', signUpDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should rollback if user profile creation fails', async () => {
      const signUpDto: SignUpDto = {
        email: 'newuser@example.com',
        password: 'TestPassword123!',
        firstName: 'John',
        lastName: 'Doe',
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(null);
      jest.spyOn(supabaseService, 'createAuthUser').mockResolvedValue(mockSupabaseUser);
      jest.spyOn(supabaseService, 'createUserProfile').mockResolvedValue(null);
      jest.spyOn(supabaseService, 'deleteAuthUser').mockResolvedValue(true);

      await expect(service.signUp('tenant-123', signUpDto)).rejects.toThrow();
      expect(supabaseService.deleteAuthUser).toHaveBeenCalledWith(mockSupabaseUser.id);
    });
  });

  describe('login', () => {
    it('should login user and return tokens', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'TestPassword123!',
      };

      const supabaseClient = {
        auth: {
          signInWithPassword: jest
            .fn()
            .mockResolvedValue({ data: mockSession, error: null }),
        },
      };

      jest.spyOn(supabaseService, 'getClient').mockReturnValue(supabaseClient);
      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue({
        ...mockUser,
        userRoles: [
          {
            role: {
              id: 'role-123',
              name: 'Admin',
              permissions: [],
            },
          },
        ],
      });
      jest.spyOn(prismaService.user, 'update').mockResolvedValue(mockUser);

      const result = await service.login('tenant-123', loginDto);

      expect(result.accessToken).toBe(mockSession.access_token);
      expect(result.refreshToken).toBe(mockSession.refresh_token);
      expect(result.user.email).toBe(mockUser.email);
    });

    it('should throw UnauthorizedException for invalid credentials', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'WrongPassword',
      };

      const supabaseClient = {
        auth: {
          signInWithPassword: jest
            .fn()
            .mockResolvedValue({ data: null, error: new Error('Invalid credentials') }),
        },
      };

      jest.spyOn(supabaseService, 'getClient').mockReturnValue(supabaseClient);

      await expect(service.login('tenant-123', loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if user is inactive', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'TestPassword123!',
      };

      const supabaseClient = {
        auth: {
          signInWithPassword: jest
            .fn()
            .mockResolvedValue({ data: mockSession, error: null }),
        },
      };

      jest.spyOn(supabaseService, 'getClient').mockReturnValue(supabaseClient);
      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue({
        ...mockUser,
        is_active: false,
      });

      await expect(service.login('tenant-123', loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('refreshAccessToken', () => {
    it('should refresh access token successfully', async () => {
      const refreshToken = 'refresh-token';

      const supabaseClient = {
        auth: {
          refreshSession: jest.fn().mockResolvedValue({
            data: {
              session: {
                access_token: 'new-access-token',
                refresh_token: 'new-refresh-token',
              },
            },
            error: null,
          }),
        },
      };

      jest.spyOn(supabaseService, 'getClient').mockReturnValue(supabaseClient);

      const result = await service.refreshAccessToken(refreshToken, 'tenant-123');

      expect(result.accessToken).toBe('new-access-token');
      expect(result.refreshToken).toBe('new-refresh-token');
    });

    it('should throw UnauthorizedException for invalid refresh token', async () => {
      const refreshToken = 'invalid-token';

      const supabaseClient = {
        auth: {
          refreshSession: jest.fn().mockResolvedValue({
            data: null,
            error: new Error('Invalid token'),
          }),
        },
      };

      jest.spyOn(supabaseService, 'getClient').mockReturnValue(supabaseClient);

      await expect(
        service.refreshAccessToken(refreshToken, 'tenant-123'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should logout user successfully', async () => {
      const supabaseClient = {
        auth: {
          signOut: jest.fn().mockResolvedValue({ error: null }),
        },
      };

      jest.spyOn(supabaseService, 'getClient').mockReturnValue(supabaseClient);

      const result = await service.logout('user-123', 'tenant-123');

      expect(result.message).toBe('Logged out successfully');
    });

    it('should throw BadRequestException on logout error', async () => {
      const supabaseClient = {
        auth: {
          signOut: jest
            .fn()
            .mockResolvedValue({ error: new Error('Logout failed') }),
        },
      };

      jest.spyOn(supabaseService, 'getClient').mockReturnValue(supabaseClient);

      await expect(service.logout('user-123', 'tenant-123')).rejects.toThrow();
    });
  });

  describe('getCurrentUser', () => {
    it('should return current user profile', async () => {
      const token = 'valid-token';

      const supabaseClient = {
        auth: {
          getUser: jest
            .fn()
            .mockResolvedValue({ data: { user: mockSupabaseUser }, error: null }),
        },
      };

      jest.spyOn(supabaseService, 'getClient').mockReturnValue(supabaseClient);
      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue({
        ...mockUser,
        userRoles: [
          {
            role: {
              id: 'role-123',
              name: 'Admin',
              permissions: [],
            },
          },
        ],
      });

      const result = await service.getCurrentUser(token);

      expect(result.user.email).toBe(mockUser.email);
      expect(result.user.roles).toContain('Admin');
    });

    it('should throw UnauthorizedException for invalid token', async () => {
      const token = 'invalid-token';

      const supabaseClient = {
        auth: {
          getUser: jest
            .fn()
            .mockResolvedValue({ data: null, error: new Error('Invalid token') }),
        },
      };

      jest.spyOn(supabaseService, 'getClient').mockReturnValue(supabaseClient);

      await expect(service.getCurrentUser(token)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
