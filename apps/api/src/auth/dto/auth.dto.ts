export interface KakaoStartQueryDto {
  returnTo?: string;
}
export interface KakaoCallbackQueryDto {
  code: string;
  state: string;
}
export interface CsrfResponseDto {
  token: string;
}
