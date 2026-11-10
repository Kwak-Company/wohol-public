import { CaseStatus } from '../case.constants';
import { VisaStage } from '../../validation';

export interface CreateCaseRequestDto {
  visaStage: VisaStage;
  appliedOn: string;
  medicalWorkPlanned: boolean;
  status: CaseStatus;
  approvedOn?: string | null;
  jobConfirmed?: boolean | null;
  jobStartOn?: string | null;
  urgentRequest?: boolean | null;
  healthExamDone?: boolean | null;
  additionalDocuments?: boolean | null;
}

export type UpdateCaseRequestDto = Partial<CreateCaseRequestDto> & { version: number };
