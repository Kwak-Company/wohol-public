import { CaseStatus } from '../case.constants';
import { VisaCaseEntity } from '../entities/visa-case.entity';

export interface CaseResponseDto {
  id: string;
  visaStage: number;
  appliedOn: string;
  medicalWorkPlanned: boolean;
  status: CaseStatus;
  approvedOn: string | null;
  lastPendingConfirmedOn: string | null;
  jobConfirmed: boolean | null;
  jobStartOn: string | null;
  urgentRequest: boolean | null;
  healthExamDone: boolean | null;
  additionalDocuments: boolean | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

const timestamp = (value: Date | string | null): string | null =>
  value == null ? null : value instanceof Date ? value.toISOString() : value;

export function toCaseResponse(row: VisaCaseEntity): CaseResponseDto {
  return {
    id: row.id,
    visaStage: row.visa_stage,
    appliedOn: row.applied_on,
    medicalWorkPlanned: row.medical_work_planned,
    status: row.status,
    approvedOn: row.approved_on,
    lastPendingConfirmedOn: row.last_pending_confirmed_on,
    jobConfirmed: row.job_confirmed,
    jobStartOn: row.job_start_on,
    urgentRequest: row.urgent_request,
    healthExamDone: row.health_exam_done,
    additionalDocuments: row.additional_documents,
    version: row.version,
    createdAt: timestamp(row.created_at)!,
    updatedAt: timestamp(row.updated_at)!,
    deletedAt: timestamp(row.deleted_at),
  };
}

export interface CaseEnvelopeResponseDto {
  case: CaseResponseDto;
}
export interface MyCasesResponseDto {
  cases: CaseResponseDto[];
}
