import { CASE_STATUS } from './case.constants';
import { Injectable, Optional } from '@nestjs/common';
import { AppError, bad } from '../errors';
import {
  CaseData,
  caseKeys,
  dbKeys,
  daysBetween,
  exactObject,
  koreanToday,
  MIN_APPLICATION_GAP_DAYS,
  validateCase,
} from '../validation';
import { PublicStatusCache } from '../status/status.cache';
import { PgCasesRepository } from './cases.repository';
import { VisaCaseEntity } from './entities/visa-case.entity';
import { toCaseResponse } from './dto/case.response.dto';
import { CreateCaseRequestDto, UpdateCaseRequestDto } from './dto/case-write.request.dto';

function calendarDate(value: unknown): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
}

function validateStages(active: VisaCaseEntity[], changed: CaseData & { id?: string }): void {
  const stages = active
    .filter((row) => row.id !== changed.id)
    .map((row) => ({
      visaStage: row.visa_stage,
      appliedOn: calendarDate(row.applied_on),
      status: row.status,
    }));
  stages.push({
    visaStage: changed.visaStage,
    appliedOn: changed.appliedOn,
    status: changed.status,
  });
  stages.sort((a, b) => a.visaStage - b.visaStage);

  for (let i = 1; i < stages.length; i++) {
    const previous = stages[i - 1],
      current = stages[i];
    if (current.visaStage !== previous.visaStage + 1) continue;
    if (previous.status !== CASE_STATUS.APPROVED) {
      throw new AppError('CASE_PREVIOUS_STAGE_PENDING', 409, 'Previous stage must be approved');
    }
    const gap = daysBetween(previous.appliedOn, current.appliedOn);
    if (gap < 0)
      throw new AppError('CASE_STAGE_ORDER_INVALID', 400, 'Stage application order invalid');
    const minimum =
      previous.visaStage === 1
        ? MIN_APPLICATION_GAP_DAYS.FIRST_TO_SECOND
        : MIN_APPLICATION_GAP_DAYS.SECOND_TO_THIRD;
    if (gap < minimum)
      throw new AppError('CASE_STAGE_GAP_TOO_SHORT', 400, `Minimum ${minimum} days required`);
  }
}

@Injectable()
export class CasesService {
  constructor(
    private readonly repository: PgCasesRepository,
    @Optional() private readonly statusCache?: PublicStatusCache,
  ) {}

  /** 저장이 커밋된 뒤 공개 현황 캐시를 비워 회원 저장이 즉시 반영되게 한다(PRD). */
  private async changed<T>(write: Promise<T>): Promise<T> {
    const result = await write;
    this.statusCache?.invalidate();
    return result;
  }

  async mine(userId: string) {
    return (await this.repository.mine(userId)).map(toCaseResponse);
  }

  async create(userId: string, input: CreateCaseRequestDto | unknown) {
    const body = exactObject(input, caseKeys);
    for (const key of ['visaStage', 'appliedOn', 'medicalWorkPlanned', 'status']) {
      if (!(key in body)) throw bad(key, 'required');
    }
    const values = validateCase({ ...body }, koreanToday());
    return this.changed(
      this.repository.forOwner(userId, async (tx) => {
        if (!(await tx.ownerGender())) {
          throw new AppError('GENDER_REQUIRED', 409, 'Gender profile required');
        }
        const active = await tx.active();
        if (active.some((row) => row.visa_stage === values.visaStage)) {
          throw new AppError('CASE_STAGE_ALREADY_EXISTS', 409, 'Active stage already exists');
        }
        validateStages(active, values);
        const inserted = await tx.insert(values);
        await tx.recordEvent(inserted.id, null, inserted);
        return toCaseResponse(inserted);
      }),
    );
  }

  async patch(userId: string, id: string, input: UpdateCaseRequestDto | unknown) {
    const body = exactObject(input, [...caseKeys, 'version']);
    if (typeof body.version !== 'number' || !Number.isInteger(body.version) || body.version < 1) {
      throw bad('version', 'positive integer required');
    }
    return this.changed(
      this.repository.forOwner(userId, async (tx) => {
        const active = await tx.active();
        const old = active.find((row) => row.id === id);
        if (!old) throw new AppError('NOT_FOUND', 404, 'Case not found');
        if (old.version !== body.version) throw new AppError('CONFLICT', 409, 'Version changed');
        if (old.status === CASE_STATUS.APPROVED && body.status === CASE_STATUS.PENDING) {
          throw new AppError('CONFLICT', 409, 'Approved case cannot return to pending');
        }
        const values: Record<string, unknown> = {};
        for (const [key, column] of Object.entries(dbKeys)) values[key] = old[column];
        for (const [key, value] of Object.entries(body)) if (key !== 'version') values[key] = value;
        if (values.status === CASE_STATUS.PENDING) {
          values.lastPendingConfirmedOn =
            body.status === CASE_STATUS.PENDING
              ? koreanToday()
              : calendarDate(old.last_pending_confirmed_on);
          values.approvedOn = null;
        } else {
          values.lastPendingConfirmedOn = null;
          if (!values.approvedOn) throw bad('approvedOn', 'required');
        }
        const validated = validateCase(
          values,
          koreanToday(),
          values.status === CASE_STATUS.PENDING,
        );
        validated.id = id;
        validateStages(active, validated);
        const updated = await tx.update(id, validated);
        await tx.recordEvent(id, old, updated);
        return toCaseResponse(updated);
      }),
    );
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.changed(
      this.repository.forOwner(userId, async (tx) => {
        const old = await tx.findAny(id);
        if (!old) throw new AppError('NOT_FOUND', 404, 'Case not found');
        if (old.deleted_at) throw new AppError('CONFLICT', 409, 'Already withdrawn');
        const updated = await tx.withdraw(id);
        await tx.recordEvent(id, old, updated);
      }),
    );
  }
}
