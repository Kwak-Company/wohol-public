// 모든 가이드 파일의 필수 값과 근거 목록을 검사한다(ADR-013).
// 실행: pnpm --filter web check:guides [폴더]
import { checkGuides, guidesDir } from '../lib/guides.ts';
import { checkLinks, USEFUL_LINKS } from '../lib/links.ts';

const dir = process.argv[2] ?? guidesDir();
const { guides, problems } = checkGuides(dir);

for (const problem of problems) {
  console.error(`✗ ${problem.file}`);
  for (const error of problem.errors) console.error(`  - ${error}`);
}

if (guides.length === 0 && problems.length === 0) {
  console.error(`가이드 파일이 없다: ${dir}`);
  process.exit(1);
}
if (problems.length > 0) {
  console.error(`\n가이드 ${problems.length}개에 문제가 있다.`);
  process.exit(1);
}
console.log(`가이드 ${guides.length}개 검사 통과`);

// 링크 모음(/links) 데이터도 함께 검사한다.
const linkErrors = checkLinks();
for (const error of linkErrors) console.error(`✗ ${error}`);
if (linkErrors.length > 0) process.exit(1);
console.log(`링크 ${USEFUL_LINKS.length}개 검사 통과`);
