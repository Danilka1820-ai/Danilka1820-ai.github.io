import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const POSTS_PATH = path.join(ROOT, 'data', 'posts.json');
const OUT_ROOT = path.join(ROOT, 'dnevnik');
const SITE = 'https://www.sarykov.ru';

function esc(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function slugOf(post) {
  const raw = String(post?.id ?? '').split('/').pop() ?? '';
  const safe = raw.trim().replace(/[^0-9A-Za-z_-]/g, '');
  return safe || null;
}

function titleOf(post) {
  const first = String(post?.text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  return (first || `Запись ${post?.date || ''}` || 'Запись из дневника').slice(0, 90);
}

function descriptionOf(post) {
  return String(post?.text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180) || 'Запись из личного дневника Данила Сарыкова.';
}

function localUrl(value) {
  if (!value) return '';
  return `/${String(value).replace(/^\/+/, '')}`;
}

function previewOf(post) {
  const media = Array.isArray(post?.media) ? post.media : [];
  const photo = media.find((item) => item?.type === 'photo' && item?.src);
  const poster = media.find((item) => item?.poster);
  const src = photo?.src || poster?.poster;
  return src ? `${SITE}${localUrl(src)}` : `${SITE}/og-image.png`;
}

function mediaHtml(post) {
  const media = Array.isArray(post?.media) ? post.media : [];
  return media.slice(0, 8).map((item) => {
    const src = localUrl(item?.src);
    if (!src) return '';
    if (item.type === 'photo') {
      return `<img loading="lazy" decoding="async" src="${esc(src)}" alt="">`;
    }
    if (item.type === 'audio') {
      return `<audio controls preload="none" src="${esc(src)}" aria-label="Голосовое сообщение"></audio>`;
    }
    const poster = localUrl(item?.poster);
    const round = item.type === 'round' ? ' class="media__round"' : '';
    return `<video controls preload="none"${round}${poster ? ` poster="${esc(poster)}"` : ''} src="${esc(src)}"></video>`;
  }).filter(Boolean).join('\n');
}

function render(post, slug) {
  const title = titleOf(post);
  const description = descriptionOf(post);
  const canonical = `${SITE}/dnevnik/${encodeURIComponent(slug)}/`;
  const preview = previewOf(post);
  const telegram = /^https:\/\/t\.me\/danilka2028k\/\d+$/.test(String(post?.link ?? ''))
    ? String(post.link)
    : '';
  const paragraphs = String(post?.text ?? '')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => `<p>${esc(line)}</p>`)
    .join('\n');
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    datePublished: post?.datetime || undefined,
    author: { '@type': 'Person', name: 'Данил Сарыков', url: `${SITE}/` },
    mainEntityOfPage: canonical,
    image: preview,
  }).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="robots" content="noimageindex">
