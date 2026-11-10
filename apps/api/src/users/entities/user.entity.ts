import { UserGender } from '../user.constants';
/** PostgreSQL users row returned by the profile query. */
export interface UserEntity {
  id: string;
  gender: UserGender | null;
  lives_in_australia: boolean | null;
  is_admin: boolean;
  nickname: string | null;
  birth_year: number | null;
  birth_month: number | null;
  birth_day: number | null;
}
