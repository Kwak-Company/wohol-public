import type { Metadata } from 'next';
import Link from 'next/link';
import { formatDate } from '../../../lib/guides';
import {
  WALK_SOURCES,
  WALK_STEPS,
  type WalkField,
  type WalkStep,
} from '../../../lib/walkthrough-417';
import SiteShell from '../../site-shell';
import PhoneConverter from './phone-converter';
import QuestionPicker from './question-picker';
import WalkNav, { CopyButton } from './walk-nav';
import '../../form-page.css';
import '../guides.css';
import './walkthrough.css';

// 시안: 검색에 노출하지 않는다. 모든 단계를 실제 화면으로 확인한 뒤 공개한다.
export const metadata: Metadata = {
  title: '워홀 비자 신청 따라하기 (시안) | 워홀닷컴',
  description: 'ImmiAccount 화면을 옆에 띄워 두고 한 칸씩 따라 하는 호주 워홀(417) 비자 신청 안내.',
  robots: { index: false, follow: false },
};

type NumberedField = Exclude<WalkField, { kind: 'info' } | { kind: 'card' } | { kind: 'qr' }>;

// 가짜 QR 무늬(11×11). 실제 코드가 아니라 찍어도 아무것도 나오지 않는다.
const QR_PATTERN = Array.from({ length: 121 }, (_, cell) => {
  const x = cell % 11;
  const y = Math.floor(cell / 11);
  const finder = (fx: number, fy: number) =>
    x >= fx && x < fx + 3 && y >= fy && y < fy + 3 && !(x === fx + 1 && y === fy + 1);
  if (finder(0, 0) || finder(8, 0) || finder(0, 8)) return true;
  if ((x < 4 && y < 4) || (x > 6 && y < 4) || (x < 4 && y > 6)) return false;
  return ((x * 37 + y * 101 + x * y * 13) % 17) % 3 === 0;
});

function numberedFields(step: WalkStep): NumberedField[] {
  return step.sections
    .flatMap((section) => section.fields)
    .filter(
      (field): field is NumberedField =>
        field.kind !== 'info' && field.kind !== 'card' && field.kind !== 'qr',
    );
}

