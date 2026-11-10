import { IMPORT_APPROVAL_DATE_BASIS, IMPORT_DECISION, ImportDecision } from './import.constants';
import { AppError, bad } from '../errors';
import { CaseStatus } from '../cases/case.constants';
import { USER_GENDER } from '../users/user.constants';
import { caseKeys, exactObject, koreanToday, validateCase } from '../validation';

export interface Candidate extends Record<string, unknown> {
  rowId: string;
  messageRefs: string[];
  decision: ImportDecision;
  targetCaseId?: string;
  targetVersion?: number;
  visaStage?: number;
  appliedOn?: string;
  medicalWorkPlanned?: boolean;
  status?: CaseStatus;
  approvedOn?: string | null;
  lastPendingConfirmedOn?: string | null;
}
const allowedKeys = [
  ...caseKeys,
  'lastPendingConfirmedOn',
  'rowId',
  'messageRefs',
  'decision',
  'targetCaseId',
  'targetVersion',
  'reason',
  'evidenceNote',
  'approvalDateBasis',
  'gender',
];

export function parseCandidates(text: string, sourceLineCount: number): Candidate[] {
  const ids = new Set<string>();
  return text
    .replace(/\r\n/g, '\n')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line, index) => {
      let row: Candidate;
      try {
        row = exactObject(JSON.parse(line), allowedKeys) as Candidate;
      } catch {
        throw bad(`line:${index + 1}`, 'invalid JSON or field');
      }
      if (typeof row.rowId !== 'string' || !row.rowId.trim() || ids.has(row.rowId)) {
        throw bad('rowId', 'missing or duplicate');
      }
      ids.add(row.rowId);
      if (
        !Array.isArray(row.messageRefs) ||
        !row.messageRefs.length ||
        row.messageRefs.some(
          (ref: unknown) =>
            typeof ref !== 'string' ||
            !/^line:\d+$/.test(ref) ||
            Number(ref.slice(5)) < 1 ||
            Number(ref.slice(5)) > sourceLineCount,
        )
      ) {
        throw bad('messageRefs', 'invalid source line reference');
      }
      if (!Object.values(IMPORT_DECISION).includes(row.decision))
        throw bad('decision', 'invalid decision');
      if (row.decision === IMPORT_DECISION.HOLD) {
        if (typeof row.reason !== 'string' || !row.reason.trim())
          throw bad('reason', 'required for hold');
      } else {
        for (const key of ['visaStage', 'appliedOn', 'medicalWorkPlanned', 'status']) {
          if (!(key in row)) throw bad(key, 'required');
        }
        validateCase(row, koreanToday(), true);
        if (
          row.decision === IMPORT_DECISION.UPDATE &&
          (!row.targetCaseId ||
            !/^[0-9a-f-]{36}$/i.test(row.targetCaseId) ||
            !Number.isInteger(row.targetVersion))
        ) {
          throw bad('targetCaseId', 'update requires targetCaseId and targetVersion');
        }
        if (row.decision === IMPORT_DECISION.NEW && row.targetCaseId)
          throw bad('targetCaseId', 'not valid for new');
      }
      if (
        row.approvalDateBasis != null &&
        (typeof row.approvalDateBasis !== 'string' ||
          !Object.values(IMPORT_APPROVAL_DATE_BASIS).some(
            (basis) => basis === row.approvalDateBasis,
          ))
      ) {
        throw bad('approvalDateBasis', 'invalid');
      }
      if (row.evidenceNote != null && typeof row.evidenceNote !== 'string') {
        throw bad('evidenceNote', 'string required');
      }
      if (
        row.gender != null &&
        row.gender !== USER_GENDER.MALE &&
        row.gender !== USER_GENDER.FEMALE
      ) {
        throw bad('gender', 'male or female');
      }
      return row;
    });
}

export function assertDistinctReferences(rows: Candidate[]): void {
  const refs = new Set<string>();
  for (const row of rows) {
    if (row.decision === IMPORT_DECISION.HOLD) continue;
    for (const ref of row.messageRefs) {
      if (refs.has(ref)) {
        throw new AppError(
          'CONFLICT',
          409,
          `Reference ${ref} is used by multiple active candidates; hold for review`,
        );
      }
      refs.add(ref);
    }
  }
}
