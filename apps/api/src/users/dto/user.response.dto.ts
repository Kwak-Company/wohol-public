import { UserGender } from '../user.constants';
import { UserEntity } from '../entities/user.entity';

export interface UserResponseDto {
  id: string;
  gender: UserGender | null;
  livesInAustralia: boolean | null;
  isAdmin: boolean;
  nickname: string | null;
  birthYear: number | null;
  birthMonth: number | null;
  birthDay: number | null;
}

export function toUserResponse(user: UserEntity): UserResponseDto {
  return {
    id: user.id,
    gender: user.gender,
    livesInAustralia: user.lives_in_australia,
    isAdmin: user.is_admin,
    nickname: user.nickname,
    birthYear: user.birth_year,
    birthMonth: user.birth_month,
    birthDay: user.birth_day,
  };
}
