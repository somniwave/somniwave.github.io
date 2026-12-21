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
      color-scheme: light dark;
      --bg: #ffffff;
      --fg: #18181b;
      --muted: #52525b;
      --border: #e4e4e7;
      --surface: #f4f4f5;
      --accent: #4f46e5;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0f1115;
        --fg: #f4f4f5;
        --muted: #a1a1aa;
        --border: #27272a;
        --surface: #18181b;
        --accent: #818cf8;
      }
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
