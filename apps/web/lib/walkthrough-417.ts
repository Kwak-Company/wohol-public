// 워홀 비자 신청 따라하기(시안) 단계 데이터. docs/기획/proposals/PRD-visa-apply-walkthrough.md
// screenCheckedOn이 null인 단계는 실제 화면을 아직 확인하지 않은 시안이다.
// 비용·서류·신체검사 같은 규칙은 WALK_SOURCES의 공식 출처를 근거로 적는다(docs/sources/australia-whm-417-apply.md).
// 예시 값은 모두 가짜다. 실제 개인정보를 적지 않는다.

export type WalkField =
  | {
      kind: 'radio';
      label: string;
      required: boolean;
      options: { text: string; selected: boolean }[];
      note: WalkNote;
    }
  | {
      kind: 'text';
      label: string;
      required: boolean;
      value: string;
      note: WalkNote;
    }
  | {
      /** 목록에서 질문을 고르고 답을 쓰는 칸(보안 질문) */
      kind: 'qa';
      label: string;
      required: boolean;
      /** 질문 고르는 칸에 보여줄 안내(실제 질문 문구를 확인하기 전에는 지어내지 않는다) */
      question: string;
      /** 누르면 보여줄 선택지(영어 그대로 + 한국어 뜻). 실제 화면을 확인하기 전에는 비워 둔다 */
      options: WalkOption[];
      /** 답 예시(가짜) */
      answer: string;
      note: WalkNote;
    }
  | {
      kind: 'check';
      label: string;
      required: boolean;
      /** 체크할지(기본 true). false면 "체크하지 않기"로 보여준다 */
      checked?: boolean;
      note: WalkNote;
    }
  | {
      kind: 'info';
      text: string;
      /** sub: 작은 소제목(Step 2 등), strong: 굵은 글씨 */
      tone?: 'sub' | 'strong';
      /** 문장 끝에 붙는 링크 글자(화면에만 그리고 실제 링크는 걸지 않는다) */
      link?: string;
      /** 화면 문장 아래 붙이는 한국어 뜻 */
      ko?: string;
      /** 요약 표의 값. 있으면 text는 왼쪽 항목 이름, value는 오른쪽 값으로 나눠 그린다 */
      value?: string;
    }
  /** 휴대폰 그림 옆 회색 상자 목록(인증 앱 안내 화면) */
  | { kind: 'card'; phone: boolean; title: string; items: string[]; ko?: string }
  /** QR 코드 자리(가짜 무늬)와 휴대폰으로 찍는 그림 */
  | { kind: 'qr'; ko?: string };

/** 화면 선택지: 영어 문구는 실제 화면 그대로, ko는 한국어 뜻 */
export type WalkOption = { en: string; ko: string };

export type WalkNote = {
  /** 한국어 뜻 */
  ko: string;
  /** 무엇을 넣는지 */
  how: string;
  /** 복사 버튼으로 줄 값(정해진 값만) */
  copy?: string;
  /** 많이 틀리는 곳 */
  warn?: string;
  /** 설명 옆에 붙일 도구. phone: 내 번호를 +82 형식으로 바꿔 주는 변환기(브라우저 안에서만 동작) */
  tool?: 'phone';
};

export type WalkSource = {
  title: string;
  url: string;
  /** 페이지에 표시된 갱신일. 없으면 null */
  pageUpdatedOn: string | null;
  checkedOn: string;
};

export const WALK_SOURCES = {
  createAccount: {
    title: 'Create your ImmiAccount',
    url: 'https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/create-your-immiaccount',
    pageUpdatedOn: '2026-11-05',
    checkedOn: '2026-12-06',
  },
  mfa: {
    title: 'Setting up Multi-factor Authentication (MFA) for ImmiAccount',
    url: 'https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/mfa-for-immiaccount',
    pageUpdatedOn: '2026-10-07',
    checkedOn: '2026-12-06',
  },
  accessAccount: {
    title: 'Access your ImmiAccount',
    url: 'https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/access-your-immiaccount',
    pageUpdatedOn: '2026-09-30',
    checkedOn: '2026-12-06',
  },
  attachDocuments: {
    title: 'Attach documents to your application',
    url: 'https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/attach-documents-to-your-application',
    pageUpdatedOn: '2026-10-12',
    checkedOn: '2026-12-06',
  },
  passwordHelp: {
    title: 'ImmiAccount: Password help',
    url: 'https://online.immi.gov.au/lusc/help?id=wcjojRM8Yi',
    pageUpdatedOn: null,
    checkedOn: '2026-12-06',
  },
  usernameHelp: {
    title: 'ImmiAccount: Username help',
    url: 'https://online.immi.gov.au/lusc/help?id=wGGB-Dmn9i',
    pageUpdatedOn: null,
    checkedOn: '2026-12-06',
  },
  emailHelp: {
    title: 'ImmiAccount: Email address help',
    url: 'https://online.immi.gov.au/lusc/help?id=A_6bcThPpdxgwU7-am',
    pageUpdatedOn: null,
    checkedOn: '2026-12-06',
  },
  secretHelp: {
    title: 'ImmiAccount: Secret Questions and Answers Help',
    url: 'https://online.immi.gov.au/lusc/help?id=cn8g',
    pageUpdatedOn: null,
    checkedOn: '2026-12-06',
  },
  nameHelp: {
    title: 'ImmiAccount: Family name help',
    url: 'https://online.immi.gov.au/lusc/help?id=Aq33SuGOdG5i',
    pageUpdatedOn: null,
    checkedOn: '2026-12-06',
  },
  first417: {
    title: 'First Working Holiday visa (subclass 417)',
    url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-417/first-working-holiday-417',
    pageUpdatedOn: '2026-11-05',
    checkedOn: '2026-12-06',
  },
  embassySeoul: {
    title: '주한호주대사관: 비자와 시민권(비자 사무소 운영 종료 안내)',
    url: 'https://southkorea.embassy.gov.au/seolkorean/visa_main.html',
    pageUpdatedOn: null,
    checkedOn: '2026-12-06',
  },
  healthArrange: {
    title: 'Arrange your health examinations',
    url: 'https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/health/arrange-your-health-examinations',
    pageUpdatedOn: '2026-11-04',
    checkedOn: '2026-12-06',
  },
  surcharges: {
    title: 'Surcharges for payments',
    url: 'https://immi.homeaffairs.gov.au/Visa-subsite/Pages/Fees-and-charges/surcharges-for-visa-payments.aspx',
    pageUpdatedOn: null,
    checkedOn: '2026-12-06',
  },
  howToPay: {
    title: 'How to pay for online applications',
    url: 'https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/how-to-pay',
    pageUpdatedOn: null,
    checkedOn: '2026-12-06',
  },
} satisfies Record<string, WalkSource>;

export type WalkSourceId = keyof typeof WALK_SOURCES;

/** 공식 안내로 확인한 사실. 화면에 근거 링크와 확인일을 함께 보여준다. */
export type WalkFact = { text: string; source: WalkSourceId };

export type WalkStep = {
  id: string;
  part: string;
  title: string;
  /** 실제 화면 맨 위 제목(영어 그대로). 화면을 못 본 단계는 null */
  screenTitle: string | null;
  /** 비어 있으면 화면 재현 대신 "확인 전" 자리를 보여준다 */
  sections: { heading?: string; fields: WalkField[] }[];
  /** 누를 버튼(영어 그대로). 화면 밖에서 하는 일이면 null */
  button: string | null;
  screenCheckedOn: string | null;
  /** 화면 재현 없이 순서만 알려줄 때 */
  steps?: string[];
  facts?: WalkFact[];
  /** 다음에 갈 곳(마지막 단계) */
  next?: { href: string; label: string; text: string };
};

export const WALK_PARTS = {
  account: 'ImmiAccount 만들기',
  form: '417 신청서',
  pay: '서류 첨부와 결제',
} as const;

// 보안 질문 선택지(Account details 화면, 2026-12-06 실제 화면 확인). 영어는 화면 그대로, ko는 뜻.
export const SECRET_QUESTION_OPTIONS: WalkOption[] = [
  { en: 'What is the name of your favourite teacher?', ko: '가장 좋아하는 선생님 이름은?' },
  { en: 'Name your favourite holiday destination.', ko: '가장 좋아하는 여행지를 적으세요.' },
  { en: 'What is your favourite movie?', ko: '가장 좋아하는 영화는?' },
  { en: 'Who is your favourite author?', ko: '가장 좋아하는 작가는?' },
  { en: 'Who is your favourite athlete?', ko: '가장 좋아하는 운동선수는?' },
  { en: 'Where were you born?', ko: '태어난 곳은?' },
  {
    en: 'What is the name of your favourite childhood friend?',
    ko: '어릴 때 가장 친했던 친구 이름은?',
  },
  { en: 'What is the name of your first pet?', ko: '처음 키운 반려동물 이름은?' },
  { en: 'What is your favourite childhood book?', ko: '어릴 때 가장 좋아한 책은?' },
  { en: 'What person from history do you most admire?', ko: '가장 존경하는 역사 속 인물은?' },
  { en: 'What was your first job?', ko: '첫 직업은?' },
  { en: 'What was your favourite subject at school?', ko: '학교에서 가장 좋아한 과목은?' },
  { en: 'What is your favourite animal?', ko: '가장 좋아하는 동물은?' },
  { en: 'What is your location of work?', ko: '일하는 곳(직장 위치)은?' },
  { en: 'What is the name of your favourite sports team?', ko: '가장 좋아하는 스포츠 팀 이름은?' },
  { en: "What is your mother's maiden name?", ko: '어머니의 결혼 전 성은?' },
  { en: 'What is your favourite colour?', ko: '가장 좋아하는 색깔은?' },
  { en: 'Write my own question', ko: '질문 직접 쓰기' },
];

