import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import Redis from 'ioredis';
import { PrismaService } from '../../database/prisma.service';
import { AppConfig } from '../../config/configuration';
import { JwtPayload } from '../../common/decorators/current-user.decorator';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

export interface TokenPair {
  access_token: string;
  refresh_token: string;
}

export interface AuthResponse extends TokenPair {
  user: {
    id: string;
    email: string;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  createdAt: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly redis: Redis;
  private readonly REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<AppConfig>,
  ) {
    const redisUrl =
      this.configService.get<AppConfig['redis']>('redis')?.url ?? 'redis://localhost:6379';
    this.redis = new Redis(redisUrl);
    this.redis.on('error', (err: Error) => {
      this.logger.error(`Redis connection error: ${err.message}`);
    });
  }

  async register(dto: RegisterDto, res: Response): Promise<AuthResponse> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash },
    });

    const tokens = await this.generateTokens(user.id, user.email);
    this.setTokenCookies(res, tokens);

    return {
      ...tokens,
      user: { id: user.id, email: user.email },
    };
  }

  async login(dto: LoginDto, res: Response): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    const isPasswordValid = user ? await bcrypt.compare(dto.password, user.passwordHash) : false;

    if (!user || !isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.generateTokens(user.id, user.email);
    this.setTokenCookies(res, tokens);

    return {
      ...tokens,
      user: { id: user.id, email: user.email },
    };
  }

  async refresh(refreshToken: string, res: Response): Promise<TokenPair> {
    let payload: JwtPayload;
    const jwtConfig = this.configService.get<AppConfig['jwt']>('jwt');
    const refreshSecret = jwtConfig?.refreshSecret ?? 'change_me_refresh_secret';

    try {
      payload = this.jwtService.verify<JwtPayload>(refreshToken, { secret: refreshSecret });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash = this.hashToken(refreshToken);
    const redisKey = `refresh_token:${payload.sub}:${tokenHash}`;
    const storedValue = await this.redis.get(redisKey);

    if (!storedValue) {
      throw new UnauthorizedException('Refresh token expired');
    }

    await this.redis.del(redisKey);

    const tokens = await this.generateTokens(payload.sub, payload.email);
    this.setTokenCookies(res, tokens);

    return tokens;
  }

  async logout(userId: string, refreshToken: string | undefined, res: Response): Promise<void> {
    if (refreshToken) {
      const tokenHash = this.hashToken(refreshToken);
      const redisKey = `refresh_token:${userId}:${tokenHash}`;
      await this.redis.del(redisKey);
    }

    res.clearCookie('access_token', { httpOnly: true, sameSite: 'lax' });
    res.clearCookie('refresh_token', { httpOnly: true, sameSite: 'lax' });
  }

  async getMe(userId: string): Promise<UserProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, createdAt: true },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid token signature');
    }

    return {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
  }

  async generateTokens(userId: string, email: string): Promise<TokenPair> {
    const jwtConfig = this.configService.get<AppConfig['jwt']>('jwt');
    const accessSecret = jwtConfig?.accessSecret ?? 'change_me_access_secret';
    const refreshSecret = jwtConfig?.refreshSecret ?? 'change_me_refresh_secret';
    const accessExpiresIn = jwtConfig?.accessExpiresIn ?? '15m';
    const refreshExpiresIn = jwtConfig?.refreshExpiresIn ?? '7d';

    const payload: JwtPayload = { sub: userId, email };

    const access_token = this.jwtService.sign(payload, {
      secret: accessSecret,
      expiresIn: accessExpiresIn,
    });

    const refresh_token = this.jwtService.sign(payload, {
      secret: refreshSecret,
      expiresIn: refreshExpiresIn,
    });

    const tokenHash = this.hashToken(refresh_token);
    const redisKey = `refresh_token:${userId}:${tokenHash}`;
    await this.redis.set(redisKey, 'valid', 'EX', this.REFRESH_TOKEN_TTL_SECONDS);

    return { access_token, refresh_token };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private setTokenCookies(res: Response, tokens: TokenPair): void {
    const isProduction = this.configService.get<string>('nodeEnv') === 'production';

    res.cookie('access_token', tokens.access_token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 15 * 60 * 1000,
    });

    res.cookie('refresh_token', tokens.refresh_token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}