function ScreenReplica({ step, nextId }: { step: WalkStep; nextId?: string }) {
  if (step.sections.length === 0) {
    return (
      <div className="walk-screen walk-screen-empty">
        <p className="walk-screen-empty-title">화면 재현 준비 중</p>
        <p>
          이 단계는 실제 화면을 아직 확인하지 못했어요. 확인한 뒤 칸마다 뜻을 붙일게요. 지금은
          순서와 공식 안내를 참고하세요.
        </p>
      </div>
    );
  }
  let counter = 0;
  return (
    <div className="walk-screen" aria-label={`화면 재현: ${step.screenTitle ?? step.title}`}>
      <div className="walk-screen-title">{step.screenTitle}</div>
      <div className="walk-screen-inner">
        {step.sections.map((section, sectionIndex) => (
          <div key={sectionIndex} className="walk-screen-section">
            {section.heading ? <h3>{section.heading}</h3> : null}
            {section.fields.map((field, fieldIndex) => {
              if (field.kind === 'info' && field.value) {
                return (
                  <p
                    key={fieldIndex}
                    className={`walk-screen-info walk-screen-pair${field.tone ? ` walk-screen-info-${field.tone}` : ''}`}
                  >
                    <span className="walk-screen-pair-label">{field.text}</span>
                    <span className="walk-screen-pair-value">{field.value}</span>
                    {field.ko ? <span className="walk-screen-info-ko">{field.ko}</span> : null}
                  </p>
                );
              }
              if (field.kind === 'info') {
                return (
                  <p
                    key={fieldIndex}
                    className={`walk-screen-info${field.tone ? ` walk-screen-info-${field.tone}` : ''}`}
                  >
                    {field.text}
                    {field.link ? (
                      <>
                        {' '}
                        <span className="walk-screen-link">{field.link}</span>
                      </>
                    ) : null}
                    {field.ko ? <span className="walk-screen-info-ko">{field.ko}</span> : null}
                  </p>
                );
              }
              if (field.kind === 'qr') {
                return (
                  <div key={fieldIndex} className="walk-screen-qr-row">
                    <span className="walk-screen-qr" aria-hidden="true">
                      {QR_PATTERN.map((on, cell) => (
                        <span key={cell} className={on ? 'on' : undefined} />
                      ))}
                    </span>
                    <span className="walk-screen-scan" aria-hidden="true">
                      <span className="walk-screen-scan-qr" />
                    </span>
                    {field.ko ? <span className="walk-screen-info-ko">{field.ko}</span> : null}
                  </div>
                );
              }
              if (field.kind === 'card') {
                return (
                  <div key={fieldIndex} className="walk-screen-card">
                    {field.phone ? (
                      <span className="walk-screen-phone" aria-hidden="true">
                        <span className="walk-screen-phone-plus">+</span>
                        <span className="walk-screen-phone-shield" />
                        <span className="walk-screen-phone-home" />
                      </span>
                    ) : null}
                    <div className="walk-screen-card-box">
                      <p>{field.title}</p>
                      <ul>
                        {field.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                      {field.ko ? <span className="walk-screen-info-ko">{field.ko}</span> : null}
                    </div>
                  </div>
                );
              }
              counter += 1;
              const number = counter;
              return (
                <div key={fieldIndex} className="walk-field" data-walk-n={`${step.id}-${number}`}>
                  <span className="walk-num" aria-hidden="true">
                    {number}
                  </span>
                  <span className="walk-field-label">
                    {field.label}
                    {field.required ? <span className="walk-req"> *</span> : null}
                    <span className="walk-field-ko">{field.note.ko}</span>
                  </span>
                  <span className="walk-field-input">
                    {field.kind === 'text' ? (
                      <span className="walk-input">{field.value}</span>
                    ) : null}
                    {field.kind === 'qa' ? (
                      <>
                        <QuestionPicker placeholder={field.question} options={field.options} />
                        <span className="walk-input">
                          <span className="walk-input-hint">답 예시 </span>
                          {field.answer}
                        </span>
                      </>
                    ) : null}
                    {field.kind === 'radio'
                      ? field.options.map((option) => (
                          <span
                            key={option.text}
                            className={`walk-radio${option.selected ? ' selected' : ''}`}
                          >
                            {option.selected ? '◉' : '○'} {option.text}
                          </span>
                        ))
                      : null}
                    {field.kind === 'check' ? (
                      field.checked === false ? (
                        <span className="walk-radio">☐ 체크하지 않기</span>
                      ) : (
                        <span className="walk-radio selected">☑ 체크</span>
                      )
                    ) : null}
                  </span>
                  {/* 좁은 창에서는 설명을 칸 바로 아래에 보여준다 */}
                  <span className="walk-field-inline">
                    {field.note.how}
                    {field.note.copy ? <CopyButton value={field.note.copy} /> : null}
                    {field.note.tool === 'phone' ? <PhoneConverter /> : null}
                    {field.note.warn ? (
                      <span className="walk-note-warn">
                        <strong>주의</strong> {field.note.warn}
                      </span>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {step.button ? (
        <div className="walk-screen-foot">
          {nextId ? (
            <a
              href={`#step-${nextId}`}
              className="walk-screen-button"
              aria-label={`${step.button}: 다음 단계로`}
            >
              {step.button}
            </a>
          ) : (
            <span className="walk-screen-button">{step.button}</span>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function ApplyWalkthroughPage() {
  const steps = WALK_STEPS.map((step) => ({ id: step.id, title: step.title, part: step.part }));
  const checkedCount = WALK_STEPS.filter((step) => step.screenCheckedOn).length;
  const lastCheckedOn = [
    ...WALK_STEPS.map((step) => step.screenCheckedOn),
    ...Object.values(WALK_SOURCES).map((source) => source.checkedOn),
  ]
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1);

  return (
    <SiteShell>
      <header className="form-hero guide-hero">
        <span className="eyebrow">궁금한 워홀 정보 · 비자</span>
        <h1>워홀 비자 신청 따라하기</h1>
        <p className="guide-hero-lead">
          영어로 된 ImmiAccount 화면을 옆에 띄워 두고 따라 하세요. 칸마다 한국어 뜻과 넣을 값을
          붙였어요.
          <span className="walk-lead-line">단계는 언제든 바로 넘어갈 수 있어요.</span>
        </p>
        <ul className="walk-legend" aria-label="보는 법">
          <li>
            <span className="walk-legend-ko">파란 글씨</span> 한국어 뜻
          </li>
          <li>
            <span className="walk-legend-value">갈색 글씨</span> 넣을 값(예시는 가짜)
          </li>
          <li>
            <span className="walk-legend-button">주황 테두리</span> 누를 버튼
          </li>
        </ul>
      </header>

      <WalkNav steps={steps} />

      <main className="walk-main">
        <p className="walk-status-note">
          시안 · {WALK_STEPS.length}단계 중 {checkedCount}단계 실제 화면 확인
          {lastCheckedOn ? ` · 화면·공식 안내 확인일 ${formatDate(lastCheckedOn)}` : null}
        </p>

        {WALK_STEPS.map((step, stepIndex) => {
          const fields = numberedFields(step);
          const nextStep = WALK_STEPS[stepIndex + 1];
          return (
            <section key={step.id} id={`step-${step.id}`} className="walk-step" data-step={step.id}>
              <div className="walk-step-head">
                <span className="walk-step-badge" aria-hidden="true">
                  {stepIndex + 1}
                </span>
                <div className="walk-step-heading">
                  <span className="walk-step-part">{step.part}</span>
                  <h2>{step.title}</h2>
                  <div className="walk-step-tags">
                    {step.screenTitle ? (
                      <code className="walk-tag-screen">{step.screenTitle}</code>
                    ) : null}
                    {step.screenCheckedOn ? null : (
                      <span className="walk-tag walk-tag-draft">화면 확인 전</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="walk-step-body">
                <ScreenReplica step={step} nextId={nextStep?.id} />

                <div className="walk-side">
                  {step.steps ? (
                    <div className="walk-order-box">
                      <p className="walk-order-title">하는 순서</p>
                      <ol className="walk-order">
                        {step.steps.map((text, index) => (
                          <li key={index}>{text}</li>
                        ))}
                      </ol>
                    </div>
                  ) : null}

                  {step.button && fields.length > 0 ? (
                    <p className="walk-note-button">
                      다 넣었으면 <strong>{step.button}</strong> 버튼을 눌러요.
                    </p>
                  ) : null}

                  {step.facts && step.facts.length > 0 ? (
                    <div className="walk-facts">
                      <p className="walk-facts-title">공식 안내</p>
                      <ul>
                        {step.facts.map((fact, index) => {
                          const source = WALK_SOURCES[fact.source];
                          return (
                            <li key={index}>
                              {fact.text}
                              <span className="walk-fact-source">
                                <a href={source.url} target="_blank" rel="noopener noreferrer">
                                  {source.title}
                                  <span className="sr-only"> (새 탭에서 열림)</span>
                                </a>
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>

              {step.next ? (
                <div className="walk-next-card">
                  <p>{step.next.text}</p>
                  <Link href={step.next.href} className="walk-next-link">
                    {step.next.label} ›
                  </Link>
                </div>
              ) : nextStep ? (
                <a href={`#step-${nextStep.id}`} className="walk-step-next">
                  다음 · {stepIndex + 2}. {nextStep.title} ›
                </a>
              ) : null}
            </section>
          );
        })}

        <section className="guide-sources walk-sources" aria-labelledby="walk-sources-title">
          <h2 id="walk-sources-title">이 페이지의 근거</h2>
          <ul>
            {Object.values(WALK_SOURCES).map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.title}
                </a>
                {source.pageUpdatedOn ? (
                  <span>페이지 갱신일 {formatDate(source.pageUpdatedOn)}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        <p className="walk-disclaimer">
          워홀닷컴은 호주 정부와 관계없는 참고용 안내예요. 예시 값은 가짜예요. 최종 판단은 공식
          화면과 안내를 따르세요.
        </p>
      </main>
    </SiteShell>
  );
}
