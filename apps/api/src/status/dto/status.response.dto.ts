import { CaseStatus } from '../../cases/case.constants';

export interface GenderCountsDto {
  male: number;
  female: number;
  unknown: number;
}
export interface StatusDayResponseDto {
  appliedOn: string;
  approvedCount: number;
  pendingCount: number;
  latestApprovedOn: string | null;
  approvedGender: GenderCountsDto;
  pendingGender: GenderCountsDto;
}
export interface StatusGroupResponseDto {
  medicalWorkPlanned: boolean;
  latestApprovedAppliedOn: string | null;
  latestApprovedOn: string | null;
  averageApprovalDays: number | null;
  approvalSampleCount: number;
  approvedGender: GenderCountsDto;
  pendingGender: GenderCountsDto;
  todayApprovals: { appliedOn: string; count: number }[];
  days: StatusDayResponseDto[];
}
export interface StatusResponseDto {
  asOfDate: string;
  visaStage: number;
  groups: StatusGroupResponseDto[];
  notice: string;
}
export interface PublicCaseResponseDto {
  id: string;
  status: CaseStatus;
  gender: 'male' | 'female' | null;
  appliedOn: string;
  approvedOn: string | null;
  lastPendingConfirmedOn: string | null;
}
export interface PublicCasesResponseDto {
  asOfDate: string;
  cases: PublicCaseResponseDto[];
  nextCursor: string | null;
}
