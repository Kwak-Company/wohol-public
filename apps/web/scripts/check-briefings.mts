// 모든 주간 브리핑 파일의 필수 값, 등급, 원문 링크, 내부 경로를 검사한다(ADR-017).
// 실행: pnpm --filter web check:briefings [폴더]
import { briefingsDir, checkBriefings } from '../lib/briefings.ts';

const dir = process.argv[2] ?? briefingsDir();
const { briefings, problems } = checkBriefings(dir);

for (const problem of problems) {
  console.error(`✗ ${problem.file}`);
  for (const error of problem.errors) console.error(`  - ${error}`);
}

if (problems.length > 0) {
  console.error(`\n브리핑 ${problems.length}개에 문제가 있다.`);
  process.exit(1);
}
// 브리핑이 하나도 없어도 된다. 화면은 빈 상태를 보여주고 홈 카드는 숨긴다.
console.log(`브리핑 ${briefings.length}개 검사 통과`);