// 답 예시는 가짜다.
const SECRET_EXAMPLES: { question: string; answer: string; how: string }[] = [
  {
    question: 'Where were you born?',
    answer: 'busan',
    how: '질문 고르기(한국어 뜻 보임) → 평생 안 바뀌는 질문 추천 → 답은 영어로 짧게. 예) 부산 → busan',
  },
  {
    question: 'What is the name of your first pet?',
    answer: 'choco',
    how: '1번과 다른 질문. 한글 답은 영어 철자 하나로 정해 메모. 예) 초코 → choco',
  },
  {
    question: 'What was your favourite subject at school?',
    answer: 'music',
    how: '마지막도 다른 질문. 취향보다 과거 일이 안전. 맞는 게 없으면 Write my own question(영어, 두 단어 이상)',
  },
];

const secretQuestion = (n: number): WalkField => {
  const example = SECRET_EXAMPLES[n - 1] ?? SECRET_EXAMPLES[0]!;
  return {
    kind: 'qa',
    label: `Question ${n} / Answer ${n}`,
    required: true,
    question: '질문 고르기',
    options: SECRET_QUESTION_OPTIONS,
    answer: example.answer,
    note: {
      ko: `보안 질문 ${n}과 답`,
      how: example.how,
      warn:
        n === 1
          ? '영어·숫자·하이픈·아포스트로피·띄어쓰기, 3~100자 · 같은 답 금지 · 재설정 때 대소문자까지 똑같이 → 질문과 답 메모'
          : undefined,
    },
  };
};

