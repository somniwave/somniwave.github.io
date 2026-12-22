import fs from 'node:fs';
import path from 'node:path';

const escapeHtml = (str = '') =>
  String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const formatInlineText = (text = '') => {
  const escaped = escapeHtml(text);
  const withLinks = escaped.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  return withLinks.replaceAll('\n', '<br>');
};

const TITLES = {
  privacy: '개인정보처리방침',
  terms: '서비스 이용약관',
};

const renderTable = (rows = []) => {
  if (!rows.length) return '';
  const hasNote = rows.some((r) => Boolean(r.note));
  const bodyHtml = rows
    .map(
      (r) => `
      <tr>
        <th>${formatInlineText(r.label ?? '')}</th>
        <td>${formatInlineText(r.value ?? '')}</td>
        ${hasNote ? `<td>${formatInlineText(r.note ?? '')}</td>` : ''}
      </tr>`
    )
    .join('\n');

  return `
  <div class="table-wrap">
    <table>
      <tbody>
        ${bodyHtml}
      </tbody>
    </table>
  </div>`;
};

const renderBlock = (block) => {
  const parts = [];

  if (block.paragraph) {
    parts.push(`<p>${formatInlineText(block.paragraph)}</p>`);
  }

  if (Array.isArray(block.bullets) && block.bullets.length > 0) {
    const items = block.bullets
      .filter((item) => item.trim().length > 0)
      .map((item) => `<li>${formatInlineText(item)}</li>`)
      .join('\n');
    if (items) {
      parts.push(`<ul>\n${items}\n</ul>`);
    }
  }

  if (Array.isArray(block.tableRows) && block.tableRows.length > 0) {
    parts.push(renderTable(block.tableRows));
  }

  return parts.join('\n');
};

const renderSection = (section) => {
  const hasBlocks = Array.isArray(section.blocks) && section.blocks.length > 0;
  const content = hasBlocks
    ? section.blocks.map(renderBlock).join('\n')
    : [
        ...(section.paragraphs ?? []).map((p) => `<p>${formatInlineText(p)}</p>`),
        section.bullets?.length
          ? `<ul>${section.bullets
              .filter((b) => b.trim().length > 0)
              .map((b) => `<li>${formatInlineText(b)}</li>`)
              .join('\n')}</ul>`
          : '',
        section.tableRows?.length ? renderTable(section.tableRows) : '',
      ].join('\n');

  return `
  <section id="article-${escapeHtml(section.number)}">
    <h2>제${escapeHtml(section.number)}조 (${escapeHtml(section.heading)})</h2>
    ${content}
  </section>`;
};

const targets = [
  { json: 'data/privacy.json', html: 'privacy.html' },
  { json: 'data/terms.json', html: 'terms.html' },
];

for (const { json, html } of targets) {
  const doc = JSON.parse(fs.readFileSync(json, 'utf8'));
  const title = TITLES[doc.type] ?? doc.type;
  const introHtml = (doc.intro ?? [])
    .map((line) => `<p class="intro">${formatInlineText(line)}</p>`)
    .join('\n');
  const sectionsHtml = (doc.sections ?? []).map(renderSection).join('\n');

  const output = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} - 솜니웨이브</title>
  <style>
    :root {
      color-scheme: dark;
      /* Exact SomniWave SleepDarkColors palette (shared with Android SleepAppTheme). */
      --bg: #030522;
      --fg: #FFF8F0;
      --muted: #E7DFF8;
      --tertiary: #C9BFE0;
      --disabled: #C1B7D8;
      --border: rgba(200, 174, 255, 0.18);
      --surface: #17152B;
      --surface-dim: #070613;
      --scrim: rgba(0, 0, 0, 0.75);
      --accent: #C8AEFF;
      --on-accent: #1A1230;
      --primary-container: #33234F;
      --on-primary-container: #F0E8FF;
      --secondary: #FFE08A;
      --on-secondary: #241B32;
      --error: #FF9C9C;
      --stage-awake: #FFC46B;
      --stage-light: #56D6C7;
      --stage-rem: #FF82B6;
      --stage-deep: #7C99FF;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 20px 64px;
      background: var(--bg);
      color: var(--fg);
      font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard", sans-serif;
      line-height: 1.7;
      font-size: 15px;
    }
    main { max-width: 820px; margin: 0 auto; }
    .site-brand { display:flex; align-items:center; gap:14px; margin:0 0 28px; padding:0; border:0; color:var(--fg); text-decoration:none; font-weight:700; transition:none; }
    .site-brand img { display:block; width:80px; height:80px; flex:0 0 80px; border:0; outline:0; border-radius:0; box-shadow:none; object-fit:contain; }
    .site-brand span { font-size:20px; color:var(--fg); transition:none; }
    .site-brand:link, .site-brand:visited, .site-brand:hover, .site-brand:active { color:var(--fg); text-decoration:none; }
    .site-brand:hover span { color:var(--fg); }
    .site-brand:focus-visible { outline:2px solid var(--secondary); outline-offset:4px; border-radius:6px; }
    @media (max-width: 600px) {
      .site-brand { gap:14px; margin-bottom:24px; }
      .site-brand img { width:80px; height:80px; flex-basis:80px; }
      .site-brand span { font-size:20px; }
    }
    h1 { font-size: 26px; margin: 0 0 8px; }
    .meta { color: var(--muted); font-size: 13px; margin: 0 0 24px; }
    .intro {
      padding: 16px;
      background: var(--surface);
      border-radius: 10px;
      margin: 0 0 28px;
    }
    section {
      padding: 20px 0;
      border-top: 1px solid var(--border);
    }
    h2 { font-size: 18px; margin: 0 0 12px; }
    p { margin: 0 0 12px; }
    ul { margin: 0 0 12px; padding-left: 20px; }
    li { margin-bottom: 6px; }
    a { color: var(--accent); text-decoration: underline; }
    a:hover { color: var(--secondary); }
    a:focus-visible { outline: 2px solid var(--secondary); outline-offset: 3px; border-radius: 4px; }
    .meta { color: var(--tertiary); }
    th { color: var(--fg); }
    td { color: var(--muted); }
    .table-wrap { overflow-x: auto; margin: 12px 0 16px; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
    }
    th, td {
      border: 1px solid var(--border);
      padding: 10px 12px;
      text-align: left;
      vertical-align: top;
    }
    th {
      width: 24%;
      min-width: 120px;
      background: var(--surface);
      font-weight: 600;
    }
    footer {
      margin-top: 32px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      color: var(--muted);
      font-size: 13px;
    }
  </style>
</head>
<body>
  <main>
    <a class="site-brand" href="index.html"><img src="asset/icon/app_logo.png" alt="" width="80" height="80"><span>솜니웨이브</span></a>
    <h1>${escapeHtml(title)}</h1>
    <p class="meta">버전: ${escapeHtml(doc.version)} | 시행일: ${escapeHtml(doc.effectiveDate)} | 최종 수정일: ${escapeHtml(doc.updatedDate)}</p>
    ${introHtml}
    ${sectionsHtml}
    <footer>${formatInlineText(doc.footerNote ?? '')}</footer>
  </main>
</body>
</html>
`;

  fs.mkdirSync(path.dirname(html), { recursive: true });
  fs.writeFileSync(html, output, 'utf8');
}
