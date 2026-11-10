import type { Metadata } from 'next';
import {
  GUIDE_CATEGORIES,
  type GuideCategory,
  isStale,
  loadGuides,
  oldestCheckedOn,
  shortTitle,
} from '../../lib/guides';
import SiteShell from '../site-shell';
import GuideListView, { type GuideListGroup } from './guide-list-view';
import '../form-page.css';
import './guides.css';

export const metadata: Metadata = {
  title: '호주 워홀 가이드: 비자·일자리·세금·쉐어하우스 | 워홀닷컴',
  description:
    '호주 워킹홀리데이 비자, 일, 세금, 집, 출국 준비에 관한 정보를 공식 근거 링크와 확인일을 붙여 정리했습니다.',
};

export default function GuideList() {
  const guides = loadGuides();
  const groups: GuideListGroup[] = (Object.keys(GUIDE_CATEGORIES) as GuideCategory[])
    .map((category) => ({
      category,
      label: GUIDE_CATEGORIES[category],
      items: guides
        .filter((guide) => guide.category === category)
        .map((guide) => ({
          slug: guide.slug,
          title: shortTitle(guide.title),
          description: guide.description,
          notice: guide.notice,
          stale: isStale(oldestCheckedOn(guide)),
        })),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <SiteShell>
      <header className="form-hero guide-hero">
        <span className="eyebrow">궁금한 워홀 정보</span>
        <h1>많이 궁금해하는 워홀 정보</h1>
        <p className="guide-hero-lead">
          모든 글에 공식 출처 링크와 우리가 확인한 날짜를 적어 둡니다.
        </p>
      </header>
      <main className="guide-list-main">
        <GuideListView groups={groups} />
      </main>
    </SiteShell>
  );
}