<title>${esc(title)} — Данил Сарыков</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article">
<meta property="og:locale" content="ru_RU">
<meta property="og:site_name" content="Вокруг меня">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(preview)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B1017">
<script type="application/ld+json">${jsonLd}</script>
<style>
:root{
  color-scheme:dark;
  --paper:#0B1017; --ink:#F1F5F8; --muted:#C4CFD9; --lamp:#E5A76B;
  --stroke:rgba(196,213,229,.24);
  --glass:linear-gradient(160deg,rgba(30,42,55,.92),rgba(15,23,32,.86));
  font-family:Georgia,"Times New Roman",serif;
  background:var(--paper); color:var(--ink);
}
*{box-sizing:border-box}
html{min-height:100%;scroll-behavior:smooth}
body{
  min-height:100vh; margin:0; display:flex; flex-direction:column;
  background:
    radial-gradient(58rem 40rem at 8% -10%,rgba(198,140,42,.22),transparent 60%),
    radial-gradient(52rem 38rem at 96% 2%,rgba(86,124,186,.25),transparent 62%),
    radial-gradient(46rem 42rem at 80% 78%,rgba(158,132,208,.19),transparent 64%),
    var(--paper);
  color:var(--ink); line-height:1.72;
}
main{width:min(760px,calc(100% - 32px));margin:0 auto;padding:48px 0 72px;flex:1}
nav,footer,time{font:14px/1.5 ui-monospace,monospace}
nav{margin-bottom:24px}
a{color:inherit;text-underline-offset:3px}
nav a,footer a{
  display:inline-flex;align-items:center;padding:10px 16px;border:1px solid var(--stroke);
  border-radius:999px;background:var(--glass);-webkit-backdrop-filter:blur(20px) saturate(2);
  backdrop-filter:blur(20px) saturate(2);box-shadow:0 10px 30px -14px rgba(0,0,0,.75);
}
.post-page__head,.post-page__body{
  border:1px solid var(--stroke);border-radius:20px;
  background:linear-gradient(160deg,rgba(27,38,50,.96),rgba(17,26,36,.94));
  box-shadow:0 26px 54px -30px rgba(0,0,0,.72),inset 0 1px 0 rgba(255,255,255,.1);
}
.post-page__head{padding:clamp(24px,6vw,48px);margin-bottom:20px}
.label{margin:0 0 12px;color:var(--lamp);font:12px/1.5 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase}
h1{font-size:clamp(32px,7vw,64px);line-height:1.02;margin:0 0 16px;font-weight:400}
time{color:var(--muted)}
.post-page__body{padding:clamp(20px,5vw,40px);font-size:clamp(18px,2.5vw,22px);line-height:1.6}
p{margin:1em 0}
.media{display:grid;gap:12px;margin:0 0 28px}
.media img,.media video,.media audio{display:block;width:100%;height:auto;border-radius:14px;background:#11151b}
.media .media__round{width:min(100%,360px);aspect-ratio:1;object-fit:cover;border-radius:50%}
.media audio{height:44px;background:transparent}
footer{display:flex;justify-content:space-between;gap:12px;margin-top:24px}
:focus-visible{outline:3px solid var(--lamp);outline-offset:4px}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
  nav a,footer a{background:linear-gradient(160deg,#1e2a37,#0f1720)}
}
@media(prefers-reduced-transparency:reduce){
  nav a,footer a{-webkit-backdrop-filter:none;backdrop-filter:none;background:#17212c}
}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
@media(max-width:520px){main{padding-top:28px}footer{flex-wrap:wrap}}
</style>
</head>
<body><main>
<nav class="post-page__nav"><a href="/#/dnevnik/${encodeURIComponent(slug)}">← Открыть запись в дневнике</a></nav>
<header class="post-page__head">
<p class="label">Дневник · ${esc(post?.date || 'Запись')}</p>
<h1>${esc(title)}</h1>
${post?.datetime ? `<time datetime="${esc(post.datetime)}">${esc(post.date || post.datetime)}</time>` : ''}
 </header>
<article class="post-page__body entry__body">
<div class="media">${mediaHtml(post)}</div>
${paragraphs}
</article>
<footer>${telegram ? `<a href="${esc(telegram)}" rel="noopener noreferrer">Оригинал в Telegram</a> · ` : ''}<a href="/">www.sarykov.ru</a></footer>
</main></body></html>
`;
}

const posts = JSON.parse(fs.readFileSync(POSTS_PATH, 'utf8'));
if (!Array.isArray(posts)) throw new Error('data/posts.json должен содержать массив');

fs.rmSync(OUT_ROOT, { recursive: true, force: true });
fs.mkdirSync(OUT_ROOT, { recursive: true });

const urls = [{ loc: `${SITE}/`, lastmod: null }];
let count = 0;

for (const post of posts) {
  const slug = slugOf(post);
  if (!slug) continue;
  const dir = path.join(OUT_ROOT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), render(post, slug), 'utf8');
  urls.push({
    loc: `${SITE}/dnevnik/${encodeURIComponent(slug)}/`,
    lastmod: String(post?.datetime ?? '').slice(0, 10) || null,
  });
  count += 1;
}

const xmlBody = urls.map(({ loc, lastmod }) => {
  const mod = lastmod ? `\n    <lastmod>${esc(lastmod)}</lastmod>` : '';
  return `  <url>\n    <loc>${esc(loc)}</loc>${mod}\n  </url>`;
}).join('\n');

fs.writeFileSync(
  path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlBody}\n</urlset>\n`,
  'utf8',
);

console.log(`SEO-страницы записей: ${count}`);
