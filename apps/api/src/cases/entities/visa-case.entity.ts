import { CalendarDate, DateTime } from '../../db.types';
import { CaseSource, CaseStatus } from '../case.constants';

/** PostgreSQL visa_cases row. This is a data model, not an ORM entity. */
export interface VisaCaseEntity extends Record<string, unknown> {
  id: string;
  source: CaseSource;
  owner_user_id: string | null;
  visa_stage: number;
  applied_on: CalendarDate;
  medical_work_planned: boolean;
  status: CaseStatus;
  approved_on: CalendarDate | null;
  last_pending_confirmed_on: CalendarDate | null;
  job_confirmed: boolean | null;
  job_start_on: CalendarDate | null;
  urgent_request: boolean | null;
  health_exam_done: boolean | null;
  additional_documents: boolean | null;
  version: number;
  deleted_at: DateTime | null;
  created_at: DateTime;
  updated_at: DateTime;
}
