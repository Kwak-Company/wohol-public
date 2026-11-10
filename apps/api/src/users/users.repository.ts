import { Injectable } from '@nestjs/common';
import { AppError, bad } from '../errors';
import { transaction } from '../db';
import { UserEntity } from './entities/user.entity';
import { AUTH_PROVIDER, NICKNAME_CHANGE_COOLDOWN_DAYS, UserGender } from './user.constants';
import { prisma } from '../prisma';
import { Prisma } from '../generated/prisma/client';

const SELECT_FIELDS = {
  id: true,
  gender: true,
  lives_in_australia: true,
  is_admin: true,
  nickname: true,
  birth_year: true,
  birth_month: true,
  birth_day: true,
} as const;

const COOLDOWN_MS = NICKNAME_CHANGE_COOLDOWN_DAYS * 86400000;

export interface KakaoProfileFields {
  gender: string | null;
  birthYear: number | null;
  birthMonth: number | null;
  birthDay: number | null;
}

export interface ProfileUpdate {
  livesInAustralia?: boolean;
  nickname?: string;
  gender?: UserGender;
  birthYear?: number;
  birthMonth?: number;
  birthDay?: number;
}

@Injectable()
export class UsersRepository {
  async user(id: string): Promise<UserEntity | null> {
    const user = await prisma().user.findUnique({ where: { id }, select: SELECT_FIELDS });
    return user as UserEntity | null;
  }

  async nicknameTaken(nickname: string): Promise<boolean> {
    const existing = await prisma().user.findFirst({
      where: { nickname, deleted_at: null },
      select: { id: true },
    });
    return existing !== null;
  }

  /**
   * 회원 행은 소프트 삭제로 남기므로 외래 키 연쇄 삭제가 일어나지 않는다.
   * 세컨 비자 계산기 기록은 탈퇴 시 지워야 하므로(PRD-second-visa-calculator F5) 같은 트랜잭션에서 지운다.
   * 회원 행을 먼저 갱신해 동시에 들어온 계산기 기록 만들기(회원 행 FOR SHARE)와 순서가 정해지게 한다.
   */
  async softDelete(id: string): Promise<void> {
    await prisma().$transaction([
      prisma().user.update({ where: { id }, data: { deleted_at: new Date() } }),
      prisma().secondVisaCalculatorRecord.deleteMany({ where: { user_id: id } }),
    ]);
  }

  async updateProfile(id: string, update: ProfileUpdate): Promise<UserEntity> {
    const current = await prisma().user.findUnique({
      where: { id },
      select: {
        nickname: true,
        nickname_changed_at: true,
        birth_year: true,
        birth_month: true,
        birth_day: true,
      },
    });
    if (!current) throw new AppError('NOT_FOUND', 404, 'User not found');

    const data: Prisma.UserUpdateInput = {};
    if (update.livesInAustralia !== undefined) data.lives_in_australia = update.livesInAustralia;
    if (update.gender !== undefined) data.gender = update.gender;

    if (update.nickname !== undefined) {
      if (current.nickname !== null && current.nickname_changed_at) {
        const nextChangeAt = current.nickname_changed_at.getTime() + COOLDOWN_MS;
        if (Date.now() < nextChangeAt) {
          throw new AppError(
            'CONFLICT',
            409,
            `닉네임은 ${NICKNAME_CHANGE_COOLDOWN_DAYS}일에 한 번만 바꿀 수 있어요`,
          );
        }
      }
      data.nickname = update.nickname;
      data.nickname_changed_at = new Date();
    }

    const birthFieldsGiven = [update.birthYear, update.birthMonth, update.birthDay];
    if (birthFieldsGiven.some((value) => value !== undefined)) {
      if (
        current.birth_year !== null ||
        current.birth_month !== null ||
        current.birth_day !== null
      ) {
        throw new AppError('CONFLICT', 409, '생년월일은 한 번 등록하면 바꿀 수 없어요');
      }
      if (birthFieldsGiven.some((value) => value === undefined)) {
        throw bad('birth', '연·월·일을 모두 함께 입력해야 해요');
      }
      data.birth_year = update.birthYear;
      data.birth_month = update.birthMonth;
      data.birth_day = update.birthDay;
    }

    try {
      const user = await prisma().user.update({ where: { id }, data, select: SELECT_FIELDS });
      return user as UserEntity;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError('CONFLICT', 409, 'nickname already taken');
      }
      throw error;
    }
  }

  async userForKakao(subject: string, profile: KakaoProfileFields): Promise<string> {
    return transaction(async (client) => {
      await client.query(
        `SELECT pg_advisory_xact_lock(hashtext('${AUTH_PROVIDER.KAKAO}:' || $1))`,
        [subject],
      );
      const existing = await client.query(
        `SELECT u.id, u.deleted_at FROM users u JOIN user_oauth_accounts o ON o.user_id=u.id WHERE o.provider='${AUTH_PROVIDER.KAKAO}' AND o.provider_subject=$1 FOR UPDATE OF u`,
        [subject],
      );
      if (existing.rowCount) {
        if (existing.rows[0].deleted_at) throw new AppError('FORBIDDEN', 403, 'Account deleted');
        const id = existing.rows[0].id as string;
        if (profile.gender)
          await client.query('UPDATE users SET gender=$2,updated_at=now() WHERE id=$1', [
            id,
            profile.gender,
          ]);
        if (profile.birthYear && profile.birthMonth && profile.birthDay)
          await client.query(
            'UPDATE users SET birth_year=$2,birth_month=$3,birth_day=$4,updated_at=now() WHERE id=$1',
            [id, profile.birthYear, profile.birthMonth, profile.birthDay],
          );
        return id;
      }
      const user = await client.query(
        'INSERT INTO users(gender,birth_year,birth_month,birth_day) VALUES($1,$2,$3,$4) RETURNING id',
        [profile.gender, profile.birthYear, profile.birthMonth, profile.birthDay],
      );
      await client.query(
        `INSERT INTO user_oauth_accounts(user_id,provider,provider_subject) VALUES($1,'${AUTH_PROVIDER.KAKAO}',$2)`,
        [user.rows[0].id, subject],
      );
      return user.rows[0].id as string;
    });
  }
}
