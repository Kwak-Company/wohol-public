export interface StatusQueryDto {
  visaStage?: string;
}
export interface PublicCasesQueryDto extends StatusQueryDto {
  medicalWorkPlanned: 'true' | 'false';
  appliedOn: string;
  cursor?: string;
  limit?: string;
}
