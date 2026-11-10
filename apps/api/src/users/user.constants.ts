import { bad } from '../errors';

export const USER_GENDER = { MALE: 'male', FEMALE: 'female' } as const;
export type UserGender = (typeof USER_GENDER)[keyof typeof USER_GENDER];
export const AUTH_PROVIDER = { KAKAO: 'kakao' } as const;

const NICKNAME_PATTERN = /^[a-zA-Z0-9가-힣_]{2,20}$/;
export const NICKNAME_CHANGE_COOLDOWN_DAYS = 7;

export function nicknameValue(value: unknown): string {
  if (typeof value !== 'string' || !NICKNAME_PATTERN.test(value))
    throw bad('nickname', '2-20자, 한글/영문/숫자/밑줄만 사용 가능');
  return value;
}

export function genderValue(value: unknown): UserGender {
  if (value !== USER_GENDER.MALE && value !== USER_GENDER.FEMALE)
    throw bad('gender', 'male 또는 female만 사용 가능');
  return value;
}

export function birthFieldValue(field: string, value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max)
    throw bad(field, `${min}-${max} 사이 정수만 사용 가능`);
  return value;
}