export const WALK_STEPS: WalkStep[] = [
  {
    id: 'a0',
    part: WALK_PARTS.account,
    title: '이메일 주소 입력',
    screenTitle: 'Create an ImmiAccount',
    screenCheckedOn: '2026-12-06',
    button: 'Send verification code',
    sections: [
      {
        heading: 'Email address',
        fields: [
          {
            kind: 'info',
            text: 'Enter an email address to be used for account notifications - such as password resets.',
          },
          { kind: 'info', text: 'A verification code will be sent to this email address.' },
          {
            kind: 'info',
            text: 'You will need to enter the verification code on the next screen.',
          },
          { kind: 'info', text: 'Fields marked * must be completed.' },
          {
            kind: 'text',
            label: 'Email address',
            required: true,
            value: 'abc@gmail.com',
            note: {
              ko: '이메일 주소',
              how: '계속 쓸 메일 → 인증 코드·비밀번호 재설정·비자 안내가 모두 여기로',
              warn: '보내기 전 스팸함·메일함 용량 확인 (homeaffairs.gov.au 메일)',
            },
          },
        ],
      },
    ],
    facts: [
      {
        text: '계속 쓸 메일 · 계정 알림·되찾기·비밀번호 재설정이 이 메일로 옴 → homeaffairs.gov.au 메일 수신 허용',
        source: 'emailHelp',
      },
    ],
  },
  {
    id: 'a0c',
    part: WALK_PARTS.account,
    title: '이메일 인증 코드',
    screenTitle: 'Create an ImmiAccount',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Email address verification',
        fields: [
          {
            kind: 'info',
            text: 'An email containing your verification code has been sent to abc@gmail.com.',
            ko: '내 메일로 코드 발송됨',
          },
          {
            kind: 'info',
            text: 'Verify your email address by entering the verification code in the box below.',
          },
          { kind: 'info', text: 'Fields marked * must be completed.' },
          {
            kind: 'text',
            label: 'Email verification code',
            required: true,
            value: '123456',
            note: {
              ko: '이메일 인증 코드',
              how: '메일의 6자리 숫자',
            },
          },
          {
            kind: 'info',
            link: 'I have not received an email',
            text: '',
            ko: '메일이 안 왔을 때 누르는 링크 · 스팸함 확인 → Resend the verification code(코드 다시 보내기) · 이메일을 잘못 썼으면 Previous로 돌아가 고치기',
          },
        ],
      },
    ],
    steps: [
      '메일 제목 "ImmiAccount email address verification" (보낸 사람 noreply-lusc@homeaffairs.gov.au) → 끝의 6자리 숫자 입력 → Next',
    ],
  },
  {
    id: 'a1',
    part: WALK_PARTS.account,
    title: '계정 종류와 내 정보',
    screenTitle: 'Create an ImmiAccount',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Services Required',
        fields: [
          {
            kind: 'radio',
            label: 'What type of online services do you need?',
            required: true,
            options: [
              { text: 'Individual', selected: true },
              { text: 'Organisation (including agents)', selected: false },
            ],
            note: {
              ko: '어떤 계정이 필요한가요?',
              how: 'Individual(개인) · 가족·지인이 대신 해도 이거',
              warn: 'Organisation = 기관·에이전트·스폰서 회사용',
            },
          },
          {
            kind: 'info',
            text: 'Select the online services you need — Apply for a visa or citizenship (including sponsorship and nomination). Included in all Individual ImmiAccounts',
          },
          {
            kind: 'check',
            label: 'LEGENDcom (requires the purchase/join of an annual subscription)',
            required: false,
            checked: false,
            note: {
              ko: 'LEGENDcom(연간 유료 구독)',
              how: '체크 안 함 (비자 신청은 개인 계정에 기본 포함)',
            },
          },
        ],
      },
      {
        heading: 'New User Details',
        fields: [
          {
            kind: 'text',
            label: 'Family name',
            required: true,
            value: 'HONG',
            note: {
              ko: '성',
              how: '여권 영문 성 그대로 (알파벳·하이픈·아포스트로피·띄어쓰기만)',
            },
          },
          {
            kind: 'text',
            label: 'Given names',
            required: false,
            value: 'KILDONG',
            note: {
              ko: '이름',
              how: '여권 영문 이름 그대로 (필수 표시 없어도 입력)',
              warn: '여권이 GIL DONG이면 띄어쓰기도 똑같이',
            },
          },
          {
            kind: 'text',
            label: 'Phone',
            required: true,
            value: '+821012345678',
            note: {
              ko: '전화번호',
              how: '+82 형식 추천 (맨 앞 0 빼기) · 010… 형식도 통과',
              tool: 'phone',
            },
          },
          {
            kind: 'text',
            label: 'Mobile phone',
            required: false,
            value: '+821012345678',
            note: {
              ko: '휴대폰 번호',
              how: '선택 · 위와 같은 번호 가능',
            },
          },
        ],
      },
    ],
    facts: [
      {
        text: 'Individual = 본인·가족·지인 / Organisation = 기관·에이전트·스폰서 회사',
        source: 'createAccount',
      },
      {
        text: '성: 필수 · 100자 이내 · 알파벳으로 시작 · 알파벳/하이픈/아포스트로피/띄어쓰기만',
        source: 'nameHelp',
      },
    ],
  },
  {
    id: 'a2',
    part: WALK_PARTS.account,
    title: '아이디·비밀번호·보안 질문 3개',
    screenTitle: 'Create an ImmiAccount',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Login details',
        fields: [
          {
            kind: 'info',
            text: 'You can use your email address as a username or enter a different username if you prefer. After you have created your account you will not be able to change your username.',
          },
          {
            kind: 'text',
            label: 'Username',
            required: true,
            value: 'abc@gmail.com',
            note: {
              ko: '아이디',
              how: "인증한 이메일이 기본값 · 바꿔도 됨 (5~100자, 영어·숫자·@ . _ - ' +)",
              warn: '가입 후 아이디 변경 불가',
            },
          },
          {
            kind: 'info',
            text: 'Password must be a minimum of fourteen (14) characters and include at least one (1) character from three (3) of the four (4) groups below: lower-case characters (a-z), upper-case characters (A-Z), digits (0-9), punctuation and special characters.',
          },
          {
            kind: 'text',
            label: 'New password',
            required: true,
            value: '••••••••••••••',
            note: {
              ko: '새 비밀번호',
              how: '14자↑ · 소문자/대문자/숫자/특수문자 중 3가지↑. 예) Sydney2027Kildong',
            },
          },
          {
            kind: 'text',
            label: 'Re-type new password',
            required: true,
            value: '••••••••••••••',
            note: { ko: '비밀번호 다시 입력', how: '같은 비밀번호를 한 번 더 써요.' },
          },
        ],
      },
      {
        heading: 'Secret questions and answers',
        fields: [
          {
            kind: 'info',
            text: 'Note: you will need to remember the exact answers to these questions if you forget your password.',
          },
          ...[1, 2, 3].map(secretQuestion),
        ],
      },
      {
        heading: 'Declaration',
        fields: [
          {
            kind: 'check',
            label:
              'I accept the ImmiAccount terms and conditions to access the Department of Home Affairs services and agree to an ImmiAccount being created in my name. All details on this form are correct.',
            required: true,
            note: {
              ko: '약관 동의',
              how: '약관 동의 + 입력 정보가 맞다는 확인 → 위 링크로 약관 읽고 체크',
            },
          },
        ],
      },
      {
        heading: 'Security check',
        fields: [
          {
            kind: 'check',
            label: 'I am not a robot',
            required: true,
            note: { ko: '로봇이 아니에요', how: '직접 체크하고, 그림 문제가 나오면 풀어요.' },
          },
        ],
      },
    ],
    facts: [
      {
        text: '비밀번호 14~100자 · 소문자/대문자/숫자/특수문자 중 3가지↑ · 최근 8개 재사용 불가',
        source: 'passwordHelp',
      },
      {
        text: '보안 질문 답: 3~100자 · 같은 답 금지 · 재설정 때 대소문자·문장부호까지 똑같이 · 상담원에게 질문이 보일 수 있음',
        source: 'secretHelp',
      },
      {
        text: '인증 앱 분실 → 비밀번호 + 보안 질문 답으로 복구',
        source: 'accessAccount',
      },
    ],
  },
  {
    id: 'a3',
    part: WALK_PARTS.account,
    title: '인증 앱(MFA) 고르기',
    screenTitle: 'Create an ImmiAccount',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Setting up your multi-factor authentication',
        fields: [
          {
            kind: 'info',
            text: 'Multi-factor authentication (MFA) gives you an extra layer of security and keeps your personal information secure from cybercrime attacks and hackers.',
          },
          {
            kind: 'info',
            text: 'Once set up, whenever you log in to ImmiAccount, you will enter: your username and password, a code from the app.',
          },
          {
            kind: 'radio',
            label: 'Do you have an authenticator app?',
            required: true,
            options: [
              {
                text: 'I am new to this and need to install an authenticator app',
                selected: false,
              },
              { text: 'I already have an authenticator app', selected: true },
            ],
            note: {
              ko: '인증 앱이 있나요?',
              how: '앱 있음 → "I already have…" / 없음 → "I am new to this…" (앱은 무료)',
              warn: '앱 삭제·폰 교체 → 비밀번호 + 보안 질문으로 복구',
            },
          },
          {
            kind: 'info',
            text: 'Help - I need another option',
          },
        ],
      },
    ],
    steps: [
      '앞 화면 Next → 계정 생성 → 이 화면',
      '앱 있는지 고르기 → Next',
      '폰·앱을 못 쓰면 "I need another option" → 이메일 인증 (보안 약함, 꼭 필요할 때만)',
    ],
    facts: [
      {
        text: '인증 앱: Google·Microsoft Authenticator, Duo 등 무료 앱 (전용 앱 없음) · 코드는 30초마다 바뀜',
        source: 'mfa',
      },
    ],
  },
  {
    id: 'a3a',
    part: WALK_PARTS.account,
    title: '인증 앱 열어 두기',
    screenTitle: 'Create an ImmiAccount',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Connect ImmiAccount to your authenticator app',
        fields: [
          { kind: 'info', tone: 'sub', text: 'Step 2' },
          {
            kind: 'info',
            text: 'Open the authenticator app on your device and prepare to connect to your ImmiAccount.',
            ko: '폰에서 인증 앱 열기',
          },
          {
            kind: 'info',
            text: 'Each app will have slightly different wording.',
            ko: '앱마다 버튼 이름 조금 다름',
          },
          {
            kind: 'info',
            tone: 'strong',
            text: "On most apps, you tap on a '+' icon to add a new account.",
            ko: "보통 '+' → 계정 추가",
          },
          {
            kind: 'card',
            phone: true,
            title: 'Free apps that can be used on a smart phone:',
            items: [
              'Microsoft Authenticator',
              'Google Authenticator',
              'LastPass Authenticator',
              'Duo Mobile and more.',
            ],
            ko: '무료 인증 앱',
          },
          {
            kind: 'info',
            text: 'Having trouble getting MFA to work?',
            link: 'Get more information (opens in a new window).',
            ko: 'MFA 도움말 링크',
          },
        ],
      },
    ],
    steps: [
      '입력 칸 없음 · 인증 앱 열어 두기',
      '앱 없으면 → 앱스토어·플레이스토어에서 Google/Microsoft Authenticator 설치 (무료)',
      "앱에서 '+' 찾아 두기 → Next → 다음 화면에서 QR 찍기",
    ],
  },
  {
    id: 'a3b',
    part: WALK_PARTS.account,
    title: 'QR 코드 찍기',
    screenTitle: 'Create an ImmiAccount',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Scan or enter a code',
        fields: [
          { kind: 'info', tone: 'sub', text: 'Step 3' },
          {
            kind: 'info',
            text: 'Your app should be asking you to scan a QR code, or enter a shared secret code.',
            ko: 'QR 찍기 또는 비밀 코드 입력',
          },
          {
            kind: 'info',
            text: 'In the app, scan the QR code below.',
            ko: '앱으로 QR 찍기',
          },
          { kind: 'qr', ko: '실제 화면에는 내 계정 전용 QR 코드가 나와요(위 무늬는 가짜).' },
          {
            kind: 'info',
            text: "If you can't scan the QR code, enter the shared secret code below:",
            ko: 'QR 안 되면 → 아래 코드를 앱에 직접 입력',
          },
          {
            kind: 'info',
            tone: 'strong',
            text: 'Shared secret code: ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',
            ko: '공유 비밀 코드 (예시는 가짜, 실제는 32자)',
          },
        ],
      },
    ],
    steps: [
      "앱 '+' → QR 코드 스캔 → 화면 QR 찍기",
      "카메라 안 되면 → '설정 키 입력' → 이름 ImmiAccount, 키 = Shared secret code",
      '앱에 ImmiAccount 6자리 숫자가 생기면 → Next',
    ],
  },

  {
    id: 'a3c',
    part: WALK_PARTS.account,
    title: '6자리 코드 넣기',
    screenTitle: 'Create an ImmiAccount',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Enter your 6 digit code',
        fields: [
          { kind: 'info', tone: 'sub', text: 'Step 4' },
          {
            kind: 'info',
            text: 'Fields marked * must be completed.',
          },
          {
            kind: 'info',
            text: 'Enter the 6-digit authentication code from your authenticator app.',
            ko: '앱의 6자리 코드 입력',
          },
          {
            kind: 'text',
            label: 'Code',
            required: true,
            value: '123456',
            note: {
              ko: '인증 코드',
              how: '앱의 ImmiAccount 6자리 숫자 (띄어쓰기 없이)',
              warn: '30초마다 바뀜 → 바뀌기 직전이면 새 숫자로',
            },
          },
          {
            kind: 'info',
            text: 'Having trouble? Choose',
            link: 'another method or restart.',
            ko: '안 되면 → 이메일 인증 또는 처음부터',
          },
        ],
      },
    ],
    steps: [
      '앱에서 ImmiAccount 6자리 확인',
      'Code 칸에 넣고 Next를 눌러요.',
      '코드 틀림 → 폰 시간 자동 설정 확인 → 새 숫자로 다시',
    ],
  },
  {
    id: 'a3d',
    part: WALK_PARTS.account,
    title: '가입 완료 확인',
    screenTitle: 'Login successful',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Information',
        fields: [
          {
            kind: 'info',
            tone: 'strong',
            text: 'Your ImmiAccount has been created.',
            ko: 'ImmiAccount가 만들어졌어요.',
          },
          {
            kind: 'info',
            text: 'Your username is abc@gmail.com.',
            ko: '내 아이디 (예시 abc@gmail.com)',
          },
          {
            kind: 'info',
            text: 'You are enabled for app authentication. Each time you log in, you will need to enter the code from your authenticator app. If you are no longer able to use an authenticator app, you can reset your multi-factor authentication on the login page.',
            ko: '앱 인증 켜짐 → 로그인마다 코드 입력 · 앱을 못 쓰면 로그인 화면에서 MFA 재설정',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: '(이민성 공지 여러 개)',
            ko: '아래 긴 공지는 417과 무관하면 넘기기',
          },
        ],
      },
    ],
    steps: [
      '"Your ImmiAccount has been created."가 보이면 가입이 끝난 거예요.',
      '아이디(username) 메모',
      '맨 아래 Next → My applications',
    ],
    facts: [
      {
        text: '로그인마다 6자리 코드 · 앱을 못 쓰면 비밀번호 + 보안 질문 → MFA 재설정',
        source: 'accessAccount',
      },
    ],
  },
  {
    id: 'a4',
    part: WALK_PARTS.account,
    title: '로그인',
    screenTitle: 'Login to ImmiAccount',
    screenCheckedOn: '2026-12-06',
    button: 'Login',
    sections: [
      {
        fields: [
          {
            kind: 'text',
            label: 'Username',
            required: true,
            value: 'kildong2027',
            note: {
              ko: '아이디',
              how: '가입 때 정한 아이디 (따로 안 정했으면 이메일)',
            },
          },
          {
            kind: 'text',
            label: 'Password',
            required: true,
            value: '••••••••••',
            note: {
              ko: '비밀번호',
              how: '가입 때 정한 비밀번호 → Login → 6자리 코드 화면',
              warn: '폰 교체로 앱을 못 쓰면 → 아래 "multi-factor authentication app" 링크 (보안 질문 답 필요)',
            },
          },
        ],
      },
    ],
    steps: [
      'Login → 앱의 6자리 코드',
      '"Login successful" 화면이 나와요. 위에 이민성 공지가 길게 있고, 맨 아래에 마지막 로그인 시각과 Next 버튼이 있어요.',
      'Next → My applications summary',
    ],
  },
  {
    id: 'b1',
    part: WALK_PARTS.form,
    title: '새 신청서 시작',
    screenTitle: 'New application',
    screenCheckedOn: '2026-12-06',
    button: null,
    sections: [
      {
        fields: [
          {
            kind: 'radio',
            label: 'Working Holiday Maker',
            required: true,
            options: [
              { text: 'Work and Holiday Visa (462)', selected: false },
              { text: 'Working Holiday Visa (417)', selected: true },
            ],
            note: {
              ko: '워킹홀리데이',
              how: 'Working Holiday Maker 펼치기 → Working Holiday Visa (417)',
              warn: '462는 다른 나라용 → 한국은 417 · Registration - Second/Third…는 세컨·써드 등록용',
            },
          },
        ],
      },
    ],
    steps: [
      '로그인 후 첫 화면(My applications summary) 위쪽 New application 클릭',
      '비자 목록 맨 아래 Working Holiday Maker 펼치기 → Working Holiday Visa (417) 클릭 → 신청서 시작',
      '잘못 눌렀으면 목록 아래 Cancel',
    ],
    facts: [
      {
        text: '첫 417: 18~30세(일부 국가 35세) · 호주 밖에서 온라인 신청 · 가족 동반 불가',
        source: 'first417',
      },
      {
        text: '신청·결과 때 모두 호주 밖 · 현재 위치 정확히',
        source: 'first417',
      },
    ],
  },
  {
    id: 'f01',
    part: WALK_PARTS.form,
    title: '1/13 약관 동의',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Terms and Conditions',
        fields: [
          { kind: 'info', tone: 'sub', text: '1/13' },
          {
            kind: 'info',
            text: '',
            link: 'View Terms and Conditions',
            ko: '이용 약관 보기',
          },
          { kind: 'info', text: '', link: 'View Privacy statement', ko: '개인정보 처리 방침 보기' },
          {
            kind: 'check',
            label: 'I have read and agree to the terms and conditions',
            required: true,
            note: {
              ko: '약관을 읽었고 동의해요',
              how: '두 링크 읽고 체크 → Next',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'f02',
    part: WALK_PARTS.form,
    title: '2/13 신청 기본 정보',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Application context',
        fields: [{ kind: 'info', tone: 'sub', text: '2/13' }],
      },
      {
        heading: 'Current location',
        fields: [
          {
            kind: 'info',
            text: "Give details of the applicant's current location.",
            ko: '지금 있는 곳',
          },
          {
            kind: 'text',
            label: 'Current location',
            required: true,
            value: 'KOREA, SOUTH ▾',
            note: {
              ko: '현재 있는 나라',
              how: 'KOREA, SOUTH (K 근처)',
              warn: 'KOREA, NORTH = 북한 · AUSTRALIA 선택 불가 (호주 밖 신청)',
            },
          },
          {
            kind: 'info',
            text: "Select the applicant's citizenship or visa status in their current location.",
            ko: '나라를 고르면 나오는 칸 · 그 나라에서의 신분',
          },
          {
            kind: 'text',
            label: 'Legal status',
            required: true,
            value: 'Citizen ▾',
            note: {
              ko: '그 나라에서의 신분',
              how: '한국인 → Citizen (Permanent Resident 영주권, Visitor 방문, Student 학생, Work Visa 취업, No Legal Status 자격 없음, Other 기타)',
            },
          },
        ],
      },
      {
        heading: 'Current application',
        fields: [
          {
            kind: 'radio',
            label:
              'Will the applicant be accompanied by dependent children at any time during their stay in Australia on this visa?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '이 비자로 호주에서 부양 자녀와 지내나요?',
              how: 'No (워홀은 자녀 동반 불가)',
            },
          },
          {
            kind: 'radio',
            label:
              'Has the applicant ever been granted and entered Australia on a Work and Holiday visa (subclass 462) before?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '전에 462로 호주에 간 적 있나요?',
              how: 'No (한국 여권은 417) · 다른 여권으로 462를 받은 적 있을 때만 Yes',
            },
          },
        ],
      },
      {
        heading: 'Application Type',
        fields: [
          {
            kind: 'radio',
            label: 'Select the type of working holiday visa the applicant is applying for:',
            required: true,
            options: [
              { text: 'First Working Holiday visa (subclass 417)', selected: true },
              { text: 'Second Working Holiday visa (subclass 417)', selected: false },
              { text: 'Third Working Holiday visa (subclass 417)', selected: false },
            ],
            note: {
              ko: '어떤 워홀 비자?',
              how: '처음 → First · Second·Third는 지역 근무를 채운 뒤',
            },
          },
          {
            kind: 'radio',
            label:
              'Has the applicant been granted and entered Australia on a first Working Holiday visa (subclass 417) before?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '전에 첫 417로 호주에 간 적 있나요?',
              how: '처음 신청하면 No예요.',
            },
          },
        ],
      },
      {
        heading: 'Proposed arrival date',
        fields: [
          {
            kind: 'text',
            label: 'Proposed arrival date',
            required: true,
            value: '01 Mar 2027',
            note: {
              ko: '호주 도착 예정일',
              how: '첫 417을 고르면 나옴 · 달력 또는 "01 Mar 2027" · 미정이면 예상 날짜',
              warn: '승인 전 항공권 확정 X (심사 몇 달)',
            },
          },
        ],
      },
    ],
    steps: ['이 페이지부터 아래에 Save 버튼이 생겨요. 저장하면 나중에 이어 쓸 수 있어요.'],
  },
  {
    id: 'f03',
    part: WALK_PARTS.form,
    title: '3/13 여권·인적 사항',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Applicant',
        fields: [
          {
            kind: 'info',
            tone: 'sub',
            text: '3/13',
          },
          {
            kind: 'info',
            tone: 'strong',
            text: 'Information: Entering names incorrectly may result in denial of permission to board an aircraft to Australia, or result in delays in border processing on arrival to Australia, even if the applicant has been granted a visa.',
            ko: '이름이 틀리면 → 탑승 거부·입국 지연 가능',
          },
        ],
      },
      {
        heading: 'Passport details',
        fields: [
          {
            kind: 'info',
            text: "Enter the following details as they appear in the applicant's personal passport.",
            ko: '여권 그대로 입력',
          },
          {
            kind: 'text',
            label: 'Family name',
            required: true,
            value: 'HONG',
            note: {
              ko: '성',
              how: '여권 Surname 그대로 (대문자)',
            },
          },
          {
            kind: 'text',
            label: 'Given names',
            required: true,
            value: 'KILDONG',
            note: {
              ko: '이름',
              how: '여권 Given names 그대로 · KIL DONG → 띄어쓰기, KIL-DONG → 붙임표 유지',
            },
          },
          {
            kind: 'radio',
            label: 'Sex',
            required: true,
            options: [
              { text: 'Female', selected: false },
              { text: 'Male', selected: true },
              { text: 'Other', selected: false },
            ],
            note: {
              ko: '성별',
              how: '여권 성별대로 (F → Female, M → Male)',
            },
          },
          {
            kind: 'text',
            label: 'Date of birth',
            required: true,
            value: '01 Jan 2000',
            note: {
              ko: '생년월일',
              how: '달력 또는 01 Jan 2000 (일 월 연)',
            },
          },
          {
            kind: 'text',
            label: 'Passport number',
            required: true,
            value: 'M12345678',
            note: {
              ko: '여권 번호',
              how: '여권 오른쪽 위 번호 (띄어쓰기 없이)',
              warn: `0과 O 구분 · 비우면 → "'Passport number' is a required field." 오류`,
            },
          },
          {
            kind: 'text',
            label: 'Country of passport',
            required: true,
            value: 'KOREA, REPUBLIC OF (SOUTH) - KOR ▾',
            note: {
              ko: '여권 발급 나라',
              how: 'KOREA, REPUBLIC OF (SOUTH) - KOR',
              warn: '바로 위 PRK = 북한',
            },
          },
          {
            kind: 'text',
            label: 'Nationality of passport holder',
            required: true,
            value: 'KOREA, REPUBLIC OF (SOUTH) - KOR ▾',
            note: {
              ko: '여권 소지자 국적',
              how: '한국 국적 → 위와 같은 KOR',
            },
          },
          {
            kind: 'text',
            label: 'Date of issue',
            required: true,
            value: '01 Jan 2024',
            note: {
              ko: '여권 발급일',
              how: '여권 Date of issue (예: 01 Jan 2024)',
            },
          },
          {
            kind: 'text',
            label: 'Date of expiry',
            required: true,
            value: '01 Jan 2034',
            note: {
              ko: '여권 만료일',
              how: '여권 Date of expiry',
            },
          },
          {
            kind: 'text',
            label: 'Place of issue / issuing authority',
            required: true,
            value: 'MINISTRY OF FOREIGN AFFAIRS',
            note: {
              ko: '발급 기관',
              how: '여권 Authority 칸 그대로 → MINISTRY OF FOREIGN AFFAIRS',
            },
          },
          {
            kind: 'info',
            text: 'It is strongly recommended that the passport be valid for at least six months.',
            ko: '여권 유효기간 6개월↑ 권장',
          },
        ],
      },
      {
        heading: 'National identity card',
        fields: [
          {
            kind: 'radio',
            label: 'Does this applicant have a national identity card?',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '국가 신분증이 있나요?',
              how: '주민등록증 있음 → Yes → Add details 표 → Add로 한 줄 입력',
            },
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Add details: Family name · Given names · Identification number · Country of issue · Actions  [Add]',
            ko: 'Yes 선택 시 나오는 표 · Add → 이름·주민등록번호·발급 나라',
          },
          {
            kind: 'info',
            text: 'Holders of passports issued by the country specified above are required to provide details of a valid national identity card issued by the same country. The Department requires this information to assist with processing the application. Delays could occur if the information is not provided.',
            ko: 'No 선택 시 안내: 한국 여권은 신분증 정보 필수, 없으면 심사 지연 → Yes 선택',
          },
        ],
      },
      {
        heading: 'Place of birth',
        fields: [
          {
            kind: 'text',
            label: 'Town / City',
            required: true,
            value: 'SEOUL',
            note: {
              ko: '태어난 도시',
              how: '실제 태어난 시·군 (영어). 예) SEOUL, BUSAN',
            },
          },
          {
            kind: 'text',
            label: 'State / Province',
            required: true,
            value: 'SEOUL',
            note: {
              ko: '도·광역시',
              how: '태어난 도·광역시 (영어). 예) SEOUL, GYEONGGI-DO',
            },
          },
          {
            kind: 'text',
            label: 'Country of birth',
            required: true,
            value: 'KOREA, SOUTH ▾',
            note: {
              ko: '태어난 나라',
              how: 'KOREA, SOUTH (KOREA (SO STATED) 아님)',
            },
          },
        ],
      },
      {
        heading: 'Relationship status',
        fields: [
          {
            kind: 'text',
            label: 'Relationship status',
            required: true,
            value: 'Never Married ▾',
            note: {
              ko: '혼인 상태',
              how: '미혼 → Never Married (De Facto 사실혼, Divorced 이혼, Engaged 약혼, Married 기혼, Separated 별거, Widowed 사별)',
            },
          },
        ],
      },
      {
        heading: 'Other names / spellings',
        fields: [
          {
            kind: 'radio',
            label: 'Is this applicant currently, or have they ever been known by any other names?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '다른 이름을 쓴 적 있나요?',
              how: '개명·영문 이름 변경 → Yes, 없으면 No',
            },
          },
        ],
      },
      {
        heading: 'Citizenship',
        fields: [
          {
            kind: 'radio',
            label:
              'Is this applicant a citizen of the selected country of passport (KOREA, REPUBLIC OF (SOUTH))?',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '여권 나라의 시민인가요?',
              how: '한국 국민 → Yes',
              warn: '여권 나라를 바꾸면 이 답이 지워질 수 있음 → Next 전 Yes 확인',
            },
          },
          {
            kind: 'radio',
            label: 'Is this applicant a citizen of any other country?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '다른 나라 국적도 있나요?',
              how: '이중 국적 아니면 No',
            },
          },
        ],
      },
      {
        heading: 'Other passports or documents for travel',
        fields: [
          {
            kind: 'radio',
            label: 'Does this applicant have any other passports or documents for travel?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '다른 여권·여행 문서?',
              how: '여권 하나뿐이면 No',
            },
          },
        ],
      },
      {
        heading: 'Other identity documents',
        fields: [
          {
            kind: 'radio',
            label: 'Does this applicant have other identity documents?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '다른 신분 서류가 있나요?',
              how: '다른 신분증(운전면허 등)을 적으려면 Yes, 아니면 No',
            },
          },
        ],
      },
      {
        heading: 'Health examination',
        fields: [
          {
            kind: 'radio',
            label:
              'Has this applicant undertaken a health examination for an Australian visa in the last 12 months?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '최근 12개월 안에 호주 비자 신체검사?',
              how: '없으면 No · 있으면 Yes → 검사 정보 입력',
            },
          },
        ],
      },
    ],
    steps: ['예시 값은 가짜 → 여권 보고 그대로', '날짜 = 01 Jan 2000 (일 월 연)'],
    facts: [
      {
        text: '신분 서류: 여권 인적 사항 면 사본',
        source: 'first417',
      },
    ],
  },
  {
    id: 'f05',
    part: WALK_PARTS.form,
    title: '5/13 중요 정보 확인',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Critical data confirmation',
        fields: [
          {
            kind: 'info',
            tone: 'sub',
            text: '5/13',
          },
          {
            kind: 'info',
            text: 'All information provided is important to the processing of this application.',
            ko: '모든 정보가 심사에 중요',
          },
          {
            kind: 'info',
            text: 'If the information included on this page is incorrect, it may lead to denial of permission to board an aircraft to Australia, even if a visa has been granted.',
            ko: '틀리면 → 비자가 나와도 탑승 거부 가능',
          },
          {
            kind: 'info',
            tone: 'strong',
            text: 'Confirm that the following information is correct and that it is in the correct fields.',
            ko: '정보 확인 · 칸 뒤바뀜 확인',
          },
          { kind: 'info', text: 'Family name', value: 'HONG', ko: '성' },
          { kind: 'info', text: 'Given names', value: 'KILDONG', ko: '이름' },
          { kind: 'info', text: 'Sex', value: 'Male', ko: '성별' },
          { kind: 'info', text: 'Date of birth', value: '01 Jan 2000', ko: '생년월일' },
          { kind: 'info', text: 'Country of birth', value: 'KOREA, SOUTH', ko: '태어난 나라' },
          { kind: 'info', text: 'Passport number', value: 'M12345678', ko: '여권 번호' },
          {
            kind: 'info',
            text: 'Country of passport',
            value: 'KOREA, REPUBLIC OF (SOUTH) - KOR',
            ko: '여권 발급 나라',
          },
          {
            kind: 'radio',
            label: 'Is the above information correct?',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '위 정보가 맞나요?',
              how: '여권과 한 줄씩 비교 → 맞으면 Yes / 틀리면 Previous → 3/13 수정',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'f06',
    part: WALK_PARTS.form,
    title: '6/13 연락처',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Contact details',
        fields: [
          {
            kind: 'info',
            tone: 'sub',
            text: 'Transaction Reference Number (TRN): ABCD1234EF   6/13',
            ko: '여기부터 맨 위에 TRN(신청서 번호) 표시 (예시는 가짜)',
          },
        ],
      },
      {
        heading: 'Country of residence',
        fields: [
          {
            kind: 'text',
            label: 'Usual country of residence',
            required: true,
            value: 'KOREA, SOUTH ▾',
            note: { ko: '평소 사는 나라', how: '한국에 살면 KOREA, SOUTH를 골라요.' },
          },
        ],
      },
      {
        heading: 'Department office',
        fields: [
          {
            kind: 'info',
            text: 'The applicant may be required to attend an Australian Government Office for an interview. Which is the closest office to the applicant’s current location?',
            ko: '면접용 가장 가까운 호주 정부 사무소는?',
          },
          {
            kind: 'text',
            label: 'Office',
            required: true,
            value: '목록에서 가장 가까운 곳 ▾',
            note: {
              ko: '가까운 사무소',
              how: '서울 사무소 폐쇄 → 목록에 한국 없음 → 목록 중 지금 있는 곳에서 가장 가까운 곳 · 글자를 치면 목록이 좁혀짐',
              warn: '옛 블로그의 South Korea, Seoul은 지금 없음 · 면접이 필요할 때 갈 곳일 뿐',
            },
          },
        ],
      },
      {
        heading: 'Residential address',
        fields: [
          {
            kind: 'info',
            text: 'Note that a street address is required. A post office address cannot be accepted as a residential address.',
            ko: '실제 사는 주소 (사서함 X)',
          },
          {
            kind: 'text',
            label: 'Country',
            required: true,
            value: 'KOREA, SOUTH ▾',
            note: {
              ko: '나라',
              how: 'KOREA, SOUTH → State가 목록으로 바뀜',
            },
          },
          {
            kind: 'text',
            label: 'Address',
            required: true,
            value: '123 SEJONG-DAERO',
            note: {
              ko: '주소(두 줄)',
              how: '영문 도로명 주소 · 1줄 번호+도로명 / 2줄 동·호. 예) 123 SEJONG-DAERO / 101-1001',
            },
          },
          {
            kind: 'text',
            label: 'Suburb / Town',
            required: true,
            value: 'JONGNO-GU',
            note: { ko: '시·군·구', how: '구나 시를 영어로 써요. 예) JONGNO-GU, SEONGNAM-SI' },
          },
          {
            kind: 'text',
            label: 'State or Province',
            required: true,
            value: 'SEOUL-TEUKBYEOLSI (SEOUL) ▾',
            note: {
              ko: '시·도',
              how: '목록 선택 · 서울 → SEOUL-TEUKBYEOLSI (SEOUL)',
            },
          },
          {
            kind: 'text',
            label: 'Postal code',
            required: true,
            value: '03000',
            note: { ko: '우편번호', how: '5자리 우편번호를 써요.' },
          },
        ],
      },
      {
        heading: 'Postal address',
        fields: [
          {
            kind: 'radio',
            label: 'Is the postal address the same as the residential address?',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '우편 주소 = 사는 주소?',
              how: '같으면 Yes · No → 우편 주소 칸',
            },
          },
        ],
      },
      {
        heading: 'Contact telephone numbers',
        fields: [
          {
            kind: 'info',
            text: 'Enter numbers only with no spaces.',
            ko: '숫자만',
          },
          {
            kind: 'text',
            label: 'Home phone',
            required: false,
            value: '',
            note: { ko: '집 전화', how: '없으면 비워 둬요.' },
          },
          {
            kind: 'text',
            label: 'Business phone',
            required: false,
            value: '',
            note: { ko: '회사 전화', how: '없으면 비워 둬요.' },
          },
          {
            kind: 'text',
            label: 'Mobile / Cell phone',
            required: false,
            value: '821012345678',
            note: {
              ko: '휴대폰',
              how: '+ 없이 숫자만 · 010-1234-5678 → 821012345678',
              tool: 'phone',
            },
          },
        ],
      },
      {
        heading: 'Email address',
        fields: [
          {
            kind: 'text',
            label: 'Email address',
            required: true,
            value: 'abc@gmail.com',
            note: {
              ko: '이메일',
              how: 'ImmiAccount 이메일이 기본값 · 접수·결과 안내가 여기로',
            },
          },
        ],
      },
    ],
    steps: ['맨 위 TRN(신청서 번호)을 적어 두세요. 나중에 신청서를 찾을 때 써요.'],
    facts: [
      {
        text: '2026-06-30 주한호주대사관 비자 사무소 운영 종료 → 문의·서류는 ImmiAccount로',
        source: 'embassySeoul',
      },
    ],
  },
  {
    id: 'f07',
    part: WALK_PARTS.form,
    title: '7/13 대리 수령인',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Authorised recipient',
        fields: [
          { kind: 'info', tone: 'sub', text: '7/13' },
          {
            kind: 'info',
            text: 'This authorises the department to send the authorised person all written correspondence that would otherwise be sent directly to the applicant.',
            ko: '허락하면 모든 서면 연락이 그 사람에게',
          },
          {
            kind: 'radio',
            label:
              'Does the applicant authorise another person to receive written correspondence on their behalf?',
            required: true,
            options: [
              { text: 'No', selected: true },
              { text: 'Yes, a registered migration agent', selected: false },
              { text: 'Yes, a legal practitioner', selected: false },
              { text: 'Yes, another person', selected: false },
            ],
            note: {
              ko: '다른 사람이 대신 연락 받나요?',
              how: '혼자 신청 → No · 에이전트·변호사·다른 사람에게 맡길 때만 Yes',
            },
          },
          {
            kind: 'info',
            text: "This person is referred to as the 'authorised recipient'.",
            ko: "이 사람 = '대리 수령인'",
          },
        ],
      },
      {
        heading: 'Electronic communication',
        fields: [
          {
            kind: 'info',
            text: 'The Department prefers to communicate electronically as this provides a faster method of communication.',
            ko: 'No 선택 시 나옴 · 이메일 연락 선호',
          },
          {
            kind: 'info',
            text: 'All correspondence, including notification of the outcome of the application will be sent to:',
            ko: '결과 포함 모든 연락 → 아래 이메일',
          },
          {
            kind: 'text',
            label: 'Email address',
            required: true,
            value: 'abc@gmail.com',
            note: {
              ko: '연락받을 이메일',
              how: '6/13 이메일이 기본값 · 결과도 여기로 → 자주 보는 주소인지 확인',
            },
          },
          {
            kind: 'info',
            text: 'Note: The holder of this email address may receive a verification email from the Department if the address has not already been verified. If the address holder receives a verification email, they should click on the link to verify their address before this application is submitted.',
            ko: '미인증 메일이면 인증 메일이 올 수 있음 → 제출 전 링크 클릭',
          },
        ],
      },
    ],
  },
  {
    id: 'f08',
    part: WALK_PARTS.form,
    title: '8/13 직업·학력',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Occupation and education',
        fields: [{ kind: 'info', tone: 'sub', text: '8/13' }],
      },
      {
        heading: 'Occupation',
        fields: [
          {
            kind: 'text',
            label: 'Usual occupation of the applicant',
            required: true,
            value: 'Student',
            note: {
              ko: '평소 직업',
              how: '현재 직업을 영어로 (목록 없음). 예) Student, Office worker, Unemployed',
            },
          },
          {
            kind: 'radio',
            label: 'Does the applicant intend to work during their time in Australia?',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '호주에서 일할 계획?',
              how: '일할 계획 → Yes → Industry type 칸',
            },
          },
          {
            kind: 'info',
            text: 'Select the industry the applicant intends to seek employment in.',
            ko: '일하려는 업종을 고르세요.',
          },
          {
            kind: 'text',
            label: 'Industry type',
            required: true,
            value: 'Accommodation and Food Services ▾',
            note: {
              ko: '희망 업종',
              how: '19개 중 선택. 예) Accommodation and Food Services(숙박·음식), Agriculture, Forestry and Fishing(농장), Retail Trade(소매), Construction(건설)',
            },
          },
        ],
      },
      {
        heading: 'Education',
        fields: [
          {
            kind: 'info',
            text: "Select the applicant's highest qualification",
            ko: '최종 학력을 고르세요.',
          },
          {
            kind: 'text',
            label: 'Qualification',
            required: true,
            value: 'Bachelor Degree (Other) ▾',
            note: {
              ko: '최종 학력',
              how: '4년제 → Bachelor Degree / 전문대 → Associate Degree·Diploma / 고졸 → Senior Secondary School Certificate · 이공·경영 → "in Science, Business or Technology", 그 외 → "(Other)"',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'f10',
    part: WALK_PARTS.form,
    title: '10/13 건강 질문',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Health declarations',
        fields: [
          {
            kind: 'info',
            tone: 'sub',
            text: '10/13',
          },
          {
            kind: 'radio',
            label:
              'In the last five years, has any applicant visited, or lived, outside their country of passport, for more than 3 consecutive months? Do not include time spent in Australia.',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '최근 5년, 여권 나라 밖에서 3개월↑ 연속 체류? (호주 제외)',
              how: '없으면 No · Yes → 나라·시작일·종료일 표에 Add',
            },
          },
          {
            kind: 'radio',
            label:
              'Does any applicant intend to enter a hospital or a health care facility (including nursing homes) while in Australia?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '호주에서 병원·요양원 입소 계획?',
              how: '없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Does any applicant intend to work as, or study or train to be, a health care worker or work within a health care facility while in Australia?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '호주에서 의료 분야 근무·학업, 또는 의료 시설 근무 계획?',
              how: '없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Does any applicant intend to work, study or train within aged care or disability care while in Australia?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '호주에서 노인·장애인 돌봄 근무·학업 계획?',
              how: '계획이 없으면 No예요.',
            },
          },
          {
            kind: 'radio',
            label:
              'Does any applicant intend to work or be a trainee at a child care centre (including preschools and creches) while in Australia?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '호주에서 어린이집·유치원 근무·실습 계획?',
              how: '없으면 No · 오페어·보육 → Yes',
            },
          },
          {
            kind: 'radio',
            label:
              'Does any applicant intend to be in a classroom situation for more than 3 months (eg. as either a student, teacher, lecturer or observer)?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '3개월↑ 교실에 있을 계획? (학생·교사 등)',
              how: '어학원 3개월↑ → Yes, 아니면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant: ever had, or currently have, tuberculosis? been in close contact with a family member that has active tuberculosis? ever had a chest x-ray which showed an abnormality?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '결핵 병력·현재 감염? 활동성 결핵 가족과 접촉? 흉부 엑스레이 이상?',
              how: '셋 다 아니면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'During their proposed visit to Australia, does any applicant expect to incur medical costs, or require treatment or medical follow up for: blood disorder, cancer, heart disease, hepatitis B or C and/or liver disease, HIV infection, including AIDS, kidney disease, including dialysis, mental illness, pregnancy, respiratory disease that has required hospital admission or oxygen therapy, other?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '호주 체류 중 의료비·치료가 필요할 질환? (혈액·암·심장·간·HIV·신장·정신 질환, 임신 등)',
              how: '없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Does any applicant require ongoing medical care or need special equipment, assistive technology or assistance from others for daily living?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '계속 치료가 필요하거나 일상에 보조 기기·도움이 필요한가요?',
              how: '해당 없으면 No',
            },
          },
        ],
      },
    ],
    steps: ['사실대로 답해요. 답에 따라 신체검사 요청이 올 수 있어요.'],
    facts: [
      {
        text: '신체검사: 미리 또는 요청 시 · 비용 별도',
        source: 'first417',
      },
    ],
  },
  {
    id: 'f11',
    part: WALK_PARTS.form,
    title: '11/13 범죄·신원 질문',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Character declarations',
        fields: [
          { kind: 'info', tone: 'sub', text: '11/13' },
          {
            kind: 'info',
            text: 'If the applicant answers ‘Yes’ to any of the character declarations they must give all relevant details. For combined applications, state which applicant the declaration applies to.',
            ko: '하나라도 Yes → 자세히 기재',
          },
          {
            kind: 'info',
            text: 'If the matter relates to a criminal conviction, provide: the date and nature of the offence, full details of the sentence, dates of any period of imprisonment or other detention.',
            ko: '유죄 판결 → 날짜·내용·형량·구금 기간',
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been charged with any offence that is currently awaiting legal action?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '재판 대기 중인 형사 기소?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been convicted of an offence in any country (including any conviction which is now removed from official records)?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '어느 나라든 유죄 판결? (말소 포함)',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been the subject of a domestic violence or family violence order, or any other order, of a tribunal or court or other similar authority, for the personal protection of another person?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '접근 금지 등 보호 명령을 받은 적?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been the subject of an arrest warrant or Interpol notice?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '체포 영장·인터폴 수배?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been found guilty of a sexually based offence involving a child (including where no conviction was recorded)?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '아동 대상 성범죄 유죄?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label: 'Has any applicant ever been named on a sex offender register?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '성범죄자 명부 등록?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been acquitted of any offence on the grounds of unsoundness of mind or insanity?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '심신 상실로 무죄?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label: 'Has any applicant ever been found by a court not fit to plead?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '재판 능력 없음 판정?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been directly or indirectly involved in, or associated with, activities which would represent a risk to national security in Australia or any other country?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '국가 안보 위협 활동?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been charged with, or indicted for: genocide, war crimes, crimes against humanity, torture, slavery, or any other crime that is otherwise of a serious international concern?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '학살·전쟁 범죄·고문 등 국제 범죄 기소?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been associated with a person, group or organisation that has been or is involved in criminal conduct?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '범죄 관련 사람·단체와 관련?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been associated with an organisation engaged in violence or engaged in acts of violence (including war, insurgency, freedom fighting, terrorism, protest) either overseas or in Australia?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '폭력 단체 관련·폭력 가담? (전쟁·테러 등)',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever served in a military force, police force, state sponsored / private militia or intelligence agency (including secret police)?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '군대·경찰·민병대·정보기관 복무?',
              how: '군 복무를 마쳤으면 확인 후 사실대로 → Yes면 표에 이름·나라·시작일·종료일 Add',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever undergone any military/paramilitary training, been trained in weapons/explosives or in the manufacture of chemical/biological products?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '군사·무기·폭발물·화학 제품 훈련?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been involved in people smuggling or people trafficking offences?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '밀입국 알선·인신매매 관여?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever been removed, deported or excluded from any country (including Australia)?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '추방·입국 거부 (호주 포함)?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label: 'Has any applicant ever overstayed a visa in any country (including Australia)?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '비자 기간 초과 체류 (호주 포함)?',
              how: '해당 없으면 No',
            },
          },
          {
            kind: 'radio',
            label:
              'Has any applicant ever had any outstanding debts to the Australian Government or any public authority in Australia?',
            required: true,
            options: [
              { text: 'Yes', selected: false },
              { text: 'No', selected: true },
            ],
            note: {
              ko: '호주 정부에 갚지 않은 빚?',
              how: '해당 없으면 No',
            },
          },
        ],
      },
    ],
    steps: ['사실대로 답해요. Yes면 내용을 적는 칸이 나와요.'],
  },
  {
    id: 'f12',
    part: WALK_PARTS.form,
    title: '12/13 워홀 비자 서약',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Working holiday declarations',
        fields: [
          { kind: 'info', tone: 'sub', text: '12/13' },
          {
            kind: 'info',
            tone: 'strong',
            text: 'Warning: Giving false or misleading information is a serious offence.',
            ko: '거짓 정보 = 중대 범죄',
          },
          {
            kind: 'info',
            text: 'The applicant declares that they:',
            ko: '아래 내용을 서약',
          },
          {
            kind: 'radio',
            label: 'Understand that they must abide by the conditions of the visa.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: { ko: '비자 조건을 지켜야 한다는 걸 이해해요.', how: 'Yes를 골라요.' },
          },
          {
            kind: 'radio',
            label:
              'Understand that the visa they are applying for does not permit them to be employed in Australia with one employer for more than 6 months without prior permission.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '허가 없이 한 고용주 밑 6개월 초과 근무 불가',
              how: 'Yes (같은 고용주 최대 6개월)',
            },
          },
          {
            kind: 'radio',
            label:
              'Understand that the visa they are applying for does not permit them to undertake studies or training for more than 4 months.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '공부·훈련 최대 4개월',
              how: 'Yes (어학원 등 최대 4개월)',
            },
          },
          {
            kind: 'radio',
            label:
              'Have sufficient funds for the initial period of their stay in Australia and for the fare to their intended overseas destination on leaving Australia.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '초기 체류비 + 출국 항공권 값이 있음',
              how: 'Yes (보통 AUD 5,000 + 출국 항공권)',
            },
          },
          {
            kind: 'radio',
            label:
              'Understand that any employment is incidental to their holiday in Australia and the purpose of working is to supplement their holiday funds.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '일은 여행 경비를 보태는 용도',
              how: 'Yes를 골라요.',
            },
          },
        ],
      },
    ],
    facts: [
      {
        text: '체류 자금: 보통 AUD 5,000 + 출국 항공권 값',
        source: 'first417',
      },
    ],
  },
  {
    id: 'f13',
    part: WALK_PARTS.form,
    title: '13/13 최종 서약',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Declarations',
        fields: [
          { kind: 'info', tone: 'sub', text: '13/13' },
          {
            kind: 'info',
            tone: 'strong',
            text: 'Warning: Giving false or misleading information is a serious offence.',
            ko: '거짓 정보 = 중대 범죄',
          },
          {
            kind: 'info',
            text: 'The applicants declare that they:',
            ko: '아래 내용을 서약',
          },
          {
            kind: 'radio',
            label: 'Have read and understood the information provided to them in this application.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '안내를 읽고 이해함',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              'Have provided complete and correct information in every detail on this form, and on any attachments to it.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '모든 정보를 정확히 냄',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              'Understand that if any fraudulent documents or false or misleading information has been provided with this application, or if any of the applicants fail to satisfy the Minister of their identity, the application may be refused and the applicant(s), and any member of their family unit, may become unable to be granted a visa for a specified period of time.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '위조·거짓 → 거절 + 일정 기간 비자 불가',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              'Understand that if documents are found to be fraudulent or information to be incorrect after the grant of a visa, the visa may subsequently be cancelled.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '나중에 밝혀져도 비자 취소 가능',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              'Understand that if this application is approved, any person not included in this application will not have automatic right of entry to Australia.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '신청서에 없는 사람은 자동 입국 불가',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              'Will inform the Department in writing immediately as they become aware of a change in circumstances (including change of address) or if there is any change relating to information they have provided in or with this application, while it is being considered.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '주소 등이 바뀌면 바로 서면 통보',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label: 'Have read the information contained in the Privacy Notice (Form 1442i).',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '개인정보 안내문(1442i) 읽음',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              "Understand that the department may collect, use and disclose the applicant's personal information (including biometric information and other sensitive information) as outlined in the Privacy Notice (Form 1442i).",
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '생체 정보 등 개인정보 수집·이용 동의',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              'Give consent to the collection of their fingerprints and facial image if required.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '필요하면 지문·얼굴 사진 제출 동의',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              "Understand that, if required to provide their fingerprints and facial image, the applicant's fingerprints and facial image and biographical information held by the Department may be given to Australian law enforcement agencies to help identify the applicant and determine eligibility for grant of the visa being applied for, and for law enforcement purposes.",
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '생체·인적 정보가 수사기관에 제공될 수 있음',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              "Give consent to Australian law enforcement agencies disclosing the applicant's biometric, biographical and criminal record information to the Department to help identify the applicant, to determine eligibility for grant of a visa and for law enforcement purposes.",
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '수사기관 → 이민성 정보 제공 동의',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              "Give consent to the Department using the applicant's biometric, biographical and criminal record information obtained for the purposes of the Migration Act 1958 or the Citizenship Act 2007.",
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '이민성의 정보 이용 동의',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              'I understand that if my visa ceases to be in effect and I do not hold another visa to remain in Australia at that time, I will be an unlawful non-citizen under the Migration Act 1958. As such, I will be expected to depart from Australia, and be subject to removal under the Migration Act 1958.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '비자 끝나고 다른 비자 없으면 → 출국 (안 하면 강제 퇴거)',
              how: 'Yes',
            },
          },
          {
            kind: 'radio',
            label:
              'Each applicant who is 18 years or over has read, or had explained to them, information provided by the Australian Government on Australian society and values, and agrees to the Australian values statement.',
            required: true,
            options: [
              { text: 'Yes', selected: true },
              { text: 'No', selected: false },
            ],
            note: {
              ko: '18세↑: 호주 가치 안내 읽음 + 선언 동의',
              how: 'Yes',
            },
          },
        ],
      },
    ],
    steps: ['지문·얼굴 사진 문항은 나중에 생체 정보 제출을 요청받을 수 있다는 뜻이에요.'],
  },
  {
    id: 'f14',
    part: WALK_PARTS.form,
    title: '검토 페이지',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Review Page',
        fields: [
          {
            kind: 'info',
            text: 'Please check that the information provided is correct before you continue.',
            ko: '넘어가기 전 정보 확인',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Application context',
            value: '[Click here to edit the Application context]',
            ko: '신청 기본 정보 (수정 버튼)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Applicant',
            value: '[Click here to edit the Applicant]',
            ko: '여권·인적 사항 (수정 버튼)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Critical data confirmation',
            value: '[Click here to edit the Critical data confirmation]',
            ko: '중요 정보 확인 (수정 버튼)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Contact details',
            value: '[Click here to edit the Contact details]',
            ko: '연락처 (수정 버튼)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Authorised recipient',
            value: '[Click here to edit the Authorised recipient]',
            ko: '대리 수령인 (수정 버튼)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Occupation and education',
            value: '[Click here to edit the Occupation and education]',
            ko: '직업·학력 (수정 버튼)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Health declarations',
            value: '[Click here to edit the Health declarations]',
            ko: '건강 질문 (수정 버튼)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Character declarations',
            value: '[Click here to edit the Character declarations]',
            ko: '범죄·신원 질문 (수정 버튼)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Working holiday declarations',
            value: '[Click here to edit the Working holiday declarations]',
            ko: '워홀 비자 서약 (수정 버튼)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Declarations',
            value: '[Click here to edit the Declarations]',
            ko: '최종 서약 (수정 버튼)',
          },
        ],
      },
    ],
    steps: ['틀린 곳 → "Click here to edit…" → 수정 · 이름·생년월일·여권 번호는 여권과 재확인'],
  },
  {
    id: 'c1',
    part: WALK_PARTS.pay,
    title: '서류 첨부',
    screenTitle: 'Attach documents',
    screenCheckedOn: '2026-12-06',
    button: 'Next',
    sections: [
      {
        heading: 'Attach documents',
        fields: [
          {
            kind: 'info',
            text: 'Attach the documents listed below then click Next and submit the application.',
            ko: '서류 첨부 → Next → 제출',
          },
          {
            kind: 'info',
            text: 'If you choose to submit the application without attaching all required documents, you will need to provide a reason. Applications submitted without all the required documents may take longer to process.',
            ko: '필수 서류가 빠지면 → 사유 기재 + 심사 지연',
          },
          {
            kind: 'info',
            text: 'HONG, KILDONG (01 Jan 2000) — 0 attachments received of 60 maximum.',
            ko: '1인 최대 60개',
          },
          { kind: 'info', tone: 'sub', text: 'Required', ko: '필수 서류' },
          {
            kind: 'text',
            label: 'Travel Document — Document Type: Passport',
            required: true,
            value: 'passport.pdf',
            note: {
              ko: '여권',
              how: '여권 사진면 스캔 → Description에 Passport → 파일 선택',
              warn: '여권 없이 Next → "The required Travel Document document has not been attached." 오류 (필수)',
            },
          },
          {
            kind: 'text',
            label: 'Evidence of funds for stay in Australia and departure — Document Type',
            required: true,
            value: 'Bank Statement - Personal ▾',
            note: {
              ko: '체류 자금 증빙',
              how: 'Bank Statement - Personal → 영문 잔고 증명 · 다른 서류면 Other (specify)',
            },
          },
        ],
      },
    ],
    steps: ['Required 2개 (여권·체류 자금 증빙) 필수', '올린 서류는 다시 못 받음 → 사본 보관'],
    facts: [
      {
        text: '서류는 이메일 X, 신청서에 첨부 · 사본 보관',
        source: 'attachDocuments',
      },
    ],
  },
  {
    id: 'c1b',
    part: WALK_PARTS.pay,
    title: '제출 직전 화면',
    screenTitle: 'Application for a Working Holiday Visa',
    screenCheckedOn: '2026-12-06',
    button: 'Submit Now',
    sections: [
      {
        heading: 'Submit Application',
        fields: [
          {
            kind: 'info',
            text: 'This application is now ready to submit. You can submit it now or return to your account and submit it at a later date.',
            ko: '지금 제출 또는 나중에 제출',
          },
          {
            kind: 'info',
            tone: 'strong',
            text: 'Your application will not be processed until after it is submitted.',
            ko: '제출해야 심사가 시작돼요.',
          },
        ],
      },
    ],
    steps: [
      'Submit Now → 결제 단계 · 누르기 전 검토 페이지 재확인',
      '준비 안 됐으면 → Go to my account (신청서 저장됨)',
    ],
  },
  {
    id: 'c2',
    part: WALK_PARTS.pay,
    title: '결제',
    screenTitle: 'Make a payment',
    screenCheckedOn: '2026-12-06',
    button: 'Submit',
    sections: [
      {
        heading: 'Application charges',
        fields: [
          {
            kind: 'info',
            text: 'Reference no. ABCD1234EF · Name HONG, Kildong · Date of birth 01 Jan 2000 · Amount (AUD) 840.00',
            ko: 'TRN·이름·생년월일·금액 (예시는 가짜)',
          },
          {
            kind: 'info',
            tone: 'strong',
            text: 'Total application charges: $840.00 (AUD)',
            ko: '총 신청비 AUD 840',
          },
        ],
      },
      {
        heading: 'Payment options',
        fields: [
          {
            kind: 'info',
            tone: 'strong',
            text: 'If you pay now, your application will be sent to the Australian Government. Your decision to pay will be final, your payment cannot be disputed, even if you change your mind about your application.',
            ko: '결제 → 호주 정부로 제출 · 되돌리기·이의 제기 불가',
          },
          {
            kind: 'radio',
            label: 'Select a payment option',
            required: true,
            options: [
              { text: 'Debit/credit card', selected: true },
              { text: 'PayPal (including Pay in 4)', selected: false },
              { text: 'UnionPay', selected: false },
              { text: 'BPAY (Australian bank accounts only)', selected: false },
            ],
            note: {
              ko: '결제 수단',
              how: '보통 카드나 PayPal · 수단마다 아래 칸이 바뀜 · BPAY는 호주 계좌 필요',
              warn: 'Submit = 되돌릴 수 없음 · 그만두려면 Cancel',
            },
          },
        ],
      },
      {
        heading: 'Payment by PayPal',
        fields: [
          {
            kind: 'info',
            text: 'PayPal surcharge (AUD) $ 0.00 · Total payment amount (AUD) $ 840.00',
            ko: 'PayPal 선택 시 → 수수료 0, 총 AUD 840',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Pay in 4 interest-free payments of $210.00. Learn more',
            ko: '4회 무이자 분할 가능 (회당 AUD 210)',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Upon clicking Submit you will be taken to the PayPal login screen.',
            ko: 'Submit → PayPal 로그인 → 결제 → ImmiAccount 복귀',
          },
        ],
      },
      {
        heading: 'Payment by UnionPay',
        fields: [
          {
            kind: 'info',
            text: 'UnionPay surcharge (AUD) $ 0.00 · Total payment amount (AUD) $ 840.00',
            ko: 'UnionPay 선택 시 → 금액만 (주소 칸 없음)',
          },
        ],
      },
      {
        heading: 'Payment by BPAY',
        fields: [
          {
            kind: 'info',
            tone: 'strong',
            text: 'Your BPAY payment must be paid in full within 3 days of submitting your application. If your payment is not received within 3 days, your application will not be accepted.',
            ko: 'BPAY 선택 시 → 3일 안에 안 내면 신청서 새로 작성',
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'BPAY payments will take up to 1 day to be matched to an application.',
            ko: '입금 연결 최대 1일',
          },
          {
            kind: 'check',
            label: 'I have read and understood all of the above.',
            required: true,
            checked: false,
            note: {
              ko: '위 내용을 읽고 이해했어요',
              how: '호주 은행 계좌가 없으면 BPAY는 고르지 마세요.',
            },
          },
        ],
      },
      {
        heading: 'Payment by debit/credit card · Cardholder Address',
        fields: [
          {
            kind: 'info',
            text: 'If you are paying with debit/credit card, you must enter the address of the cardholder. We use this information to confirm your payment details.',
            ko: '카드 주인 주소 필수 (틀리면 결제 거절 가능)',
          },
          {
            kind: 'text',
            label: 'Country',
            required: true,
            value: 'South Korea ▾',
            note: { ko: '나라', how: '카드 주인이 사는 나라예요. 목록에서 South Korea를 골라요.' },
          },
          {
            kind: 'text',
            label: 'Address 1',
            required: true,
            value: '123 SEJONG-DAERO',
            note: {
              ko: '주소',
              how: '카드 청구지 영문 주소 (6/13 주소가 미리 들어갈 수 있음)',
            },
          },
          {
            kind: 'text',
            label: 'City',
            required: true,
            value: 'SEOUL',
            note: { ko: '도시', how: '예) SEOUL' },
          },
          {
            kind: 'text',
            label: 'State/Province/Region',
            required: true,
            value: 'SEOUL',
            note: { ko: '시·도', how: '한국 주소면 시·도를 영어로 써요.' },
          },
          {
            kind: 'text',
            label: 'Postcode/ Zip Code',
            required: true,
            value: '03000',
            note: { ko: '우편번호', how: '5자리 우편번호를 써요.' },
          },
          {
            kind: 'info',
            tone: 'sub',
            text: 'Card payment surcharge: An additional fee may be applied to your transaction to cover merchant fees cost. What is the surcharge?',
            ko: "'What is the surcharge?' → 모든 수단 0.00% (2026-12-06 확인)",
          },
        ],
      },
    ],
    steps: [
      '수단·주소 입력 → Submit → 확인 창(환불 불가 동의, 창 닫기·새로고침 X) → Submit',
      'PayPal → 확인 창 Submit → PayPal 로그인·결제 → ImmiAccount 복귀',
      '은행 결제 화면 → 카드 정보 → 빨간 Pay $<금액> → 카드사 인증 → Payment Receipt (공식 안내 기준, 화면 미확인)',
    ],
    facts: [
      {
        text: '신청비 AUD 840 (신체검사·범죄경력·생체 정보 비용 별도 가능)',
        source: 'first417',
      },
      {
        text: '결제해야 신청 유효 · 호주 달러만 · 카드사·환전 수수료 가능',
        source: 'howToPay',
      },
      {
        text: '카드: 3D Secure 등록 필요 · 한 장으로 전액 · 해외 결제 미리 열어 두기',
        source: 'howToPay',
      },
      {
        text: 'BPAY: 호주 계좌 + 3일 안 → 한국에선 카드·PayPal',
        source: 'howToPay',
      },
      {
        text: '2026-10-01부터 카드·PayPal·UnionPay 수수료 폐지 → "PayPal이 더 싸다"는 옛날 얘기 · 지금 차이는 카드 해외 결제 수수료·환율뿐',
        source: 'surcharges',
      },
    ],
  },
  {
    id: 'c3',
    part: WALK_PARTS.pay,
    title: '제출 후',
    screenTitle: null,
    screenCheckedOn: null,
    button: null,
    sections: [],
    steps: [
      'My applications summary → 상태 확인 (제출 직후 Received)',
      'View details → 메시지·첨부 서류',
      '신체검사 요청 오면 → HAP ID·검사 목록 받음 → 지정 병원(panel physician) 예약',
      '빠뜨린 서류 → ImmiAccount에서 첨부',
    ],
    facts: [
      {
        text: '심사 평균 약 3개월 · 승인 전 항공권·일정 확정 X',
        source: 'first417',
      },
      {
        text: '신체검사 기한 = 요청 편지에 적힌 날짜 (정해진 28일 아님) · 못 맞추면 ImmiAccount에 사유 첨부',
        source: 'healthArrange',
      },
    ],
    next: {
      href: '/cases/new',
      label: '내 사례 등록하기',
      text: '승인되면 신청일·승인일을 남겨 주세요 → 다음 신청자에게 큰 도움',
    },
  },
];
