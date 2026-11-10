export interface UpdateProfileRequestDto {
  livesInAustralia?: boolean;
  nickname?: string;
  birthYear?: number;
  birthMonth?: number;
  birthDay?: number;
}

export interface NicknameAvailabilityResponseDto {
  available: boolean;
}

export interface DeleteAccountResponseDto {
  deleted: true;
}
