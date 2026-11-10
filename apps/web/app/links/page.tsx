import type { Metadata } from 'next';
import {
  checkLinks,
  LINK_GROUPS,
  type LinkGroup,
  USEFUL_LINKS,
  VISIBLE_LINK_GROUPS,
} from '../../lib/links';
import { formatDate } from '../../lib/guides';
import SiteShell from '../site-shell';
import '../form-page.css';
import '../guides/guides.css';
import './links.css';

export const metadata: Metadata = {
  title: '워홀 링크 모음 | 워홀닷컴',
  description:
    '호주 워홀러가 많이 쓰는 구인 사이트, 쉐어 매물 사이트, 지역별 한인 커뮤니티(호주나라, 호주바다, 썬브리즈번 등)를 한곳에 모았습니다.',
  alternates: { canonical: '/links' },
};

const GROUP_NOTES: Partial<Record<LinkGroup, string>> = {
  housing: '한인 쉐어는 아래 지역 한인 커뮤니티의 쉐어·렌트 게시판에서 많이 구해요.',
  chat: '거래방에서는 직접 만나 확인하기 전에 돈을 먼저 보내지 마세요.',
};

export default function LinksPage() {
  const errors = checkLinks();
  if (errors.length > 0) throw new Error(`링크 데이터 오류\n${errors.join('\n')}`);
  const lastChecked = USEFUL_LINKS.filter((link) => VISIBLE_LINK_GROUPS.includes(link.group))
    .map((link) => link.checkedOn)
    .sort()[0];

  return (
    <SiteShell>
      <header className="form-hero guide-hero">
        <span className="eyebrow">링크 모음</span>
        <h1>워홀할 때 자주 쓰는 사이트</h1>
        <p className="guide-hero-lead">
          일자리, 방, 지역 한인 커뮤니티까지 워홀러가 실제로 많이 쓰는 사이트만 모았어요. 링크 확인{' '}
          {formatDate(lastChecked)}
        </p>
      </header>
      <main className="guide-list-main">
        <nav className="links-jump" aria-label="주제로 이동">
          {VISIBLE_LINK_GROUPS.map((group) => (
            <a key={group} href={`#links-${group}`} className="guide-filter-chip">
              {LINK_GROUPS[group]}
            </a>
          ))}
        </nav>

        {VISIBLE_LINK_GROUPS.map((group) => {
          const links = USEFUL_LINKS.filter((link) => link.group === group);
          if (links.length === 0) return null;
          return (
            <section
              key={group}
              id={`links-${group}`}
              className="guide-group links-group"
              aria-labelledby={`links-${group}-title`}
            >
              <h2 id={`links-${group}-title`}>{LINK_GROUPS[group]}</h2>
              {GROUP_NOTES[group] ? <p className="links-group-note">{GROUP_NOTES[group]}</p> : null}
              <ul className="links-grid">
                {links.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      className="links-tile"
                      target="_blank"
                      rel="noopener noreferrer"
                      title={link.url}
                    >
                      <span className="links-tile-title">
                        {link.title}
                        <span className="links-tile-arrow" aria-hidden="true">
                          ↗
                        </span>
                      </span>
                      <span className="links-desc">{link.description}</span>
                      <span className="sr-only">(새 탭에서 열림)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <p className="links-note">
          여기 있는 사이트와 커뮤니티는 워홀닷컴이 운영하거나 보증하지 않아요. 주소와 운영 여부는
          바뀔 수 있으니 이용 전에 확인하세요. 비자·세금 같은 공식 안내 링크는 각 워홀 정보 글의
          &quot;이 글의 근거&quot;에 있어요.
        </p>
      </main>
    </SiteShell>
  );
}
