import { createHash } from 'node:crypto';
import { AppError, bad } from '../errors';

/** 정규화한 메시지 하나. `text`는 닉네임을 뺀 `날짜\n시각\n본문`이고, `at`은 `YYYY-MM-DD HH:mm`(한국 시각)이다. */
export interface SourceMessage {
  text: string;
  at: string;
  line: number;
}

export function parseSource(text: string): SourceMessage[] {
  const messages: SourceMessage[] = [];
  let day = '',
    current: string[] = [],
    currentTime = '',
    currentLine = 0;
  const flush = () => {
    if (current.length) {
      messages.push({
        text: `${day}\n${currentTime}\n${current.join('\n')}`,
        at: `${day} ${currentTime}`,
        line: currentLine,
      });
      current = [];
    }
  };
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  lines.forEach((line, index) => {
    const dateLine = line.match(/^[-=\s]*(\d{4})[.년-]\s*(\d{1,2})[.월-]\s*(\d{1,2})/);
    if (dateLine && /년|요일|--|==/.test(line)) {
      flush();
      day = `${dateLine[1]}-${dateLine[2].padStart(2, '0')}-${dateLine[3].padStart(2, '0')}`;
      return;
    }
    const msg = line.match(/^\[(.+?)\]\s*\[(오전|오후)\s*(\d{1,2}):(\d{2})\]\s*(.*)$/);
    if (msg) {
      flush();
      let hour = Number(msg[3]) % 12;
      if (msg[2] === '오후') hour += 12;
      currentTime = `${String(hour).padStart(2, '0')}:${msg[4]}`;
      currentLine = index + 1;
      current = [msg[5]];
      return;
    }
    const system =
      /님이 (들어왔습니다|나갔습니다|내보내졌습니다)|불법촬영물 식별 및 게재제한 안내|운영정책을 위반한 메시지|^저장한 날짜\s*:|님과 카카오톡 대화$/.test(
        line,
      );
    if (current.length && line.trim() && !system) current.push(line);
  });
  flush();
  return messages;
}

export function sourceMessages(text: string) {
  return parseSource(text).map((message) => message.text);
}

export function prefixHash(messages: string[], count = messages.length) {
  return createHash('sha256').update(messages.slice(0, count).join('\n\u001e\n')).digest('hex');
}

/** 방별 시각 체크포인트: 마지막으로 처리한 메시지의 분과, 그 분에 처리한 메시지 수·해시. */
export interface TimeCheckpoint {
  at: string;
  minuteCount: number;
  minuteSha256: string;
}

export const MESSAGE_AT = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;

/** 파일 끝을 다음 주입의 체크포인트로 만든다. */
export function checkpointOf(messages: SourceMessage[]): TimeCheckpoint {
  const last = messages[messages.length - 1];
  const minute = messages.filter((message) => message.at === last.at).map((m) => m.text);
  return { at: last.at, minuteCount: minute.length, minuteSha256: prefixHash(minute) };
}

/**
 * 직전 체크포인트 이후 첫 새 메시지의 위치를 돌려준다.
 * 파일이 체크포인트 시각까지 거슬러 올라가지 않으면 그 사이 대화가 빠졌으므로 거부한다.
 * 같은 분의 메시지는 처리한 개수만큼 해시가 같아야 하며, 그 뒤부터 새 메시지다.
 */
export function startAfterCheckpoint(messages: SourceMessage[], checkpoint: TimeCheckpoint) {
  if (!messages.length || messages[0].at > checkpoint.at) {
    throw new AppError(
      'CONFLICT',
      409,
      `Source starts after checkpoint ${checkpoint.at}; export a file that covers it`,
    );
  }
  const first = messages.findIndex((message) => message.at >= checkpoint.at);
  if (first < 0) return messages.length;
  const minute = messages
    .slice(first, first + checkpoint.minuteCount)
    .filter((message) => message.at === checkpoint.at)
    .map((message) => message.text);
  if (minute.length !== checkpoint.minuteCount || prefixHash(minute) !== checkpoint.minuteSha256) {
    throw new AppError(
      'CONFLICT',
      409,
      `Checkpoint messages at ${checkpoint.at} differ; review full difference`,
    );
  }
  return first + checkpoint.minuteCount;
}

/** 운영자가 지정한 시각(포함) 이후를 새 메시지로 본다. 체크포인트가 없는 기존 배치에서 한 번만 쓴다. */
export function startAtSince(messages: SourceMessage[], since: string) {
  if (!MESSAGE_AT.test(since)) throw bad('since', 'YYYY-MM-DD HH:mm required');
  if (!messages.length || messages[0].at > since) {
    throw new AppError('CONFLICT', 409, `Source starts after since ${since}`);
  }
  const first = messages.findIndex((message) => message.at >= since);
  return first < 0 ? messages.length : first;
}
