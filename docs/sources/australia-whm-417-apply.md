# 호주 Working Holiday (subclass 417) 첫 비자 신청 절차 출처

워홀 비자 신청 따라하기(`/guides/apply-417`, 시안)에 쓴 공식 안내와 실제 화면 확인 기록이다. 기획은 `docs/기획/proposals/PRD-visa-apply-walkthrough.md`.

## 공식 출처

| 출처 | 페이지 갱신일 | 확인일 | 반영한 내용 | 반영 위치 |
| --- | --- | --- | --- | --- |
| [Create your ImmiAccount](https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/create-your-immiaccount) | 2026-11-05 | 2026-12-06 | Individual(신청자 본인·대신하는 가족·돕는 지인)과 Organisation(기관·등록 이민 에이전트·스폰서 회사) 구분. 가입 순서 1 이메일 입력, 2 메일로 받은 인증 코드, 3 사용자 정보(Individual 선택, Continue), 4 계정 정보·약관 동의·"I am not a robot"·Submit, 5 MFA 설정("Login successful" 뒤 Continue), 설정 후 로그인마다 6자리 코드 | `apps/web/lib/walkthrough-417.ts`(`WALK_SOURCES.createAccount`, 단계 a1) |
| [Setting up Multi-factor Authentication (MFA) for ImmiAccount](https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/mfa-for-immiaccount) | 2026-10-07 | 2026-12-06 | 인증 앱(Google·Microsoft Authenticator, Duo Mobile 등, 이민성 전용 앱 없음), QR 코드 또는 shared secret key, 6자리 코드(30초마다 바뀜), 이메일 인증은 보안이 약해 꼭 필요할 때만, 이메일 코드 15분 유효 | 같은 파일(`mfa`, 단계 a3) |
| [Access your ImmiAccount](https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/access-your-immiaccount) | 2026-09-30 | 2026-12-06 | 인증 앱을 쓸 수 없으면 비밀번호와 보안 질문 답을 정확히 넣어 계정에 들어간 뒤 MFA를 다시 설정 | 같은 파일(`accessAccount`, 단계 a2·a3d) |
| [Attach documents to your application](https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/attach-documents-to-your-application) | 2026-10-12 | 2026-12-06 | 신청서가 붙일 서류와 시점(제출 전·후)을 알려줌, 이메일로 보내지 않음, 올린 서류는 다시 내려받을 수 없어 사본 보관 | 같은 파일(`attachDocuments`, 단계 c1) |
| [ImmiAccount: Password help](https://online.immi.gov.au/lusc/help?id=wcjojRM8Yi) | 표시 없음 | 2026-12-06 | 비밀번호 14~100자, 소문자·대문자·숫자·특수문자 중 3가지 이상, 최근 8번 쓴 비밀번호 재사용 불가 | 같은 파일(`passwordHelp`, 단계 a2) |
| [ImmiAccount: Username help](https://online.immi.gov.au/lusc/help?id=wGGB-Dmn9i) | 표시 없음 | 2026-12-06 | 가입 때 아이디를 따로 정하지 않으면 이메일 주소가 아이디 | 같은 파일(`usernameHelp`, 단계 a2·a4) |
| [ImmiAccount: Email address help](https://online.immi.gov.au/lusc/help?id=A_6bcThPpdxgwU7-am) | 표시 없음 | 2026-12-06 | 계속 쓸 수 있는 메일, 인증 필요, 계정 알림·계정 되찾기·비밀번호 재설정에 사용, 메일함 용량과 homeaffairs.gov.au 스팸 설정 확인 | 같은 파일(`emailHelp`, 단계 a0) |
| [First Working Holiday visa (subclass 417)](https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-417/first-working-holiday-417) | 2026-11-05 | 2026-12-06 | 신청비 AUD 840(신체검사·범죄경력 증명·생체 정보 비용 별도 가능), 체류 자금 보통 AUD 5,000과 출국 항공권 값, 신분 서류(여권 인적 사항 면, 부모 이름이 나온 출생 증명서), 호주 밖에서 신청·결정, 가족 동반 불가, 신체검사는 미리 또는 요청 시, 결제 전에는 심사하지 않음·거래 번호 기록, 평균 심사 약 3개월·승인 전 항공권 확정 금지 | 같은 파일(`first417`, 단계 b1·f03·f10·f12·c2·c3) |
| [How to pay for online applications](https://immi.homeaffairs.gov.au/help-support/applying-online-or-on-paper/online/how-to-pay) | 표시 없음 | 2026-12-06 | 결제해야 신청이 유효, 호주 달러만, 결제 수단(카드·PayPal·UnionPay·BPAY), 카드 3D Secure·한 장으로 전액, 카드 주인 주소 확인 → Submit → 확인 창 Submit → 은행 결제 화면 Pay $금액 → Payment Receipt, BPAY는 호주 계좌·3일 | 같은 파일(`howToPay`, 단계 c2) |
| [주한호주대사관: 비자와 시민권](https://southkorea.embassy.gov.au/seolkorean/visa_main.html) | 표시 없음 | 2026-12-06 | 2026년 6월 30일부로 호주 내무부가 주한호주대사관 비자 사무소 운영 종료, 진행 중인 신청 문의·추가 서류는 ImmiAccount로. 그래서 Department office 목록에 한국(서울)이 없음. 어느 사무소를 고르라는 공식 안내는 없어 화면 질문대로 "가장 가까운 곳"만 안내 | 같은 파일(`embassySeoul`, 단계 f06) |
| [Arrange your health examinations](https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/health/arrange-your-health-examinations) | 2026-11-04 | 2026-12-06 | 요청하면 검사 목록과 HAP ID를 줌, HAP ID로 예약, 요청 편지(Request for Health Examination)에 적힌 기한 안에 못 받으면 ImmiAccount로 알림, 호주 밖은 지정 panel physician. 2018년 블로그의 "28일 이내" 고정 기한은 이 페이지에 없음 | 같은 파일(`healthArrange`, 단계 c3) |
| [Surcharges for payments](https://immi.homeaffairs.gov.au/Visa-subsite/Pages/Fees-and-charges/surcharges-for-visa-payments.aspx) | 표시 없음 | 2026-12-06 | 2026년 10월 1일부터 카드·PayPal·UnionPay 결제 수수료(surcharge) 부과 중단 | 같은 파일(`surcharges`, 단계 c2) |

## 실제 화면 확인

ImmiAccount 화면은 읽기만 했다. 입력·제출·결제는 하지 않았고, 계정의 개인정보(이름·신청 번호·생년월일)는 기록하지 않는다. 화면 캡처는 저장소와 사이트에 올리지 않는다.

| 화면 | 확인일 | 확인 방식 | 반영 단계 |
| --- | --- | --- | --- |
| `Create an ImmiAccount`(이메일 입력, `Send verification code`) | 2026-12-06 | 로그인 없이 공개된 가입 첫 화면을 직접 열어 읽음 | a0 |
| 인증 메일(보낸 사람 noreply-lusc@homeaffairs.gov.au, 제목 `ImmiAccount email address verification`, 본문 "Please verify your email address by entering this code into ImmiAccount:" 뒤 6자리 숫자) | 2026-12-06 | 운영자가 받은 메일 본문을 대화에 붙여 줌. 실제 코드는 기록하지 않고 123456으로 바꿈. 코드 입력 화면은 아래 줄 | a0c |
| `Create an ImmiAccount` Email address verification(발송 안내 문구, Email verification code 필수 칸, `I have not received an email` 펼침 안내: 주소·메일함 용량·스팸함 확인 → Resend the verification code, 주소가 틀리면 Previous / Previous·Next) | 2026-12-06 | 운영자가 이메일을 넣고 코드를 보낸 화면을 Chrome에서 읽기만 함. 화면의 실제 이메일은 abc@gmail.com으로 바꿈 | a0c |
| `Login to ImmiAccount`(Username, Password, Login, MFA 분실 링크) | 2026-12-06 | 공개 로그인 화면을 직접 열어 읽음 | a4 |
| `Login successful`(이민성 공지, 마지막 로그인 시각, `Next`) | 2026-12-06 | 운영자 계정으로 로그인한 Chrome에서 읽기만 함 | a3·a4 |
| `My applications summary`(New application, Import application, Submit applications, 상태 Received, View details) | 2026-12-06 | 같은 방식. 기존 신청서는 열지 않음 | b1·c3 |
| `New application` 비자 묶음 목록, Working Holiday Maker 아래 `Work and Holiday Visa (462)`·`Working Holiday Visa (417)` | 2026-12-06 | 같은 방식. 비자 항목은 누르지 않고 Cancel로 나옴(새 신청서 만들지 않음) | b1 |
| `Create an ImmiAccount` 사용자 정보(Services Required: Individual/Organisation, LEGENDcom 체크박스 / New User Details: Family name 필수, Given names, Phone 필수, Mobile phone / Previous·Next). 이메일 칸 없음, Phone은 010… 형식도 통과 | 2026-12-06 | 운영자 테스트 계정 가입을 Chrome에서 따라가며 읽음. 입력은 운영자가 함 | a1 |
| `Create an ImmiAccount` Login details(Username에 이메일 미리 채움·변경 불가 안내, New password, Re-type new password, 보안 질문 **3개**(선택지 17개 + Write my own question), Declaration 약관 동의, Security check I am not a robot, Previous·Next) | 2026-12-06 | 같은 방식 | a2 |
| `Create an ImmiAccount` MFA 첫 화면(Setting up your multi-factor authentication, Do you have an authenticator app? 라디오 2개, Help - I need another option, Previous·Next) | 2026-12-06 | 운영자 테스트 계정 가입을 Chrome에서 따라가며 읽음 | a3 |
| `Connect ImmiAccount to your authenticator app` Step 2(인증 앱 열고 + 버튼 안내, 무료 앱 목록 Microsoft·Google·LastPass Authenticator·Duo Mobile, 입력 칸 없음, Previous·Next) | 2026-12-06 | 같은 방식 | a3a |
| `Scan or enter a code` Step 3(QR 코드, 휴대폰으로 찍는 그림, Shared secret code 32자, Previous·Next). 실제 코드는 기록하지 않고 가짜 값으로 재현 | 2026-12-06 | 같은 방식 | a3b |
| `Enter your 6 digit code` Step 4(Code 필수 칸, 휴대폰 그림, Having trouble? another method·restart 링크, Previous·Next) | 2026-12-06 | 같은 방식. 코드는 운영자가 넣음 | a3c |
| 가입 직후 `Login successful`(Information: Your ImmiAccount has been created, 아이디 안내, 앱 인증 켜짐 안내, 이민성 공지, Next). 실제 아이디는 기록하지 않음 | 2026-12-06 | 같은 방식 | a3d |
| 테스트 계정 `Application for a Working Holiday Visa` 1/13 Terms and Conditions(View Terms and Conditions, View Privacy statement, 동의 체크, Print·Go to my account·Next). 약관 동의는 운영자가 체크 | 2026-12-06 | 테스트 계정에서 New application → Working Holiday Visa (417)로 새 신청서를 열어 읽음 | f01 |
| 같은 신청서 2/13 Application context(Current location 목록, 나라를 고르면 Legal status 7개, First를 고르면 Proposed arrival date, 부양 자녀 동반·462 이력 Yes/No, Application Type First/Second/Third, 첫 417 이력 Yes/No, Previous·Save·Print·Go to my account·Next) | 2026-12-06 | 같은 방식. 운영자 요청으로 국적·Citizen·No·First·가짜 도착일만 넣음 | f02 |
| 같은 신청서 3/13 Applicant(이름 오기 경고, Passport details 10칸, 여권 6개월 권장, National identity card, Place of birth, Relationship status 7개, Other names, Citizenship 2문항, Other passports, Other identity documents, Health examination) | 2026-12-06 | 같은 방식. Yes를 골랐을 때 생기는 칸은 아직 확인 전 | f03 |
| 같은 신청서 5/13 Critical data confirmation(이름·성별·생년월일·출생국·여권 번호·여권 나라 요약, 맞는지 Yes/No). 이 신청자는 3/13 다음 4/13 없이 5/13 | 2026-12-06 | 같은 방식. 이후 페이지는 운영자 지시로 가짜 값을 넣어 넘김(여권 번호는 운영자가 입력) | f05 |
| 6/13 Contact details(TRN 표시, Usual country of residence, Department office 목록 34곳에 한국 없음, Residential address, 우편 주소 같음 여부, 전화 3칸, Email 미리 채움) | 2026-12-06 | 같은 방식 | f06 |
| 7/13 Authorised recipient(No·등록 이민 대행사·변호사·다른 사람), No를 고르면 Electronic communication 이메일과 인증 메일 안내 | 2026-12-06 | 같은 방식 | f07 |
| 8/13 Occupation and education(직업 직접 입력, 일할 계획 Yes면 Industry type 19개, Qualification 19개) | 2026-12-06 | 같은 방식 | f08 |
| 10/13 Health declarations 9문항(해외 3개월 체류 Yes면 나라·기간 표). 8/13 다음 9/13 없이 10/13 | 2026-12-06 | 같은 방식 | f10 |
| 11/13 Character declarations 18문항(군·경찰 복무 Yes면 Name·Country of service·Date from·Date to 표) | 2026-12-06 | 같은 방식 | f11 |
| 12/13 Working holiday declarations 5문항, 13/13 Declarations 14문항 | 2026-12-06 | 같은 방식 | f12·f13 |
| Review Page(묶음별 요약과 Click here to edit 버튼) | 2026-12-06 | 같은 방식 | f14 |
| Attach documents(최대 60개, Required: Travel Document = Passport, Evidence of funds = Bank Statement - Personal / Other (specify)). 여권 미첨부 시 Next에서 오류로 막힘 | 2026-12-06 | 같은 방식. 파일은 올리지 않아 제출·결제 화면은 보지 않음 | c1 |
| Submit Application(제출 준비 완료 안내, 제출해야 심사 시작, Submit Now·Print·Go to my account). 여권 첨부는 운영자가 함 | 2026-12-06 | 같은 방식. Submit Now는 누르지 않음 | c1b |
| `Make a payment`(Application charges 표·총 AUD 840.00, 결제 확정·이의 제기 불가 경고, 결제 수단 Debit/credit card·PayPal (including Pay in 4)·UnionPay·BPAY (Australian bank accounts only), Cardholder Address 칸, Cancel·Submit). 결제 수단별 칸: PayPal은 surcharge $0.00·총 $840.00·Pay in 4(4회 $210.00), UnionPay는 surcharge $0.00·총 $840.00(주소 칸 없음), BPAY는 3일 안 전액 납부·매칭 최대 1일 안내와 'I have read and understood all of the above.' 체크, 카드는 Cardholder Address와 'Card payment surcharge' 문구. 'What is the surcharge?' 표는 American Express·JCB·Mastercard·PayPal·UnionPay·Visa Card 모두 0.00%. 숨은 확인 창 문구(카드: 환불 불가 동의·은행 결제 화면 이동·닫거나 새로고침 금지, PayPal: PayPal 로그인 화면 이동 후 복귀, UnionPay: 은행 결제 화면 이동)는 DOM에서 읽음. Submit Now는 운영자가 누름 | 2026-12-06 | 결제 수단 라디오만 눌러 칸을 확인. 주소 입력·Submit·결제는 하지 않음 | c2 |
| [ImmiAccount: Secret Questions and Answers Help](https://online.immi.gov.au/lusc/help?id=cn8g), [Family name help](https://online.immi.gov.au/lusc/help?id=Aq33SuGOdG5i), Username help(가입 화면용) | 2026-12-06 | 공개 도움말을 읽음. 답 3~100자·허용 문자·중복 금지·대소문자까지 일치, 직접 쓰는 질문 규칙, 이름 허용 문자, 아이디 5~100자 | a1·a2 |

## 다시 확인할 것

- 인증 코드 입력 화면(a0c)은 2026-12-06 확인했다. 보안 질문은 처음 전해 들은 5개가 아니라 실제 화면에서 3개로 확인했다(2026-12-06).
- 결제 수단 화면 뒤 확인 창, 은행 카드 입력 화면, Payment Receipt는 결제하지 않아 보지 않았다(공식 안내로 채움).
- 테스트 신청서는 Submit Now 후 결제 대기 상태다. 결제하지 않고 Cancel로 둔다.
- 4/13, 9/13이 어떤 경우에 나오는지 확인한다.
- 테스트 계정의 417 신청서(제출 안 함)는 확인이 끝나면 지운다.
- 신청비(AUD 840)와 체류 자금 기준이 바뀌는지 확인한다.
