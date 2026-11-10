import {
  Body,
  Controller,
  Delete,
  forwardRef,
  Get,
  Inject,
  Patch,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { API_PATHS } from '@whol/contracts';
import type { Response } from 'express';
import { AppError, bad } from '../errors';
import { exactObject } from '../validation';
import { accessToken, AuthService, clearAuthCookies, CookieRequest } from '../auth/auth.service';
import { UsersService } from './users.service';
import { birthFieldValue, genderValue, nicknameValue } from './user.constants';
import { toUserResponse } from './dto/user.response.dto';
import {
  DeleteAccountResponseDto,
  NicknameAvailabilityResponseDto,
  UpdateProfileRequestDto,
} from './dto/user-write.request.dto';

@Controller(API_PATHS.users.root)
export class UsersController {
  constructor(
    @Inject(forwardRef(() => AuthService)) private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  @Get(API_PATHS.users.me)
  async me(@Req() req: CookieRequest, @Res({ passthrough: true }) res: Response) {
    const { sub } = accessToken(req);
    const user = await this.users.findById(sub);
    if (!user) throw new AppError('UNAUTHENTICATED', 401, 'User not found');
    res.set('Cache-Control', 'private, no-store');
    return toUserResponse(user);
  }

  @Patch(API_PATHS.users.me)
  async updateMe(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Body() body: UpdateProfileRequestDto | unknown,
  ) {
    const { sub } = accessToken(req);
    await this.auth.csrf(req);
    const value = exactObject(body, [
      'livesInAustralia',
      'nickname',
      'gender',
      'birthYear',
      'birthMonth',
      'birthDay',
    ]);
    if (Object.keys(value).length === 0)
      throw bad(
        'body',
        'livesInAustralia, nickname, gender, birthYear/birthMonth/birthDay 중 하나는 필요',
      );
    if (value.livesInAustralia !== undefined && typeof value.livesInAustralia !== 'boolean')
      throw bad('livesInAustralia', 'boolean required');
    const nickname = value.nickname !== undefined ? nicknameValue(value.nickname) : undefined;
    const gender = value.gender !== undefined ? genderValue(value.gender) : undefined;
    const birthYear =
      value.birthYear !== undefined
        ? birthFieldValue('birthYear', value.birthYear, 1900, 2100)
        : undefined;
    const birthMonth =
      value.birthMonth !== undefined
        ? birthFieldValue('birthMonth', value.birthMonth, 1, 12)
        : undefined;
    const birthDay =
      value.birthDay !== undefined ? birthFieldValue('birthDay', value.birthDay, 1, 31) : undefined;
    const user = await this.users.updateProfile(sub, {
      livesInAustralia: value.livesInAustralia as boolean | undefined,
      nickname,
      gender,
      birthYear,
      birthMonth,
      birthDay,
    });
    res.set('Cache-Control', 'private, no-store');
    return toUserResponse(user);
  }

  @Delete(API_PATHS.users.me)
  async deleteMe(@Req() req: CookieRequest, @Res({ passthrough: true }) res: Response) {
    const { sub } = accessToken(req);
    await this.auth.csrf(req);
    await this.users.deleteAccount(sub);
    await this.auth.revokeAllSessions(sub);
    clearAuthCookies(res);
    res.set('Cache-Control', 'private, no-store');
    return { deleted: true } satisfies DeleteAccountResponseDto;
  }

  @Get(API_PATHS.users.nicknameAvailability)
  async nicknameAvailability(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Query('nickname') nickname: unknown,
  ) {
    accessToken(req);
    const available = await this.users.nicknameAvailable(nicknameValue(nickname));
    res.set('Cache-Control', 'private, no-store');
    return { available } satisfies NicknameAvailabilityResponseDto;
  }
}
