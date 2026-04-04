import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Response } from 'express';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../../database/prisma.service';

// Mock ioredis
jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => ({
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
    on: jest.fn(),
  }));
});

const mockUser = {
  id: 'user-uuid-123',
  email: 'test@example.com',
  passwordHash: '',
  name: null,
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: new Date('2024-01-01T00:00:00.000Z'),
};

const mockPrismaService = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
};

const mockJwtService = {
  sign: jest.fn().mockReturnValue('mock-token'),
  verify: jest.fn(),
};

const mockConfigService = {
  get: jest.fn().mockImplementation((key: string) => {
    const config: Record<string, unknown> = {
      redis: { url: 'redis://localhost:6379' },
      jwt: {
        accessSecret: 'test-access-secret',
        refreshSecret: 'test-refresh-secret',
        accessExpiresIn: '15m',
        refreshExpiresIn: '7d',
      },
      nodeEnv: 'test',
    };
    return config[key];
  }),
};

const mockResponse = {
  cookie: jest.fn(),
  clearCookie: jest.fn(),
} as unknown as Response;

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    jest.clearAllMocks();

    // Reset default mock implementations
    mockJwtService.sign.mockReturnValue('mock-token');
  });

  describe('register()', () => {
    it('should hash password before storing in the database', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockImplementation(
        (args: { data: { email: string; passwordHash: string } }) => {
          expect(args.data.passwordHash).not.toBe('PlainPassword1!');
          expect(args.data.passwordHash).toMatch(/^\$2[ab]\$10\$/);
          return Promise.resolve({
            ...mockUser,
            email: args.data.email,
            passwordHash: args.data.passwordHash,
          });
        },
      );

      const result = await service.register(
        { email: 'new@example.com', password: 'PlainPassword1!' },
        mockResponse,
      );

      expect(mockPrismaService.user.create).toHaveBeenCalledTimes(1);
      expect(result.user.email).toBe('new@example.com');
      expect(result.access_token).toBe('mock-token');
      expect(result.refresh_token).toBe('mock-token');
    });

    it('should throw ConflictException when email is already registered', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        service.register({ email: 'test@example.com', password: 'PlainPassword1!' }, mockResponse),
      ).rejects.toThrow(ConflictException);

      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
    });

    it('should set HTTP-only cookies on successful registration', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue(mockUser);

      await service.register(
        { email: 'new@example.com', password: 'PlainPassword1!' },
        mockResponse,
      );

      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'access_token',
        expect.any(String),
        expect.objectContaining({ httpOnly: true, sameSite: 'lax' }),
      );
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'refresh_token',
        expect.any(String),
        expect.objectContaining({ httpOnly: true, sameSite: 'lax' }),
      );
    });
  });

  describe('login()', () => {
    it('should return 401 when password is wrong', async () => {
      const hashedPassword = await bcrypt.hash('CorrectPass1!', 10);
      mockPrismaService.user.findUnique.mockResolvedValue({
        ...mockUser,
        passwordHash: hashedPassword,
      });

      await expect(
        service.login({ email: 'test@example.com', password: 'WrongPassword1!' }, mockResponse),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return 401 when user does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login(
          { email: 'nonexistent@example.com', password: 'AnyPassword1!' },
          mockResponse,
        ),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return tokens and user on valid credentials', async () => {
      const hashedPassword = await bcrypt.hash('CorrectPass1!', 10);
      mockPrismaService.user.findUnique.mockResolvedValue({
        ...mockUser,
        passwordHash: hashedPassword,
      });

      const result = await service.login(
        { email: 'test@example.com', password: 'CorrectPass1!' },
        mockResponse,
      );

      expect(result.user.email).toBe('test@example.com');
      expect(result.access_token).toBe('mock-token');
      expect(result.refresh_token).toBe('mock-token');
    });

    it('should use same error message for wrong password and unknown user (prevent enumeration)', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      let errorMessageForUnknownUser = '';
      try {
        await service.login(
          { email: 'unknown@example.com', password: 'AnyPass1!' },
          mockResponse,
        );
      } catch (e) {
        if (e instanceof UnauthorizedException) {
          const response = e.getResponse() as { message: string };
          errorMessageForUnknownUser = response.message;
        }
      }

      const hashedPassword = await bcrypt.hash('CorrectPass1!', 10);
      mockPrismaService.user.findUnique.mockResolvedValue({
        ...mockUser,
        passwordHash: hashedPassword,
      });
      let errorMessageForWrongPassword = '';
      try {
        await service.login(
          { email: 'test@example.com', password: 'WrongPass1!' },
          mockResponse,
        );
      } catch (e) {
        if (e instanceof UnauthorizedException) {
          const response = e.getResponse() as { message: string };
          errorMessageForWrongPassword = response.message;
        }
      }

      expect(errorMessageForUnknownUser).toBe(errorMessageForWrongPassword);
    });
  });

  describe('refresh()', () => {
    it('should throw UnauthorizedException when token is invalid', async () => {
      mockJwtService.verify.mockImplementation(() => {
        throw new Error('invalid token');
      });

      await expect(service.refresh('invalid-token', mockResponse)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when token is not in Redis', async () => {
      mockJwtService.verify.mockReturnValue({ sub: 'user-id', email: 'test@example.com' });

      // Redis get returns null (token not found)
      const redisInstance = (service as unknown as { redis: { get: jest.Mock } }).redis;
      redisInstance.get = jest.fn().mockResolvedValue(null);

      await expect(service.refresh('valid-but-revoked-token', mockResponse)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('logout()', () => {
    it('should clear cookies on logout', async () => {
      await service.logout('user-id', 'some-refresh-token', mockResponse);

      expect(mockResponse.clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.objectContaining({ httpOnly: true }),
      );
      expect(mockResponse.clearCookie).toHaveBeenCalledWith(
        'refresh_token',
        expect.objectContaining({ httpOnly: true }),
      );
    });
  });

  describe('getMe()', () => {
    it('should return user profile when user exists', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: mockUser.id,
        email: mockUser.email,
        createdAt: mockUser.createdAt,
      });

      const result = await service.getMe(mockUser.id);

      expect(result.id).toBe(mockUser.id);
      expect(result.email).toBe(mockUser.email);
      expect(result.createdAt).toBe(mockUser.createdAt.toISOString());
    });

    it('should throw UnauthorizedException when user is not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.getMe('nonexistent-id')).rejects.toThrow(UnauthorizedException);
    });
  });
});
