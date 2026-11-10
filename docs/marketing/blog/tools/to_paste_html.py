"""블로그 초안(md)을 네이버 편집기에 붙여 넣기 좋은 HTML로 바꾼다.

사용: python docs/marketing/blog/tools/to_paste_html.py docs/marketing/blog/00-approval-wait-and-delay.md
결과: docs/marketing/blog/paste/<같은 이름>.html

지원하는 문법: # 제목, ## 소제목, 문단, - 목록, 1. 목록, > 인용, **굵게**, URL, ---, [이미지: assets/파일.png]
"""
import html
import re
import sys
from pathlib import Path

URL = re.compile(r'(https?://[^\s<]+)')


def inline(text: str) -> str:
    text = html.escape(text, quote=False)
    text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text)
    return URL.sub(r'<a href="\1">\1</a>', text)


def convert(md: str, base: Path) -> tuple[str, str]:
    md = re.sub(r'<!--.*?-->', '', md, flags=re.S)
    title, out, para, lst = '', [], [], None

    def flush():
        nonlocal para, lst
        if para:
            out.append('<p>' + '<br>'.join(inline(l) for l in para) + '</p>')
            para = []
        if lst:
            tag, items = lst
            out.append(f'<{tag}>' + ''.join(f'<li>{inline(i)}</li>' for i in items) + f'</{tag}>')
            lst = None

    for line in md.splitlines():
        s = line.strip()
        if not s:
            flush()
            continue
        if s.startswith('# '):
            flush(); title = s[2:]
        elif s.startswith('## '):
            flush(); out.append(f'<h2 style="font-size:24px;font-weight:bold">{inline(s[3:])}</h2>')
        elif s.startswith('> '):
            flush(); out.append(f'<blockquote><p>{inline(s[2:])}</p></blockquote>')
        elif s == '---':
            flush(); out.append('<hr>')
        elif m := re.fullmatch(r'\[이미지: (.+?)\]', s):
            flush()
            src = (base / m.group(1)).resolve().as_uri()
            out.append(f'<p><img src="{src}" alt="" style="max-width:100%"></p>')
        elif m := re.fullmatch(r'- (.+)', s):
            if para: flush()
            if not lst or lst[0] != 'ul': flush(); lst = ('ul', [])
            lst[1].append(m.group(1))
        elif m := re.fullmatch(r'\d+\. (.+)', s):
            if para: flush()
            if not lst or lst[0] != 'ol': flush(); lst = ('ol', [])
            lst[1].append(m.group(1))
        else:
            if lst: flush()
            para.append(s)
    flush()
    return title, '\n'.join(out)


def main(path: str) -> None:
    src = Path(path)
    title, body = convert(src.read_text(encoding='utf-8'), src.parent)
    page = f'''<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><title>{html.escape(title)}</title>
<style>
body{{max-width:760px;margin:40px auto;padding:0 20px;font-size:15px;line-height:1.8;color:#191f28}}
.guide{{background:#f2f4f6;border-radius:12px;padding:14px 18px;font-size:14px;color:#4e5968;margin-bottom:28px}}
.guide b{{color:#191f28}}
h2{{font-size:24px;font-weight:bold;margin:36px 0 12px}}
strong{{font-weight:bold}}
blockquote{{margin:16px 0;padding:4px 18px;border-left:4px solid #2d78ed;color:#4e5968;font-size:15px}}
a{{color:#2368df}}
</style></head><body>
<div class="guide"><b>붙여 넣는 법</b><br>
1. 아래 제목을 네이버 글쓰기 제목 칸에 따로 넣습니다.<br>
2. 이 회색 상자 아래 "본문 시작"부터 끝까지 드래그로 선택해 복사(Ctrl+C)하고, 네이버 본문에 붙여 넣습니다(Ctrl+V).<br>
3. 이미지가 빠지면 assets 폴더의 그림을 그 자리에 다시 올립니다.<br>
<b>제목:</b> {html.escape(title)}</div>
<p style="color:#8b95a1;font-size:13px">▼ 본문 시작</p>
{body}
</body></html>
'''
    out = src.parent / 'paste' / (src.stem + '.html')
    out.parent.mkdir(exist_ok=True)
    out.write_text(page, encoding='utf-8')
    print(out)


if __name__ == '__main__':
    main(sys.argv[1])
