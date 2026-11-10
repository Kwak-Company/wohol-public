import { Injectable, Optional } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { bad } from '../errors';
import { PublicStatusCache } from '../status/status.cache';
import { PgImportRepository, PreparedImport } from './import.repository';
import { assertDistinctReferences, parseCandidates } from './import.validation';
import { MESSAGE_AT, parseSource } from './txt-source';

const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

@Injectable()
export class TxtImportService {
  constructor(
    private readonly repository: PgImportRepository,
    // 관리자 API로 확정하면 비운다. 별도 프로세스인 CLI에는 캐시가 없어 API 캐시 TTL 뒤에 반영된다.
    @Optional() private readonly statusCache?: PublicStatusCache,
  ) {}

  prepare(room: string, source: Buffer, reviewed: Buffer, since?: string): PreparedImport {
    if (since !== undefined && !MESSAGE_AT.test(since))
      throw bad('since', 'YYYY-MM-DD HH:mm required');
    const sourceText = new TextDecoder('utf-8', { fatal: true }).decode(source);
    const reviewedText = new TextDecoder('utf-8', { fatal: true }).decode(reviewed);
    const parsed = parseSource(sourceText);
    const messages = parsed.map((message) => message.text);
    if (!messages.length) throw bad('source', 'no chat messages parsed');
    const sourceLineCount = sourceText.replace(/\r\n/g, '\n').split('\n').length;
    return {
      room,
      sourceHash: hash(source),
      reviewedHash: hash(reviewed),
      sourceLineCount,
      messages,
      parsed,
      since,
      candidates: parseCandidates(reviewedText, sourceLineCount),
    };
  }

  preview(room: string, source: Buffer, reviewed: Buffer, since?: string) {
    return this.repository.preview(this.prepare(room, source, reviewed, since));
  }

  async confirm(room: string, source: Buffer, reviewed: Buffer, batchId: string, keyId?: string) {
    const input = this.prepare(room, source, reviewed);
    assertDistinctReferences(input.candidates);
    const result = await this.repository.confirm(input, batchId, keyId ?? null);
    this.statusCache?.invalidate();
    return result;
  }
}
