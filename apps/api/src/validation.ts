import { bad } from './errors';
import { CASE_STATUS, CaseStatus } from './cases/case.constants';

export enum VisaStage {
  FIRST = 1,
  SECOND = 2,
  THIRD = 3,
}
export const MIN_APPLICATION_GAP_DAYS = { FIRST_TO_SECOND: 88, SECOND_TO_THIRD: 179 };
export const optionalKeys = [
  'jobConfirmed',
  'jobStartOn',
  'urgentRequest',
  'healthExamDone',
  'additionalDocuments',
] as const;
export const caseKeys = [
  'visaStage',
  'appliedOn',
  'medicalWorkPlanned',
  'status',
  'approvedOn',
  ...optionalKeys,
] as const;
export const dbKeys: Record<string, string> = {
  visaStage: 'visa_stage',
  appliedOn: 'applied_on',
  medicalWorkPlanned: 'medical_work_planned',
  status: 'status',
  approvedOn: 'approved_on',
  lastPendingConfirmedOn: 'last_pending_confirmed_on',
  jobConfirmed: 'job_confirmed',
  jobStartOn: 'job_start_on',
  urgentRequest: 'urgent_request',
  healthExamDone: 'health_exam_done',
  additionalDocuments: 'additional_documents',
};

/** TXT 주입 전용 컬럼. 회원 사례 입력에는 노출하지 않는다(회원 성별은 users.gender). */
export const importDbKeys: Record<string, string> = { ...dbKeys, gender: 'gender' };

export interface CaseData extends Record<string, unknown> {
  visaStage: VisaStage;
  appliedOn: string;
  medicalWorkPlanned: boolean;
  status: CaseStatus;
  approvedOn: string | null;
  lastPendingConfirmedOn: string | null;
}

export function exactObject(value: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw bad('body', 'object required');
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record))
    if (!allowed.includes(key)) throw bad(key, 'unknown field');
  return record;
}

export function koreanToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function dateValue(value: unknown, field: string): string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ||
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value
  ) {
    throw bad(field, 'invalid calendar date');
  }
  return value;
}

export function daysBetween(first: string, second: string): number {
  return Math.round(
    (Date.parse(`${second}T00:00:00Z`) - Date.parse(`${first}T00:00:00Z`)) / 86400000,
  );
}

export function stageValue(value: unknown): VisaStage {
  if (value !== 1 && value !== 2 && value !== 3) throw bad('visaStage', 'must be 1, 2, or 3');
  return value;
}

export function validateCase(
  raw: Record<string, unknown>,
  today = koreanToday(),
  allowPendingDate = false,
): CaseData {
  const visaStage = stageValue(raw.visaStage);
  const appliedOn = dateValue(raw.appliedOn, 'appliedOn');
  if (appliedOn > today) throw bad('appliedOn', 'future date');
  if (typeof raw.medicalWorkPlanned !== 'boolean')
    throw bad('medicalWorkPlanned', 'boolean required');
  if (raw.status !== CASE_STATUS.PENDING && raw.status !== CASE_STATUS.APPROVED)
    throw bad('status', 'invalid status');

  let approvedOn: string | null = null;
  let lastPendingConfirmedOn: string | null = null;
  if (raw.status === CASE_STATUS.APPROVED) {
    approvedOn = dateValue(raw.approvedOn, 'approvedOn');
    if (approvedOn < appliedOn || approvedOn > today)
      throw bad('approvedOn', 'outside application-to-today range');
    if (raw.lastPendingConfirmedOn != null)
      throw bad('lastPendingConfirmedOn', 'must be null for approved');
  } else {
    if (raw.approvedOn != null) throw bad('approvedOn', 'must be null for pending');
    lastPendingConfirmedOn = allowPendingDate
      ? dateValue(raw.lastPendingConfirmedOn, 'lastPendingConfirmedOn')
      : today;
    if (lastPendingConfirmedOn < appliedOn || lastPendingConfirmedOn > today) {
      throw bad('lastPendingConfirmedOn', 'outside application-to-today range');
    }
  }
  for (const key of ['jobConfirmed', 'urgentRequest', 'healthExamDone', 'additionalDocuments']) {
    if (raw[key] != null && typeof raw[key] !== 'boolean')
      throw bad(key, 'boolean or null required');
  }
  if (raw.jobStartOn != null) {
    dateValue(raw.jobStartOn, 'jobStartOn');
    if (raw.jobConfirmed !== true) throw bad('jobStartOn', 'jobConfirmed must be true');
  }
  return {
    ...raw,
    visaStage,
    appliedOn,
    medicalWorkPlanned: raw.medicalWorkPlanned,
    status: raw.status,
    approvedOn,
    lastPendingConfirmedOn,
  };
}
