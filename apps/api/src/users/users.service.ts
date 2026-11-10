import { Injectable, Optional } from '@nestjs/common';
import { PublicStatusCache } from '../status/status.cache';
import { KakaoProfileFields, ProfileUpdate, UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly repository: UsersRepository,
    @Optional() private readonly statusCache?: PublicStatusCache,
  ) {}
  findById(id: string) {
    return this.repository.user(id);
  }
  async findOrCreateKakao(subject: string, profile: KakaoProfileFields) {
    const id = await this.repository.userForKakao(subject, profile);
    // 로그인할 때 카카오 성별로 기존 회원 성별을 갱신할 수 있다.
    if (profile.gender) this.statusCache?.invalidate();
    return id;
  }
  async updateProfile(id: string, update: ProfileUpdate) {
    const user = await this.repository.updateProfile(id, update);
    // 회원 사례의 공개 성별은 프로필 성별을 따르므로 현황 캐시를 비운다.
    if (update.gender !== undefined) this.statusCache?.invalidate();
    return user;
  }
  async nicknameAvailable(nickname: string) {
    return !(await this.repository.nicknameTaken(nickname));
  }
  deleteAccount(id: string) {
    return this.repository.softDelete(id);
  }
}
