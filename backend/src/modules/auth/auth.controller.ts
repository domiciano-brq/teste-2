import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AuthService, AuthResponse, TokenPair, UserProfile } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser, JwtPayload } from '../../common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * POST /api/auth/register
   * Creates a new user account. Returns tokens and user profile.
   */
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    return this.authService.register(dto, res);
  }

  /**
   * POST /api/auth/login
   * Authenticates user with email/password. Rate-limited to 5 attempts/minute.
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    return this.authService.login(dto, res);
  }

  /**
   * POST /api/auth/refresh
   * Issues new token pair from a valid refresh token. Rotates the refresh token.
   */
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body() dto: RefreshDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TokenPair> {
    return this.authService.refresh(dto.refresh_token, res);
  }

  /**
   * POST /api/auth/logout
   * Clears auth cookies and invalidates the refresh token in Redis.
   */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async logout(
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ message: string }> {
    const refreshToken = req.cookies?.refresh_token as string | undefined;
    await this.authService.logout(user.sub, refreshToken, res);
    return { message: 'Logged out successfully' };
  }

  /**
   * GET /api/auth/me
   * Returns the authenticated user profile. Protected by JWT guard.
   */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: JwtPayload): Promise<UserProfile> {
    if (!user?.sub) {
      throw new UnauthorizedException('Missing authentication token');
    }
    return this.authService.getMe(user.sub);
  }
}
