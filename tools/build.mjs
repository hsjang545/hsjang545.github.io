// data/*.yaml로 _site/ 아래에 국문·영문 정적 페이지를 생성한다.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';

const root = new URL('../', import.meta.url);
const read = (p) => parse(readFileSync(new URL(p, root), 'utf8'));
const cv = read('data/cv.yaml');
const site = read('data/site.yaml');
const OUT = new URL('_site/', root);
// 스타일이나 슬라이드를 고치면 주소가 바뀌어 브라우저가 이전 파일을 캐시에서 쓰지 않는다.
const ver = (path) => createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex').slice(0, 8);
const CSS_VER = ver('assets/style.css');
const JS_VER = ver('assets/site.js');

const T = {
  ko: {
    home: '소개', research: '연구 및 개발', projectsTab: '프로젝트', pubs: '논문·특허', cv: 'CV', etc: '기타',
    other: 'English', otherLang: 'en', email: '이메일', expertise: '전문분야', career: '경력', edu: '학력',
    now: '현재', upcoming: '입학 예정',
    deck: '소개 자료', deckNote: '', deckSoon: '업로드 예정', prev: '이전', next: '다음', full: '전체 화면',
    projects: '연구과제', pubOut: '관련 논문', patOut: '관련 특허', relatedProject: '관련 과제', areas: '연구분야', wip: '작업 중', wipNote: '일부 사진, 그림, 문구 준비 중',
    structure: '시스템 구성', others: '그 밖의 연구', outputs: '논문·특허', allOutputs: '논문·특허 전체 보기', allResearch: '연구 및 개발 전체 보기', onPage: '이 페이지의 내용',
    kindProject: '과제', all: '전체', filter: '연구분야로 거르기', legend: '노란색: 진행 중, 회색: 종료, 세로선: 현재',
    noteLink: '기술노트', thesisMs: '학위논문', thesisBs: '졸업논문',
    role: '역할', sponsor: '지원', pubTitle: '논문', patTitle: '특허', advisor: '지도교수', thesis: '학위논문', gpa: '학점',
    national: '국가과제', contract: '기업과제', misc: '기타', otherAct: '그 외 활동', consult: '기술 자문', award: '기타 수상', scholar: '장학', train: '교육', review: '리뷰어 활동', seminar: '세미나·학회 참석', expo: '전시회 참석', service: '봉사',
    print: '인쇄 또는 PDF 저장', skills: '기술', lang: '어학', pubAward: '논문 수상', registered: '등록', applied: '출원', published: '공개', pending: '공개 전',
    cats: { intl_journal: 'SCIE', intl_conf: 'International conference', dom_journal: '국내 학술지', dom_conf: '국내 학술대회' },
    patGroups: { intl_reg: '해외등록', kr_reg: '국내등록', intl_app: '해외출원', kr_app: '국내출원' },
    updated: '최종 수정', titleSuffix: '장현수', notes: '기술노트', planned: '작성 예정', allNotes: '기술노트 전체 보기', more: '더 보기',
  },
  en: {
    home: 'About', research: 'Research & Development', projectsTab: 'Projects', pubs: 'Publications & Patents', cv: 'CV', etc: 'Other',
    other: '한국어', otherLang: 'ko', email: 'Email', expertise: 'Expertise', career: 'Experience', edu: 'Education',
    now: 'Present', starting: 'Starting',
    deck: 'Introduction slides', deckNote: '', deckSoon: 'Coming soon', prev: 'Previous', next: 'Next', full: 'Full screen',
    projects: 'Projects', pubOut: 'Publications', patOut: 'Patents', relatedProject: 'Related projects', areas: 'Research areas', wip: 'Work in progress', wipNote: 'some photos, figures and text are still being prepared',
    structure: 'System configuration', others: 'Other research', outputs: 'Publications and patents', allOutputs: 'View all publications and patents', allResearch: 'View all research', onPage: 'On this page',
    kindProject: 'Project', all: 'All', filter: 'Filter by research area', legend: 'Yellow: ongoing, gray: completed, vertical line: today',
    noteLink: 'tech notes (Korean)', thesisMs: 'Thesis', thesisBs: 'Graduation thesis',
    role: 'Role', sponsor: 'Sponsor', pubTitle: 'Publications', patTitle: 'Patents', advisor: 'Advisor', thesis: 'Thesis', gpa: 'GPA',
    national: 'Government-funded', contract: 'Industry-funded', misc: 'Misc.', otherAct: 'Other activities', consult: 'Technical consulting', award: 'Other awards', scholar: 'Scholarships', train: 'Training', review: 'Peer review', seminar: 'Seminars and conferences attended', expo: 'Exhibitions attended', service: 'Volunteering',
    print: 'Print or save as PDF', skills: 'Skills', lang: 'Languages', pubAward: 'Paper awards', registered: 'Registered', applied: 'Filed', published: 'Published', pending: 'Unpublished',
    cats: { intl_journal: 'SCIE', intl_conf: 'International conferences', dom_journal: 'Domestic journals', dom_conf: 'Domestic conferences' },
    patGroups: { intl_reg: 'International registrations', kr_reg: 'Domestic registrations', intl_app: 'International applications', kr_app: 'Domestic applications' },
    updated: 'Last updated', titleSuffix: 'Hyeonsoo Jang', notes: 'Tech notes (Korean)', planned: 'In preparation', allNotes: 'View all tech notes', more: 'Show more',
  },
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dot = (d) => String(d).replace(/-/g, '.');
// 아직 시작 전인 진행 예정 항목(예: 입학 예정)은 "2027.03 입학 예정" / "Starting 2027.03"으로 쓴다.
const thisMonth = new Date().toISOString().slice(0, 7);
const range = (a, b, t) => (b === 'present' && String(a).slice(0, 7) > thisMonth
  ? (t.upcoming ? `${dot(a)} ${t.upcoming}` : `${t.starting} ${dot(a)}`)
  : `${dot(a)} – ${b === 'present' ? t.now : dot(b)}`);
const byDateDesc = (a, b) => String(b.date).localeCompare(String(a.date));

function byKey(list, key, kind) {
  const item = list.find((x) => x.key === key);
  if (!item) throw new Error(`site.yaml의 ${kind} 키를 찾을 수 없음: ${key}`);
  return item;
}

const CAT_ORDER = ['intl_journal', 'intl_conf', 'dom_journal', 'dom_conf'];
const pubs = [...cv.publications].sort(byDateDesc);
const patents = [...cv.patents].sort((a, b) => b.application.date.localeCompare(a.application.date));
const projects = cv.projects.filter((p) => !site.hidden_projects?.includes(p.key)).sort((a, b) => String(b.start).localeCompare(String(a.start)));
const awards = [...cv.awards, ...site.extra_awards].sort(byDateDesc);
const training = [...cv.training, ...site.extra_training].sort(byDateDesc);
const pubAwards = pubs.filter((p) => p.award);
const scholarships = [...cv.scholarships].sort(byDateDesc);
// 그 외 기타사항(멘토링 등)은 별도 섹션 없이 '그 외 활동 > 기타'에 사이트 전용 항목과 함께 싣는다.
const miscItems = [...(cv.misc ?? []), ...(site.other_activities ?? [])].sort(byDateDesc);
const kindOf = (key, t) => {
  if (site.project_kinds.national.includes(key)) return t.national;
  if (site.project_kinds.contract.includes(key)) return t.contract;
  throw new Error(`site.yaml의 project_kinds에 없는 과제: ${key}`);
};

// 과제, 논문, 특허가 속한 연구분야. 거르기 단추와 항목을 잇는 데 쓴다.
const MAIN = site.research.filter((r) => r.on_intro !== false);
const OTHERS = site.research.filter((r) => r.on_intro === false);
const fieldsOf = (key) => site.research.filter((r) => [...r.projects, ...r.publications, ...r.patents].includes(key));
const fieldIds = (key) => fieldsOf(key).map((r) => r.id).join(' ');
// 거르기 단추. 스크립트가 있을 때만 보인다.
const filterBar = (keys, l, kinds = []) => `<div class="filter no-print" role="group" aria-label="${T[l].filter}" hidden>${[['all', T[l].all], ...kinds, ...site.research.filter((r) => keys.some((k) => fieldsOf(k).includes(r))).map((r) => [r.id, esc(r.short[l])])]
  .map(([k, n], i) => `<button type="button" data-filter="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div><p class="filter-count no-print" aria-live="polite"></p>`;

// 국제 학술지·학회와 PCT 출원은 국문 페이지에서도 제목, 저자, 학회명을 영어로 쓴다.
const itemLang = (item, l) => (item.category?.startsWith('intl_') || item.kind === 'pct' ? 'en' : l);

function authors(list, l) {
  const me = l === 'ko' ? '장현수' : 'Jang, H.';
  return list.map((a) => (a[l] === me ? `<strong>${esc(a[l])}</strong>` : esc(a[l]))).join(', ');
}

function pubItem(p, l) {
  const il = itemLang(p, l);
  const meta = [p.venue[il], p.volume, p.pages, dot(p.date).slice(0, 7), p.index].filter(Boolean).map(esc).join(', ');
  const doi = p.doi ? ` <a href="https://doi.org/${esc(p.doi)}">DOI</a>` : '';
  const award = p.award ? `<span class="tag">${esc(p.award[l])}</span>` : '';
  return `<li id="${p.key}" data-fields="${`pub ${fieldIds(p.key)}`.trim()}"><p class="title">${esc(p.title[il])} ${award}</p><p class="meta">${authors(p.authors, il)}</p><p class="meta">${meta}${doi}</p></li>`;
}

// 특허는 국내·해외와 출원·등록으로 나눈다. kr_로 시작하지 않는 종류(PCT 등)는 해외다.
// 심사를 거친 등록을 출원보다, 같은 단계에서는 해외를 국내보다 앞에 둔다.
const PAT_GROUPS = [
  ['intl_reg', (p) => !p.kind.startsWith('kr_') && p.registration],
  ['kr_reg', (p) => p.kind.startsWith('kr_') && p.registration],
  ['intl_app', (p) => !p.kind.startsWith('kr_') && !p.registration],
  ['kr_app', (p) => p.kind.startsWith('kr_') && !p.registration],
];

function patentItem(p, l) {
  const t = T[l];
  const il = itemLang(p, l);
  const parts = [];
  if (p.registration) parts.push(`${t.registered} ${esc(p.registration.no)} (${dot(p.registration.date)})`);
  if (p.publication) parts.push(`${t.published} ${esc(p.publication.no)} (${dot(p.publication.date)})`);
  parts.push(`${t.applied} ${p.application.no ? `${esc(p.application.no)} ` : ''}(${dot(p.application.date)})${p.application.no ? '' : `, ${t.pending}`}`);
  const tag = p.kind === 'pct' ? ' <span class="tag">PCT</span>' : '';
  return `<li id="${p.key}" data-fields="${`pat ${fieldIds(p.key)}`.trim()}"><p class="title">${esc(p.title[il])}${tag}</p><p class="meta">${authors(p.inventors, il)}</p><p class="meta">${parts.join(', ')}</p></li>`;
}

const simpleList = (items, l) => `<ul class="dated">${items.map((a) => `<li><span class="when">${esc(a.period ?? dot(a.date).slice(0, 7))}</span><div><p class="title">${esc(a.title[l])}</p>${a.org || a.description ? `<p class="meta">${[a.org?.[l], a.description?.[l]].filter(Boolean).map(esc).join(', ')}</p>` : ''}</div></li>`).join('')}</ul>`;

// 소개 자료 뷰어. 슬라이드 이미지만 싣고 PPT 원본은 올리지 않는다.
function deckViewer(l, up) {
  const t = T[l];
  if (!site.deck_public) return `<section class="block" id="deck"><h2>${t.deck}</h2>
<p class="deck-soon">${wipBadge(t)}${t.deckSoon}</p></section>`;
  const slides = read('data/deck.yaml');
  const n = slides.length;
  // 영문 페이지는 assets/deck/en/의 영문 슬라이드를 쓴다.
  const dir = l === 'en' ? 'assets/deck/en/' : 'assets/deck/';
  const imgs = slides.map((s, i) => `<img src="${up}${dir}${esc(s.file)}?v=${ver(`${dir}${s.file}`)}" alt="${esc(`${i + 1}/${n}: ${l === 'en' ? s.title_en ?? s.title : s.title}`)}" width="1600" height="900" loading="${i < 2 ? 'eager' : 'lazy'}"${i ? ' hidden' : ''}>`).join('');
  return `<section class="block" id="deck"><h2>${t.deck}</h2>${t.deckNote ? `<p class="note deck-note">${t.deckNote}</p>` : ''}
<div class="deck" tabindex="0" role="group" aria-roledescription="${esc(t.deck)}" aria-label="${esc(t.deck)}"><div class="deck-stage">${imgs}</div>
<div class="deck-bar"><button type="button" class="deck-prev">${t.prev}</button><span class="deck-count" aria-live="polite">1 / ${n}</span><button type="button" class="deck-next">${t.next}</button><button type="button" class="deck-full">${t.full}</button></div></div>
<script>(function(){var d=document.querySelector('.deck'),im=d.querySelectorAll('img'),c=d.querySelector('.deck-count'),p=d.querySelector('.deck-prev'),x=d.querySelector('.deck-next'),i=0,sx=null;
function go(k){i=Math.max(0,Math.min(im.length-1,k));im.forEach(function(m,j){m.hidden=j!==i});if(im[i+1])im[i+1].loading='eager';c.textContent=(i+1)+' / '+im.length;p.disabled=i===0;x.disabled=i===im.length-1}
p.addEventListener('click',function(){go(i-1)});x.addEventListener('click',function(){go(i+1)});
d.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){go(i-1);e.preventDefault()}if(e.key==='ArrowRight'){go(i+1);e.preventDefault()}});
var s=d.querySelector('.deck-stage');s.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});s.addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>40)go(i+(dx<0?1:-1));sx=null});
s.addEventListener('click',function(e){var r=s.getBoundingClientRect();go(i+(e.clientX-r.left>r.width/2?1:-1))});
d.querySelector('.deck-full').addEventListener('click',function(){if(document.fullscreenElement)document.exitFullscreen();else if(d.requestFullscreen)d.requestFullscreen()});go(0)})();</script></section>`;
}

// 경력·학력 기관 로고. 크기를 HTML에도 지정해 스타일이 늦게 와도 크게 보이지 않게 한다.
const orgLogo = (key, l, up) => {
  const o = site.org_logos?.[key];
  return o ? `<img class="org-logo${o.mono ? ' mono' : ''}" src="${up}assets/logos/${esc(o.file)}" width="${o.size[0]}" height="${o.size[1]}" style="width:${o.size[0]}px" alt="${esc(o.name[l])}" loading="lazy">` : '';
};
// 기관마다 이름과 로고를 한 줄에 두고, 그 아래에 기간별 직위나 학위를 나열한다.
const orgBlock = (key, name, rows, l, up) => `<li class="org"><div class="org-head"><p class="title">${esc(name)}</p>${orgLogo(key, l, up)}</div><ul class="dated">${rows.map(([when, what]) => `<li><span class="when">${when}</span><p>${what}</p></li>`).join('')}</ul></li>`;
// 작업 중 표시. site.yaml의 wip을 false로 바꾸면 띠, 배지, 빈자리가 모두 사라진다.
const wipBadge = (t) => (site.wip ? ` <span class="wip">${t.wip}</span>` : '');
const wipBar = (t) => (site.wip ? `<div class="wip-bar"><p class="wrap"><strong>${t.wip}</strong> ${t.wipNote}</p></div>` : '');
// 사진이나 그림. 자료가 아직 없으면(pending) 같은 크기의 빈자리에 작업 중 표시를 둔다.
const picture = (f, l, up, alt = f.caption?.[l]) => (f.pending
  ? (site.wip ? `<span class="pending">${wipBadge(T[l])}<strong>${esc(f.pending[l])}</strong></span>` : '')
  : `<img src="${up}assets/figures/${esc(f.file)}" alt="${esc(alt)}" loading="lazy">`);
const figure = (f, l, up, cls) => {
  const inner = picture(f, l, up);
  return inner ? `<figure class="${cls}${f.pending ? '' : ' zoomable'}"><div class="frame">${inner}</div>${f.pending ? '' : `<figcaption>${esc(f.caption[l])}</figcaption>`}</figure>` : '';
};
// 과제의 발주처 로고. 국가과제는 정부 상징과 부처명, 기업과제는 회사 로고다.
const projectLogos = (key, l, up) => [site.project_logos?.[key] ?? []].flat().map((logo) => {
  const name = logo.role ? `${logo.role[l]} ${logo.name[l]}` : logo.name[l];
  const img = `<img class="logo${logo.mono ? ' mono' : ''}${logo.label ? ' emblem' : ''}" src="${up}assets/logos/${esc(logo.file)}" ${logo.label ? 'width="18" height="18"' : 'width="84" height="20"'} alt="${logo.label ? '' : esc(name)}"${logo.role ? ` title="${esc(name)}"` : ''} loading="lazy">`;
  return logo.label ? `<span class="org-mark" title="${esc(logo.name[l])}">${img}<span>${esc(logo.label[l])}</span></span>` : img;
}).join('');
const tagUrl = (tag) => {
  if (!site.note_tags[tag]) throw new Error(`site.yaml의 note_tags에 없는 태그: ${tag}`);
  return `${NOTES_URL}tags/${tag}/`;
};
// 논문·특허 줄. 분야와 이어진 것 가운데 앞의 n개만 싣고, 더 있으면 그 분야로 거른 전체 목록으로 연결한다.
const outputRow = (key, l) => {
  const isPub = cv.publications.some((p) => p.key === key);
  const p = isPub ? byKey(cv.publications, key, 'publication') : byKey(cv.patents, key, 'patent');
  return `<li><span>${isPub ? T[l].pubTitle : T[l].patTitle}</span><a href="publications.html#${key}">${esc(p.title[itemLang(p, l)])}</a></li>`;
};
const outputsOf = (r, n) => {
  const all = [...r.publications, ...r.patents];
  const shown = r.featured ?? all.slice(0, n);
  return { shown, more: all.length > shown.length };
};
const moreOutputs = (r, l) => `<p class="more-link"><a href="publications.html?field=${r.id}">${T[l].allOutputs}</a></p>`;

// 플랫폼 구조도에 쓰는 선 아이콘 (24×24)
const ICONS = {
  radar: '<circle cx="5" cy="12" r="1.8"/><path d="M10 8a6 6 0 0 1 0 8M14 5.5a10 10 0 0 1 0 13M18 3a14 14 0 0 1 0 18"/>',
  can: '<path d="M3 12h18M7 12V8M17 12V8M12 12v4"/><rect x="5" y="4" width="4" height="4" rx="1"/><rect x="15" y="4" width="4" height="4" rx="1"/><rect x="10" y="16" width="4" height="4" rx="1"/>',
  thermal: '<path d="M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0ZM12 9v8"/>',
  logger: '<path d="M3 3v18h18"/><path d="m6 15 4-5 4 3 6-7"/>',
  computer: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>',
  shield: '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6zM9 12l2 2 4-4"/>',
  car: '<path d="M3 16v-4l2-1 2-5h10l2 5 2 1v4zM5 11h14"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>',
  sync: '<path d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1-2-2zM4 17a2 2 0 0 1 2-2h14M9 7h7"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  doc: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7"/>',
  grid: '<path d="M4 4h16v16H4zM4 10h16M4 15h16M10 4v16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};
const icon = (k) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

// 도식의 화살표. 다음 단계로 가는 화살표와 양방향 화살표
const GO = '<svg class="go" viewBox="0 0 14 32" aria-hidden="true"><path d="M7 2v27M2 24l5 5 5-5"/></svg>';
const BOTH = '<svg class="both" viewBox="0 0 30 14" aria-hidden="true"><path d="M2 7h26M7 2 2 7l5 5M23 2l5 5-5 5"/></svg>';
// 검증 절차(V 모델). 순서대로 읽히도록 설계, 시험, 검증 순서로 적고 배치는 CSS로 한다.
function vProcess(v, l) {
  const n = v.design.length;
  const head = (s, i) => `<div class="top">${icon(s.icon)}<div><span class="no">${String(i).padStart(2, '0')}</span><strong>${esc(s.name[l])}</strong></div></div>`;
  const step = (s, cls, i) => `<li class="${cls}">${head(s, i)}<p>${esc(s.body[l])}</p>${GO}</li>`;
  return `<div class="vproc"><ol>${v.design.map((s, i) => step(s, `down r${i + 1}`, i + 1)).join('')}
<li class="test">${head(v.test, n + 1)}<p class="chips">${v.test.items.map((x) => `<span>${esc(x[l])}</span>`).join('')}</p>${GO}</li>
${v.verify.map((s, i) => step(s, `up r${n - i}`, n + 2 + i)).join('')}</ol>
${v.links.map((x, i) => `<p class="link r${i + 1}"><span>${esc(x[l])}</span></p>`).join('')}</div>`;
}
// 요구사항 추적 체계. 산출물은 양방향 화살표로 잇고, 불합격과 변경은 아래 줄을 따라 요구사항으로 돌아온다.
function traceSystem(v, l) {
  const tx = (x) => `<span>${esc(x[l] ?? x)}</span>`;
  return `<div class="trace"><div class="source"><div class="top">${icon(v.source.icon)}<strong>${esc(v.source.name[l])}</strong></div><p class="chips">${v.source.items.map(tx).join('')}</p>${GO}</div>
<ol class="chain">${v.chain.map((s, i) => `<li>${i ? BOTH : ''}<div class="top">${icon(s.icon)}<strong>${esc(s.name[l])}</strong></div><ul>${s.items.map((x) => `<li>${esc(x[l])}</li>`).join('')}</ul></li>`).join('')}</ol>
<div class="loop">${GO}<p>${esc(v.loop.name[l])}</p><ol>${v.loop.steps.map((s) => `<li>${tx(s)}${GO}</li>`).join('')}</ol>${GO}</div>
<div class="base"><strong>${esc(v.base.name[l])}</strong><ul>${v.base.items.map((s) => `<li>${icon(s.icon)}${tx(s)}</li>`).join('')}</ul></div></div>`;
}
// 소개 카드에 넣는 작은 V 모델
function vCover(v, l) {
  const W = 102;
  const box = (s, x, y, cls) => `<g class="${cls}"><rect x="${x}" y="${y}" width="${W}" height="34" rx="7"/><text x="${x + W / 2}" y="${y + 21.5}">${esc(s.short[l])}</text></g>`;
  const at = (i) => [12 + i * 30, 20 + i * 54];
  const right = (i) => [360 - W - at(i)[0], at(i)[1]];
  return `<svg class="vcover" viewBox="0 0 360 240" aria-hidden="true"><path class="tie" d="M120 37H240M150 91H210"/><path class="a" d="M78 54V74M108 108V128M138 162V182"/><path class="b" d="M282 54V74M252 108V128M222 162V182"/>${v.design.map((s, i) => box(s, ...at(i), 'a')).join('')}${v.verify.map((s, i) => box(s, ...right(2 - i), 'b')).join('')}<g class="on"><rect x="102" y="182" width="156" height="38" rx="7"/><text x="180" y="206">${esc(v.test.short[l])}</text></g></svg>`;
}
// 분야별 기술노트. 탭으로 묶음을 고르고, 게시한 글이 있는 상자만 기술노트로 연결한다. 스크립트가 없으면 묶음을 모두 펼쳐 둔다.
function noteTabs(r, l) {
  const t = T[l];
  const box = (x) => {
    if (typeof x === 'string') { const n = site.note_tags[x]; return `<li><a href="${tagUrl(x)}"><strong>${esc(n?.name[l])}</strong><span>${esc(n?.body[l])}</span></a></li>`; }
    return `<li class="planned"><strong>${esc(x.name[l])}</strong><span>${esc(x.body[l])}</span><small>${t.planned}</small></li>`;
  };
  return `<div class="notes-head"><h3>${t.notes}</h3><a href="${NOTES_URL}">${t.allNotes}</a></div>
<div class="note-tabs">${r.notes.map((g, i) => `<section id="${r.id}-notes-${i + 1}"><h4>${esc(g.name[l])}</h4><ul class="note-tags">${g.items.map(box).join('')}</ul></section>`).join('')}</div>`;
}

// 소개 카드의 그림: 분야의 사진, 그림, 플랫폼 화면 중 준비된 첫 번째
const cover = (r) => { const all = [r.photo, r.visual, ...(r.platforms ?? []).map((pf) => pf.photo)].filter(Boolean); return all.find((f) => !f.pending) ?? all[0]; };

// 시스템 구성. GUI 화면과 같은 높이로 센서를 맨 아래에 두고 층을 쌓는다.
function system(pf, l, up) {
  const t = T[l];
  const item = (x) => (x.tag ? `<a href="${tagUrl(x.tag)}" title="${esc(`${site.note_tags[x.tag].name[l]} ${t.noteLink}`)}">${esc(x.name)}</a>` : `<span>${esc(x[l] ?? x)}</span>`);
  const p = byKey(cv.projects, pf.project, 'project');
  return `<section class="platform" id="${pf.id}"><h4>${esc(pf.name[l])}</h4><p class="meta">${t.relatedProject}: <a href="projects.html#${pf.project}">${esc(p.title[l])}</a></p>
<div class="system">${figure(pf.photo, l, up, 'photo')}<dl>${[...pf.system].reverse().map((r) => `<div><dt>${icon(r.icon)}${esc(r.name[l])}</dt><dd>${r.items.map(item).join('')}</dd></div>`).join('')}</dl></div></section>`;
}
// 학력 아래 줄: 연구실, 지도교수, 학위·졸업 논문
const eduDetail = (e, t, l) => {
  const isMaster = /석사/.test(e.degree.ko);
  const parts = [
    e.lab && esc(e.lab[l]),
    e.advisor && `${t.advisor}${l === 'ko' ? ' ' : ': '}${esc(l === 'ko' ? e.advisor.ko.replace(/\s*교수$/, '') : e.advisor[l])}`,
    // 석사 학위논문은 원제(영문)로 쓴다.
    e.thesis && `${isMaster ? t.thesisMs : t.thesisBs}: ${esc(isMaster ? e.thesis.en : e.thesis[l])}`,
  ].filter(Boolean);
  return parts.length ? `<span class="edu-detail">${parts.join('<br>')}</span>` : '';
};
const head = (t, title, lead, extra = '') => `<section class="page-head"><div class="wrap"><h1>${esc(title)}${wipBadge(t)}</h1>${lead ? `<p>${esc(lead)}</p>` : ''}${extra}</div></section>`;

// 소개 상단의 외부 링크. 주소가 비어 있는 항목은 싣지 않고, 외부 사이트는 새 창에서 연다.
const heroLinks = (up) => [
  [`${up}assets/cv/CV_HyeonsooJang_EN.pdf`, 'CV (PDF)', true],
  [`https://orcid.org/${cv.profile.orcid}`, 'ORCID'],
  [site.intro.linkedin, 'LinkedIn'],
  [site.intro.remember, 'Remember'],
  [site.intro.scholar, 'Google Scholar'],
].filter(([href]) => href).map(([href, label, dl]) => `<a href="${esc(href)}"${dl ? ' download' : ' target="_blank" rel="noopener"'}>${label}</a>`);

const pages = {
  index(l, up) {
    const t = T[l];
    return `
<section class="hero"><div class="wrap hero-grid">
  <div>
    <h1>${esc(cv.profile.name[l])}${wipBadge(t)}</h1>
    <p class="headline">${esc(site.intro.headline[l])}</p>
    <p class="role">${site.intro.role[l].map((line, i) => (i ? esc(line) : `<strong>${esc(line)}</strong>`)).join('<br>')}</p>
    <p class="email"><a href="mailto:${esc(cv.profile.email)}">${esc(cv.profile.email)}</a></p>
    <p class="links">${heroLinks(up).join('')}</p>
  </div>
  <img src="${up}assets/photo.jpg" alt="${esc(cv.profile.name[l])}" width="496" height="638">
</div></section>
<section class="band"><div class="wrap"><h2 class="sr-only">${t.areas}</h2>
<ul class="cards">${MAIN.map((r) => `<li><a href="research.html#${r.id}"><span class="frame">${r.process ? vCover(r.process, l) : picture(cover(r), l, up, '')}</span><strong>${esc(r.short[l])}</strong><span class="desc">${esc(r.body[l])}</span></a></li>`).join('')}</ul>
<p class="more-link"><a href="research.html">${t.allResearch}</a></p></div></section>
<div class="wrap">
<section class="block intro-rows">
  <div class="sheet-row"><h2>${t.career}</h2><ul class="orgs">${cv.experience.map((k) => orgBlock(k.key, k.org[l], k.positions.map((p) => [range(p.start, p.end, t), `${esc(p.dept[l])}, ${esc(p.title[l])}`]), l, up)).join('')}</ul></div>
  <div class="sheet-row"><h2>${t.edu}</h2><ul class="orgs">${cv.education.map((e) => orgBlock(e.key, e.school[l], [[range(e.start, e.end, t), `${esc(e.major[l])}, ${esc(e.degree[l])}${e.honors ? `, ${esc(e.honors[l])}` : ''}${eduDetail(e, t, l)}`]], l, up)).join('')}</ul></div>
</section>
${deckViewer(l, up)}
</div>`;
  },
  research(l, up) {
    const t = T[l];
    const card = (key) => {
      const p = byKey(cv.projects, key, 'project');
      return `<li><div><span class="logos">${projectLogos(key, l, up)}</span><span class="when">${range(p.start, p.end, t)}</span></div><a href="projects.html#${key}">${esc(p.title[l])}</a></li>`;
    };
    // 주력 분야는 모두 같은 순서다: 항목, 검증 절차와 추적 체계, 사진과 그림, 시스템 구성, 기술노트, 관련 과제, 논문·특허. 없는 줄은 싣지 않는다.
    const field = (r) => {
      const { shown, more } = outputsOf(r, 3);
      const unfinished = r.photo?.pending || r.visual?.pending || r.platforms?.some((pf) => pf.photo.pending);
      const points = `<ul class="points">${r.points[l].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      return `<article class="field" id="${r.id}"><header><h2>${esc(r.title[l])}</h2><span class="when">${esc(r.period)}</span>${unfinished ? wipBadge(t) : ''}</header>
${points}
${r.figures ? `<div class="pair">${[r.photo, ...r.figures].map((f) => figure(f, l, up, 'photo')).join('')}</div>` : ''}
${r.process ? `<h3>${esc(r.process.name[l])}</h3>${vProcess(r.process, l)}` : ''}
${r.trace ? `<h3>${esc(r.trace.name[l])}</h3>${traceSystem(r.trace, l)}` : ''}
${r.visual ? `<div class="${r.photo ? 'pair' : 'wide'}">${r.photo ? figure(r.photo, l, up, 'photo') : ''}${figure(r.visual, l, up, 'visual')}</div>` : ''}
${r.platforms ? `<h3>${t.structure}</h3>${r.platforms.map((pf) => system(pf, l, up)).join('')}` : ''}
${r.notes?.length ? noteTabs(r, l) : ''}
<h3>${t.relatedProject}</h3><ul class="project-cards">${r.projects.map(card).join('')}</ul>
${shown.length ? `<h3>${t.outputs}</h3><ul class="outputs">${shown.map((k) => outputRow(k, l)).join('')}</ul>${more ? moreOutputs(r, l) : ''}` : ''}</article>`;
    };
    const other = (r) => {
      const { shown, more } = outputsOf(r, 2);
      return `<li id="${r.id}">${figure({ ...r.visual }, l, up, 'visual')}<div><h3>${esc(r.title[l])} <span class="when">${esc(r.period)}</span></h3><p>${esc(r.body[l])}</p>
<ul class="outputs">${r.projects.map((k) => `<li><span>${t.kindProject}</span><a href="projects.html#${k}">${esc(byKey(cv.projects, k, 'project').title[l])}</a></li>`).join('')}${shown.map((k) => outputRow(k, l)).join('')}</ul>${more ? moreOutputs(r, l) : ''}</div></li>`;
    };
    const jump = [...MAIN.map((r) => [r.id, esc(r.short[l])]), ['others', t.others]];
    // 과제가 이 페이지에 있던 때의 주소(research.html#proj-...)는 프로젝트 페이지로 보낸다.
    return `${head(t, t.research, '')}<nav class="jump no-print" aria-label="${t.onPage}"><div class="wrap">${jump.map(([id, name]) => `<a href="#${id}">${name}</a>`).join('')}</div></nav>
<div class="wrap">${MAIN.map(field).join('')}
<section class="field" id="others"><header><h2>${t.others}</h2></header><ul class="other-list">${OTHERS.map(other).join('')}</ul></section></div>
<script>if(/^#proj-/.test(location.hash))location.replace('projects.html'+location.hash);</script>`;
  },
  projects(l, up) {
    const t = T[l];
    // 기간 막대. 첫 과제가 시작한 해부터 마지막 과제가 끝나는 해까지를 한 축으로 쓴다.
    const month = (d) => { const [y, m] = String(d).split('-').map(Number); return y * 12 + m - 1; };
    const now = month(thisMonth) + 1;
    const endOf = (p) => (p.end === 'present' ? now : month(p.end) + 1);
    const first = Math.min(...projects.map((p) => Math.floor(month(p.start) / 12)));
    const last = Math.max(...projects.map((p) => Math.ceil(endOf(p) / 12)), Math.ceil((now + 1) / 12));
    const years = Array.from({ length: last - first }, (_, i) => first + i);
    const at = (m) => `${(((m - first * 12) / (years.length * 12)) * 100).toFixed(2)}%`;
    const width = (m) => `${((m / (years.length * 12)) * 100).toFixed(2)}%`;
    // 과제마다 제목, 기간·발주처, 관련 연구 및 개발만 싣는다. 세부 수행항목은 CV에만 둔다.
    const item = (p) => {
      const labeled = [site.project_logos[p.key]].flat().some((g) => g.label);
      const sponsor = site.project_sponsor_notes?.[p.key]?.[l] ?? (labeled ? '' : p.sponsor[l]);
      const ongoing = p.end === 'present' || endOf(p) > now;
      return `<li id="${p.key}" data-fields="${fieldIds(p.key)}"><div><p class="logos">${projectLogos(p.key, l, up)}</p><p class="title">${esc(p.title[l])}</p><p class="meta">${[sponsor, p.agency?.[l], p.role[l]].filter(Boolean).map(esc).join(', ')}</p><p class="meta">${fieldsOf(p.key).map((r) => `<a href="research.html#${r.id}">${esc(r.short[l])}</a>`).join(', ')}</p></div>
<div class="period"><span class="when">${range(p.start, p.end, t)}</span><span class="track" style="--years:${years.length}" aria-hidden="true"><span class="bar${ongoing ? ' ongoing' : ''}" style="left:${at(month(p.start))};width:${width(endOf(p) - month(p.start))}"></span><span class="today" style="left:${at(now)}"></span></span></div></li>`;
    };
    projects.forEach((p) => kindOf(p.key, t));
    const groups = ['national', 'contract'].map((kind) => {
      const g = projects.filter((p) => site.project_kinds[kind].includes(p.key));
      return g.length ? `<section data-group><h2>${t[kind]} (${g.length})</h2><ul class="project-list">${g.map(item).join('')}</ul></section>` : '';
    }).join('');
    return `${head(t, t.projectsTab, '')}<div class="wrap listing">${filterBar(projects.map((p) => p.key), l)}
<div class="axis" aria-hidden="true"><span>${t.legend}</span><div style="--years:${years.length}">${years.map((y) => `<span>${y}</span>`).join('')}</div></div>${groups}</div>`;
  },
  publications(l) {
    const t = T[l];
    const row = (title, items) => (items.length ? `<div class="sheet-row" data-group><h3>${title} (${items.length})</h3><ul class="biblio">${items.join('')}</ul></div>` : '');
    const group = (id, title, n, rows) => `<section class="pub-group" id="${id}" data-group><h2>${title} (${n})</h2>${rows}</section>`;
    const pubRows = CAT_ORDER.map((c) => row(t.cats[c], pubs.filter((p) => p.category === c).map((p) => pubItem(p, l)))).join('');
    const patRows = PAT_GROUPS.map(([k, test]) => row(t.patGroups[k], patents.filter(test).map((p) => patentItem(p, l)))).join('');
    return `${head(t, t.pubs, '')}<div class="wrap listing">${filterBar([...pubs, ...patents].map((p) => p.key), l, [['pub', t.pubTitle], ['pat', t.patTitle]])}${group('papers', t.pubTitle, pubs.length, pubRows)}${group('patents', t.patTitle, patents.length, patRows)}</div>`;
  },
  etc(l) {
    const t = T[l];
    const pa = pubAwards.map((p) => ({ date: p.date, title: p.award, org: p.title, description: p.venue }));
    const sec = (title, items) => (items.length ? `<div class="sheet-row"><h2>${title}</h2>${simpleList(items, l)}</div>` : '');
    // 장학은 대표 항목만 바로 보이고 나머지는 접어 둔다.
    const isTop = (s) => site.featured_scholarships.includes(s.key);
    const rest = scholarships.filter((s) => !isTop(s));
    const scholarRow = `<div class="sheet-row"><h2>${t.scholar}</h2><div>${simpleList(scholarships.filter(isTop), l)}${rest.length ? `<details class="more"><summary>${t.more} (${rest.length})</summary>${simpleList(rest, l)}</details>` : ''}</div></div>`;
    // 교육, 참석, 봉사는 작은 글씨 목록으로 한곳에 묶는다.
    const when = (a) => esc(a.period ?? dot(a.date).slice(0, 7));
    const minor = (title, items) => (items.length ? `<div class="minor"><h3>${title}</h3><ul>${items.map((a) => `<li><span class="when">${when(a)}</span> ${esc(a.title[l])}${a.org ? ` <span class="by">(${esc(a.org[l])})</span>` : ''}</li>`).join('')}</ul></div>` : '');
    const others = [
      minor(t.train, training),
      minor(t.seminar, [...site.seminars].sort(byDateDesc)),
      minor(t.expo, [...site.exhibitions].sort(byDateDesc)),
      minor(t.service, site.service),
      minor(t.misc, miscItems),
    ].join('');
    return `${head(t, t.etc, '')}<div class="wrap sheet">
${sec(t.pubAward, pa)}${sec(t.consult, site.consulting)}${sec(t.award, awards)}${scholarRow}${sec(t.review, site.reviews)}
<div class="sheet-row"><h2>${t.otherAct}</h2><div class="minors">${others}</div></div></div>`;
  },
};

// 기술 글은 별도 저장소(hsjang545/notes)의 사이트다. 메뉴에서 바깥 링크로 연결한다.
const NOTES_URL = 'https://hsjang545.github.io/notes/';
const SITE_URL = 'https://hsjang545.github.io/';

// 이전 주소 cv.html은 소개 페이지로 이동한다. CV는 소개 페이지의 PDF로 내려받는다.
const NAV = [['index', 'home'], ['research', 'research'], ['projects', 'projectsTab'], ['publications', 'pubs'], ['etc', 'etc']];

function layout(page, l, body) {
  const t = T[l];
  const up = l === 'ko' ? '' : '../';
  const otherHref = l === 'ko' ? `en/${page}.html` : `../${page}.html`;
  const label = NAV.find(([p]) => p === page)[1];
  const title = page === 'index' ? t.titleSuffix : `${t[label]}, ${t.titleSuffix}`;
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(site.intro.headline[l])}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(site.intro.headline[l])}">
<meta property="og:url" content="${SITE_URL}${l === 'ko' ? '' : 'en/'}${page === 'index' ? '' : `${page}.html`}">
<meta property="og:image" content="${SITE_URL}assets/og-${l}.jpg?v=${ver(`assets/og-${l}.jpg`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:,">
<link rel="alternate" hreflang="${t.otherLang}" href="${otherHref}">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="${up}assets/style.css?v=${CSS_VER}">
<script type="module" src="${up}assets/site.js?v=${JS_VER}"></script>
</head>
<body>
<header class="site"><div class="wrap">
<nav aria-label="${l === 'ko' ? '주 메뉴' : 'Main'}">${NAV.map(([p, key]) => `<a href="${p}.html"${p === page ? ' aria-current="page"' : ''}>${t[key]}</a>`).join('')}<a class="notes" href="${NOTES_URL}">${t.notes}</a><a class="lang" href="${otherHref}" lang="${t.otherLang}">${t.other}</a></nav>
</div></header>
${wipBar(t)}<main>${body}</main>
<footer class="wrap"><p>${esc(cv.profile.name[l])}, ${t.updated} ${new Date().toISOString().slice(0, 10)}</p></footer>
</body>
</html>
`;
}

const redirect = (to) => `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${to}"><link rel="canonical" href="${to}"><title>${to}</title></head><body><a href="${to}">${to}</a></body></html>\n`;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(new URL('en/', OUT), { recursive: true });
cpSync(new URL('assets/', root), new URL('assets/', OUT), { recursive: true });
if (!site.deck_public) rmSync(new URL('assets/deck/', OUT), { recursive: true, force: true });
for (const l of ['ko', 'en']) {
  const dir = l === 'ko' ? '' : 'en/';
  for (const [page] of NAV) {
    writeFileSync(new URL(`${dir}${page}.html`, OUT), layout(page, l, pages[page](l, l === 'ko' ? '' : '../')));
  }
  writeFileSync(new URL(`${dir}cv.html`, OUT), redirect('index.html'));
}
// 검색 엔진용. robots.txt는 도메인 맨 위에만 둘 수 있어 기술노트 사이트의 sitemap도 여기서 알린다.
const urls = ['', 'en/'].flatMap((dir) => NAV.map(([p]) => `${SITE_URL}${dir}${p === 'index' ? '' : `${p}.html`}`));
const locs = urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n');
writeFileSync(new URL('sitemap.xml', OUT), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locs}\n</urlset>\n`);
writeFileSync(new URL('robots.txt', OUT), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\nSitemap: ${NOTES_URL}sitemap.xml\n`);
console.log(`_site 생성: 페이지 ${NAV.length * 2}개`);
