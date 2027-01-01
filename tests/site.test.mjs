import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { sanitize } from '../tools/sync-cv.mjs';

const SITE = '_site';
const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const htmlFiles = walk(SITE).filter((f) => f.endsWith('.html'));
const raw = (f) => readFileSync(f, 'utf8');
const DECK_PUBLIC = parse(raw('data/site.yaml')).deck_public;

// 공개되면 안 되는 내용. 전화번호, 내부 증빙 경로, 철회 논문, 장학금 금액.
const FORBIDDEN = [/7640/, /증빙\b/, /evidence/i, /ICAIMLSC/, /1,048/, /1,000,000/, /100만원/, /10-2026-0194890/, /10-2025-0200611/];

test('공개 데이터와 페이지에 비공개 정보가 없다', () => {
  for (const f of ['data/cv.yaml', ...htmlFiles]) {
    const text = raw(f);
    for (const re of FORBIDDEN) assert.ok(!re.test(text), `${f}: ${re}`);
  }
});

test('sanitize가 내부 필드를 제거한다', () => {
  const out = sanitize({
    profile: { phone: 'x', photo: 'y', email: 'e' },
    projects: [{ key: 'p', evidence: ['a'], translated: 'ko', hidden: false }],
    publications: [{ key: 'h', hidden: true }, { key: 'v' }],
    scholarships: [{ key: 's', description: { ko: '장학금 100만원', en: 'KRW 1' } }, { key: 't', description: { ko: '4개 학기' } }],
    patents: [
      { kind: 'kr_application', application: { no: '1', date: 'd' } },
      { kind: 'kr_application', application: { no: '2', date: 'd' }, publication: { no: '3' } },
    ],
  });
  assert.deepEqual(out.profile, { email: 'e' });
  assert.equal(out.projects[0].evidence, undefined);
  assert.equal(out.projects[0].translated, undefined);
  assert.deepEqual(out.publications.map((p) => p.key), ['v']);
  assert.equal(out.scholarships[0].description, undefined);
  assert.deepEqual(out.scholarships[1].description, { ko: '4개 학기' });
  assert.equal(out.patents[0].application.no, undefined);
  assert.equal(out.patents[1].application.no, '2');
});

test('공개 CV 외의 PDF가 사이트와 저장 자료에 없다', () => {
  const allowed = /assets[\\/]cv[\\/]CV_HyeonsooJang_EN\.pdf$/;
  const files = [...walk(SITE), ...walk('assets'), ...walk('data')];
  for (const f of files) assert.ok(!/\.pdf$/i.test(f) || allowed.test(f), f);
  for (const f of htmlFiles) {
    for (const [, u] of raw(f).matchAll(/(?:href|src)="([^"]*\.pdf)/gi)) assert.ok(allowed.test(u), `${f}: ${u}`);
  }
  assert.ok(raw(join(SITE, 'index.html')).includes('href="assets/cv/CV_HyeonsooJang_EN.pdf" download'));
  assert.ok(raw(join(SITE, 'en', 'index.html')).includes('href="../assets/cv/CV_HyeonsooJang_EN.pdf" download'));
});

test('소개 자료를 공개하지 않을 때는 소개 자료 칸이 없고 슬라이드가 배포되지 않는다', { skip: DECK_PUBLIC }, () => {
  for (const [f, title] of [['index.html', '소개 자료'], [join('en', 'index.html'), 'Introduction slides']]) {
    const page = raw(join(SITE, f));
    assert.ok(!page.includes('id="deck"') && !page.includes(title), f);
    assert.ok(!page.includes('assets/deck/'), f);
  }
  assert.ok(!existsSync(join(SITE, 'assets', 'deck')));
  assert.ok(!walk(SITE).some((f) => /\.pptx?$/i.test(f)));
});

test('소개 자료를 슬라이드 이미지로 넘겨 볼 수 있고 PPT 원본은 없다', { skip: !DECK_PUBLIC }, () => {
  const slides = parse(raw('data/deck.yaml'));
  for (const f of ['index.html', join('en', 'index.html')]) {
    const page = raw(join(SITE, f));
    assert.equal(page.split('assets/deck/').length - 1, slides.length, f);
    for (const c of ['deck-prev', 'deck-next', 'deck-count']) assert.ok(page.includes(c), c);
  }
  assert.ok(!walk(SITE).some((f) => /\.pptx?$/i.test(f)));
});

test('연구와 프로젝트가 별도 탭이고 서로 연결된다', () => {
  const cv = parse(raw('data/cv.yaml'));
  const site = parse(raw('data/site.yaml'));
  for (const l of ['', 'en/']) {
    const research = raw(join(SITE, `${l}research.html`));
    const projects = raw(join(SITE, `${l}projects.html`));
    assert.ok(!projects.includes('http-equiv="refresh"'), `${l}projects.html`);
    assert.ok(research.includes('href="projects.html"') && projects.includes('aria-current="page"'));
    assert.ok(!/id="proj-/.test(research), `${l}research.html에 과제 본문이 없다`);
    for (const r of site.research) {
      for (const k of r.projects) assert.ok(research.includes(`href="projects.html#${k}"`), `${l}${r.id} -> ${k}`);
    }
    for (const p of cv.projects.filter((x) => !site.hidden_projects.includes(x.key))) {
      const entry = projects.split(`<li id="${p.key}"`)[1].split('<li id="proj-')[0];
      assert.ok(entry.includes('href="research.html#'), `${l}${p.key}`);
    }
  }
  // 과제가 연구 페이지에 있던 때의 앵커는 프로젝트 페이지로 보낸다.
  assert.ok(raw(join(SITE, 'research.html')).includes("location.replace('projects.html'+location.hash)"));
});

test('스타일시트 주소에 버전이 붙고 로고 크기가 HTML에 지정된다', () => {
  for (const f of htmlFiles.filter((x) => !raw(x).includes('http-equiv="refresh"'))) {
    assert.ok(/assets\/style\.css\?v=[0-9a-f]{8}"/.test(raw(f)), f);
  }
  if (DECK_PUBLIC) assert.ok(/assets\/deck\/slide-01\.jpg\?v=[0-9a-f]{8}"/.test(raw(join(SITE, 'index.html'))));
  for (const [, tag] of raw(join(SITE, 'projects.html')).matchAll(/(<img class="logo[^>]*>)/g)) assert.ok(/width="\d+" height="\d+"/.test(tag), tag);
});

test('경력·학력은 기관별로 묶고 기관마다 로고가 한 번 나온다', () => {
  for (const [f, up] of [['index.html', ''], [join('en', 'index.html'), '../']]) {
    const page = raw(join(SITE, f));
    for (const file of ['katech-mark.png', 'gist.svg', 'tukorea.svg']) {
      assert.equal(page.split(`src="${up}assets/logos/${file}"`).length, 2, `${f}: ${file}`);
    }
  }
});

test('소개 페이지는 연구분야, 경력, 학력(공개할 때는 소개 자료까지) 순서이고 기술노트 칸이 없다', () => {
  for (const f of ['index.html', join('en', 'index.html')]) {
    const page = raw(join(SITE, f));
    const at = ['class="cards"', 'katech-mark.png', 'hanyang.svg', ...(DECK_PUBLIC ? ['id="deck"'] : [])].map((s) => page.indexOf(s));
    assert.ok(at.every((i, k) => i > 0 && (!k || at[k - 1] < i)), `${f}: ${at}`);
    assert.ok(!page.includes('note-topics') && !page.includes('notes/tags/'), f);
  }
});

test('장학은 대표 항목만 바로 보이고 나머지는 접혀 있다', () => {
  const cv = parse(raw('data/cv.yaml'));
  const { featured_scholarships: top } = parse(raw('data/site.yaml'));
  for (const k of top) assert.ok(cv.scholarships.some((s) => s.key === k), k);
  const etc = raw(join(SITE, 'etc.html'));
  const folded = etc.split('<details class="more">')[1].split('</details>')[0];
  for (const s of cv.scholarships) assert.equal(folded.includes(`>${s.title.ko}<`), !top.includes(s.key), s.key);
});

test('모든 페이지에 공유 미리보기 정보와 이미지가 있다', () => {
  for (const f of htmlFiles.filter((x) => !raw(x).includes('http-equiv="refresh"'))) {
    const img = raw(f).match(/property="og:image" content="https:\/\/hsjang545\.github\.io\/([^?"]+)/)?.[1];
    assert.ok(img && existsSync(join(SITE, img)), f);
    assert.ok(raw(f).includes('property="og:title"'), f);
  }
});

test('소개 페이지에 실적 개수를 표시하지 않는다', () => {
  for (const f of ['index.html', join('en', 'index.html')]) assert.ok(!raw(join(SITE, f)).includes('class="tally"'), f);
});

test('모든 과제에 정부 상징 또는 발주처 로고가 나온다', () => {
  const site = parse(raw('data/site.yaml'));
  for (const l of ['', 'en/']) {
    const projects = raw(join(SITE, `${l}projects.html`));
    for (const k of [...site.project_kinds.national, ...site.project_kinds.contract]) assert.ok(site.project_logos[k], k);
    for (const [k, value] of Object.entries(site.project_logos)) {
      const entry = projects.split(`<li id="${k}"`)[1].split('<li id="proj-')[0];
      for (const logo of [value].flat()) {
        assert.equal(Boolean(logo.label), site.project_kinds.national.includes(k), k);
        assert.ok(entry.includes(`assets/logos/${logo.file}`), `${l}${k}: ${logo.file}`);
      }
    }
    const mpc = projects.split('<li id="proj-mpc55-adas"')[1];
    assert.ok(mpc.indexOf('lg.svg') < mpc.indexOf('daimler.svg'));
  }
});

test('소개 페이지에 연구 분야가 요약되고 연구 페이지로 연결된다', () => {
  const site = parse(raw('data/site.yaml'));
  const index = raw(join(SITE, 'index.html'));
  for (const r of site.research) assert.equal(index.includes(`href="research.html#${r.id}"`), r.on_intro !== false, r.id);
  assert.ok(raw(join(SITE, 'research.html')).includes('id="slam"'));
});

test('국문·영문 5개 페이지가 모두 생성되고 CV 탭은 없다', () => {
  assert.ok(!raw(join(SITE, 'index.html')).includes('href="cv.html"'));
  assert.ok(raw(join(SITE, 'cv.html')).includes('url=index.html'));
  for (const p of ['index', 'research', 'projects', 'publications', 'etc']) {
    assert.ok(existsSync(join(SITE, `${p}.html`)), p);
    assert.ok(existsSync(join(SITE, 'en', `${p}.html`)), `en/${p}`);
  }
});

test('사이트 안의 모든 링크와 앵커가 유효하다', () => {
  for (const f of htmlFiles) {
    for (const [, attr] of raw(f).matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(attr)) continue;
      const [path, hash] = attr.replace(/\?[^#]*/, '').split('#');
      const target = path ? resolve(dirname(f), path) : resolve(f);
      assert.ok(existsSync(target), `${f} -> ${attr}`);
      if (hash) assert.ok(raw(target).includes(`id="${hash}"`), `${f} -> ${attr}`);
    }
  }
});

test('모든 공개 항목이 페이지에 나온다', () => {
  const cv = parse(raw('data/cv.yaml'));
  const pubs = raw(join(SITE, 'publications.html'));
  for (const p of [...cv.publications, ...cv.patents]) assert.ok(pubs.includes(`id="${p.key}"`), p.key);
  for (const f of ['research.html', 'projects.html']) {
    for (const k of ['proj-sdv', 'proj-mixed-traffic']) assert.ok(!raw(join(SITE, f)).includes(k), `${f}: ${k}`);
  }
  const projects = raw(join(SITE, 'projects.html'));
  const site = parse(raw('data/site.yaml'));
  for (const p of cv.projects) assert.equal(projects.split(`id="${p.key}"`).length, site.hidden_projects.includes(p.key) ? 1 : 2, p.key);
  for (const k of site.hidden_projects) assert.ok(!raw(join(SITE, 'research.html')).includes(k), k);
});

test('국문 페이지도 국제 실적은 영어로, 본인 이름은 굵게 표기한다', () => {
  const ko = raw(join(SITE, 'publications.html'));
  const item = (key) => ko.match(new RegExp(`<li id="${key}"[^>]*>.*?</li>`))[0];
  assert.ok(ko.includes('>SCIE (1)<') && !ko.includes('국제 학술지'));
  assert.ok(item('pub-access-2025').includes('<strong>Jang, H.</strong>') && !/[가-힣]/.test(item('pub-access-2025')));
  assert.ok(item('pub-iccad-2023').includes('<strong>Jang, H.</strong>') && !/[가-힣]/.test(item('pub-iccad-2023')));
  assert.ok(item('pat-traffic-flow-pct').includes('Apparatus for Generating'));
  assert.ok(item('pub-ksae-2023-rules').includes('<strong>장현수</strong>'));
  const cv = parse(raw('data/cv.yaml'));
  for (const l of ['', 'en/']) {
    const page = raw(join(SITE, `${l}publications.html`));
    for (const p of [...cv.publications, ...cv.patents]) {
      assert.ok(page.match(new RegExp(`<li id="${p.key}"[^>]*>.*?</li>`))[0].includes('<strong>'), `${l}${p.key}`);
    }
  }
});

test('기타 페이지에 봉사 기간과 내역이 나온다', () => {
  const etc = raw(join(SITE, 'etc.html'));
  for (const s of ['2016.10 – 2019.12', '자원봉사 총 122시간', '시흥에코센터', '고운지역아동센터', '충인지역아동센터']) {
    assert.ok(etc.includes(s), s);
  }
});

test('논문·특허 페이지는 논문과 특허 묶음 아래 세부 구분을 두고 도면은 없다', () => {
  const ko = raw(join(SITE, 'publications.html'));
  const papers = ko.split('<section class="pub-group" id="papers" data-group>')[1].split('</section>')[0];
  const patents = ko.split('<section class="pub-group" id="patents" data-group>')[1].split('</section>')[0];
  assert.ok(papers.startsWith('<h2>논문 (') && patents.startsWith('<h2>특허 ('));
  assert.ok(papers.includes('<h3>International conference (') && !ko.includes('국제 학술대회'));
  // 세부 구분 제목 바로 뒤의 목록에 해당 특허가 들어 있다.
  const rowOf = (title) => patents.split(`<h3>${title} (`)[1]?.split('</ul>')[0] ?? '';
  for (const k of ['pat-occupant-restraint', 'pat-semiconductor-comm', 'pat-avoidance-path']) assert.ok(rowOf('국내출원').includes(`id="${k}"`), k);
  assert.ok(rowOf('해외출원').includes('id="pat-traffic-flow-pct"'));
  assert.ok(rowOf('국내등록').includes('id="pat-traffic-flow-kr"'));
  assert.ok(!patents.includes('<h3>해외등록'), '빈 구분은 표시하지 않는다');
  // 논문처럼 중요한 것을 먼저: 등록이 출원보다, 해외가 국내보다 앞선다.
  assert.ok(patents.indexOf('<h3>국내등록') < patents.indexOf('<h3>해외출원') && patents.indexOf('<h3>해외출원') < patents.indexOf('<h3>국내출원'));
  for (const l of ['', 'en/']) assert.ok(!/<figure|assets\/figures\/pat-/.test(raw(join(SITE, `${l}publications.html`))), l);
});

test('기술 자문이 기타에, 소속이 소개에 나온다', () => {
  assert.ok(raw(join(SITE, 'etc.html')).includes('(주)HRC테크놀로지'));
  assert.ok(raw(join(SITE, 'index.html')).includes('빅데이터·AIDV연구본부'));
});

test('기타 페이지는 논문 수상이 맨 위이고 일반 수상은 기타 수상이다', () => {
  const etc = raw(join(SITE, 'etc.html'));
  const heads = [...etc.matchAll(/<div class="sheet-row"><h2>([^<]*)<\/h2>/g)].map((m) => m[1]);
  assert.equal(heads[0], '논문 수상');
  assert.ok(heads.includes('기타 수상') && !heads.includes('수상'), heads.join(','));
  assert.equal([...raw(join(SITE, 'en', 'etc.html')).matchAll(/<div class="sheet-row"><h2>([^<]*)<\/h2>/g)][0][1], 'Paper awards');
});

test('한국장학재단 멘토링은 별도 대외활동 섹션 없이 그 외 활동의 기타에 나온다', () => {
  const ko = raw(join(SITE, 'etc.html'));
  assert.ok(!ko.includes('대외활동'));
  assert.ok(ko.indexOf('국가우수장학생 성장지원 멘토링') > ko.indexOf('<h3>기타</h3>') && ko.includes('한국장학재단'));
  const en = raw(join(SITE, 'en', 'etc.html'));
  assert.ok(!en.includes('<h2>Activities</h2>'));
  assert.ok(en.indexOf('Growth Support Mentoring') > en.indexOf('<h3>Misc.</h3>'));
});

test('문학상은 수상이 아니라 그 외 활동에 나온다', () => {
  const etc = raw(join(SITE, 'etc.html'));
  assert.ok(etc.indexOf('문학상 가작') > etc.indexOf('그 외 활동'));
});

test('의뢰·이직 제안 문구가 없다', () => {
  for (const f of htmlFiles) assert.ok(!/의뢰|이직|채용 문의|hire me|open to/i.test(raw(f)), f);
});

test('시스템 구성에 센서, 컴퓨터, 통신, 소프트웨어, 기록이 나오고 내부 호칭은 없다', () => {
  const site = parse(raw('data/site.yaml'));
  const { platforms } = site.research.find((r) => r.platforms);
  for (const [l, dir] of [['ko', ''], ['en', 'en/']]) {
    const page = raw(join(SITE, `${dir}research.html`));
    for (const pf of platforms) {
      const body = page.split(`id="${pf.id}"`)[1].split('</section>')[0];
      for (const { name, items } of pf.system) {
        assert.ok(body.includes(`${name[l]}</dt>`), `${l} ${name.ko}`);
        for (const x of items) assert.ok(body.includes(x.tag ? `>${x.name}</a>` : `<span>${x[l] ?? x}</span>`), `${l} ${x.ko ?? x.name ?? x}`);
      }
      assert.ok(body.includes(`href="projects.html#${pf.project}"`), pf.id);
    }
    // 처음 보는 사람이 알기 어려운 내부 호칭은 쓰지 않는다(본인 결정).
    assert.ok(!/ADAS PC|인캐빈 보드|in-cabin board/i.test(page), l);
    for (const gone of ['daq-pbv-gui.jpg', 'daq-precrash-gui.jpg', 'stack-precrash', 'stack-pbv']) assert.ok(!page.includes(gone), gone);
  }
});

test('검증 절차는 설계, 실차 시험, 검증 순서로 나오고 고객사는 없다', () => {
  const r = parse(raw('data/site.yaml')).research.find((x) => x.id === 'adas-validation');
  const { design, test: run, verify, links } = r.process;
  assert.ok(design.length === verify.length && links.length === design.length);
  for (const [l, dir] of [['ko', ''], ['en', 'en/']]) {
    const body = raw(join(SITE, `${dir}research.html`)).split('class="vproc"')[1].split('class="trace"')[0];
    const at = [...design, run, ...verify].map((s) => body.indexOf(`<strong>${s.name[l]}</strong>`));
    assert.ok(at.every((i, k) => i > 0 && (!k || at[k - 1] < i)), `${l}: ${at}`);
    for (const x of [...links, ...run.items]) assert.ok(body.includes(`<span>${x[l]}</span>`), `${l} ${x[l]}`);
    assert.ok(raw(join(SITE, `${dir}index.html`)).includes('class="vcover"'), l);
  }
  assert.ok(!/LG|Daimler|다임러/i.test(JSON.stringify(r.process)));
});

test('추적 체계에 산출물이 나오고, 도식에는 표준 조항을 싣지 않는다', () => {
  const r = parse(raw('data/site.yaml')).research.find((x) => x.id === 'adas-validation');
  for (const [l, dir] of [['ko', ''], ['en', 'en/']]) {
    const page = raw(join(SITE, `${dir}research.html`));
    const body = page.split('class="trace"')[1].split('class="notes-head"')[0];
    for (const s of [r.trace.source, ...r.trace.chain]) assert.ok(body.includes(`<strong>${s.name[l]}</strong>`), `${l} ${s.name[l]}`);
    for (const s of r.trace.loop.steps) assert.ok(body.includes(`<li><span>${s[l]}</span>`), `${l} ${s[l]}`);
  }
  assert.ok(!/26262|SPICE/i.test(JSON.stringify([r.process, r.trace])));
});

test('연구 페이지는 주력 분야, 그 밖의 연구 순서이고 시스템 구성은 그 분야 안에 있다', () => {
  const { research } = parse(raw('data/site.yaml'));
  const ids = [...research.filter((r) => r.on_intro !== false).map((r) => r.id), 'others', ...research.filter((r) => r.on_intro === false).map((r) => r.id)];
  for (const f of ['research.html', join('en', 'research.html')]) {
    const page = raw(join(SITE, f));
    const at = ids.map((id) => page.indexOf(`id="${id}"`));
    assert.ok(at.every((i, k) => i > 0 && (!k || at[k - 1] < i)), `${f}: ${at}`);
    assert.ok(!page.includes('해당 없음'), f);
    for (const r of research.filter((x) => x.platforms)) {
      const body = page.split(`<article class="field" id="${r.id}">`)[1].split('</article>')[0];
      for (const pf of r.platforms) assert.ok(body.includes(`id="${pf.id}"`), `${f}: ${pf.id}`);
    }
    assert.ok(!page.includes('#structure'), f);
  }
});

test('기술노트는 분야별 태그 묶음으로 연결하고, 태그가 없는 분야에는 줄이 없다', () => {
  const site = parse(raw('data/site.yaml'));
  const page = raw(join(SITE, 'research.html'));
  for (const r of site.research.filter((x) => x.on_intro !== false)) {
    const body = page.split(`<article class="field" id="${r.id}">`)[1].split('</article>')[0];
    for (const g of r.notes ?? []) {
      assert.ok(body.includes(`<h4>${g.name.ko.replace('&', '&amp;')}</h4>`), `${r.id} ${g.name.ko}`);
      for (const x of g.items) {
        if (typeof x === 'string') assert.ok(body.includes(`href="https://hsjang545.github.io/notes/tags/${x}/"`), `${r.id} ${x}`);
        else assert.ok(body.includes(`<li class="planned"><strong>${x.name.ko.replace('&', '&amp;')}</strong>`), `${r.id} ${x.name.ko}`);
      }
    }
    assert.equal(body.includes('<h3>기술노트</h3>'), Boolean(r.notes?.length), r.id);
    assert.equal(body.includes('<h3>논문·특허</h3>'), Boolean(r.publications.length + r.patents.length), r.id);
  }
});

test('프로젝트와 논문·특허를 연구분야로 거를 수 있고 단추의 분야마다 항목이 있다', () => {
  for (const f of ['projects.html', 'publications.html', join('en', 'projects.html'), join('en', 'publications.html')]) {
    const page = raw(join(SITE, f));
    const keys = [...page.split('class="filter')[1].split('</div>')[0].matchAll(/data-filter="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(keys[0], 'all', f);
    const groups = [...page.matchAll(/data-fields="([^"]*)"/g)].flatMap((m) => m[1].split(' '));
    for (const k of keys.slice(1)) assert.ok(groups.includes(k), `${f}: ${k}`);
    assert.ok(/assets\/site\.js\?v=[0-9a-f]{8}"/.test(page), f);
  }
});

test('자료가 빈 자리에는 작업 중 표시가 붙고, wip을 끄면 빈자리가 나오지 않는다', () => {
  const site = parse(raw('data/site.yaml'));
  const page = raw(join(SITE, 'research.html'));
  const pending = site.research.flatMap((r) => [r.photo, r.visual, ...(r.platforms ?? []).map((pf) => pf.photo)]).filter((x) => x?.pending);
  assert.equal((page.match(/class="pending"/g) ?? []).length, site.wip ? pending.length : 0);
  for (const f of htmlFiles.filter((x) => !raw(x).includes('http-equiv="refresh"'))) assert.equal(raw(f).includes('class="wip-bar"'), site.wip, f);
});

test('능·수동 통합안전 소개에 다단계 안전벨트 제어를 본인 업무로 적지 않는다', () => {
  const r = parse(raw('data/site.yaml')).research.find((x) => x.id === 'integrated-safety');
  assert.ok(!JSON.stringify([r.body, r.points]).match(/안전벨트|seat ?belt/i));
});

test('소개 상단은 소속을 줄 나눠 쓰고, 이메일과 CV·ORCID 링크를 함께 둔다', () => {
  const page = raw(join(SITE, 'index.html'));
  const hero = page.slice(page.indexOf('class="hero"'), page.indexOf('</section>', page.indexOf('class="hero"')));
  assert.ok(hero.includes('<strong>한국자동차연구원</strong><br>자율주행기술연구소 빅데이터·AIDV연구본부<br>데이터플랫폼연구센터 연구원'));
  assert.ok(hero.includes('<p class="headline">능·수동 통합안전, 자율주행/ADAS 실차 검증</p>'));
  assert.ok(/class="email"><a href="mailto:[^"]+@/.test(hero));
  const links = hero.slice(hero.indexOf('class="links"'));
  assert.ok(links.indexOf('CV (PDF)') < links.indexOf('>ORCID<'));
  assert.ok(!links.includes('href=""'));
});

test('소개의 연구분야에는 기간을 쓰지 않고 한 줄 설명을 붙인다', () => {
  const { research } = parse(raw('data/site.yaml'));
  const page = raw(join(SITE, 'index.html'));
  const cards = page.slice(page.indexOf('class="cards"'), page.indexOf('</ul>', page.indexOf('class="cards"')));
  assert.ok(page.includes('>연구분야</h2>') && !page.includes('연구 및 개발 분야'));
  assert.ok(!/20\d\d\s*–/.test(cards), cards.slice(0, 200));
  for (const r of research.filter((x) => x.on_intro !== false)) assert.ok(cards.includes(r.body.ko), r.id);
  assert.ok(raw(join(SITE, 'en', 'index.html')).includes('>Research areas</h2>'));
});

test('작업 중 표시는 wip 설정을 따르고 TBD 문구는 없다', () => {
  const { wip } = parse(raw('data/site.yaml'));
  for (const f of ['index.html', 'research.html', 'projects.html', 'publications.html', 'etc.html']) {
    assert.equal(raw(join(SITE, f)).includes('<span class="wip">작업 중</span></h1>'), wip, f);
    assert.equal(raw(join(SITE, 'en', f)).includes('<span class="wip">Work in progress</span></h1>'), wip, 'en/' + f);
  }
  assert.ok(!htmlFiles.some((f) => /TBD/.test(raw(f))));
});

test('연구 페이지는 명사형 항목을, 소개 페이지는 한 줄 설명을 쓴다', () => {
  const site = parse(raw('data/site.yaml'));
  for (const r of site.research.filter((x) => x.on_intro !== false)) {
    assert.equal(r.points.ko.length, r.points.en.length, r.id);
    for (const x of [...r.points.ko, r.body.ko]) assert.ok(!/(니다|다)\.?$/.test(x), `문어체 명사형으로 쓴다: ${x}`);
    for (const [l, dir] of [['ko', ''], ['en', 'en/']]) {
      for (const x of r.points[l]) {
        assert.ok(raw(join(SITE, `${dir}research.html`)).includes(`<li>${x}</li>`), x);
        assert.ok(!raw(join(SITE, `${dir}index.html`)).includes(x), x);
      }
    }
  }
});

test('OSIA 강의는 교육에 나오고 자원봉사 확인 출처 문구는 없다', () => {
  const etc = raw(join(SITE, 'etc.html'));
  const at = etc.indexOf('[OSIA]');
  const heads = [...etc.slice(0, at).matchAll(/<h[23][^>]*>([^<]*)<\/h[23]>/g)].map((m) => m[1]);
  assert.ok(at > 0 && heads.at(-1) === '교육', heads.slice(-3).join(','));
  assert.ok(!etc.includes('1365') && !raw(join(SITE, 'en', 'etc.html')).includes('1365'));
});

test('MPC5.5 과제에 발주처 LG전자와 OEM 다임러가 표시된다', () => {
  const page = raw(join(SITE, 'projects.html'));
  const item = page.slice(page.indexOf('<li id="proj-mpc55-adas"'), page.indexOf('</li>', page.indexOf('<li id="proj-mpc55-adas"') + 2000));
  assert.ok(item.includes('발주처 LG전자, OEM 다임러'), 'meta');
  assert.ok(item.includes('alt="발주처 LG전자"') && item.includes('alt="OEM 다임러"') && item.indexOf('lg.svg') < item.indexOf('daimler.svg'));
  assert.ok(!page.includes('logo-role') && !page.includes('수탁'));
  assert.ok(raw(join(SITE, 'en', 'projects.html')).includes('Client: LG Electronics, OEM: Daimler'));
});

test('프로젝트 페이지에는 과제별 세부 수행항목을 싣지 않는다', () => {
  for (const f of ['projects.html', join('en', 'projects.html')]) {
    const page = raw(join(SITE, f));
    assert.ok(!page.includes('class="points"'), f);
    assert.ok(page.includes('<li id="proj-precrash"'), f);
  }
});

test('학력에 연구실, 지도교수, 논문이 나온다', () => {
  const page = raw(join(SITE, 'index.html'));
  for (const word of ['MLV Lab', '지도교수 전문구', '학위논문: Continual Learning for Simultaneous Localization and Mapping', 'AES Lab', '지도교수 서석현', '졸업논문: 스마트 소방 헬멧']) assert.ok(page.includes(word), word);
  const en = raw(join(SITE, 'en', 'index.html'));
  assert.ok(en.includes('Advisor: Prof. Moongu Jeon') && en.includes('Thesis: Continual Learning for Simultaneous Localization and Mapping'));
});

test('소개 상단의 외부 링크는 새 창에서 열린다', () => {
  for (const f of ['index.html', join('en', 'index.html')]) {
    const page = raw(join(SITE, f));
    for (const host of ['linkedin.com', 'rememberapp.co.kr', 'orcid.org']) {
      assert.ok(new RegExp(`<a href="https://[^"]*${host.replace('.', '\.')}[^"]*" target="_blank" rel="noopener">`).test(page), `${f}: ${host}`);
    }
    assert.ok(/CV_HyeonsooJang_EN\.pdf" download>/.test(page), f);
  }
});

test('영문 페이지의 소개 자료는 영문 슬라이드를 쓴다', { skip: !DECK_PUBLIC }, () => {
  const slides = parse(raw('data/deck.yaml'));
  const en = raw(join(SITE, 'en', 'index.html'));
  assert.equal(en.split('assets/deck/en/').length - 1, slides.length);
  for (const s of slides) {
    assert.ok(s.title_en, s.file);
    assert.ok(existsSync(join('assets', 'deck', 'en', s.file)), s.file);
  }
  assert.ok(!raw(join(SITE, 'index.html')).includes('assets/deck/en/'));
  assert.ok(!en.includes('In Korean.'));
});

test('모든 페이지 메뉴에 기술노트 링크가 있고 robots.txt가 두 사이트의 sitemap을 알린다', () => {
  for (const f of htmlFiles.filter((f) => !f.endsWith('cv.html'))) assert.ok(raw(f).includes('class="notes" href="https://hsjang545.github.io/notes/"'), f);
  const robots = raw(join(SITE, 'robots.txt'));
  assert.ok(robots.includes('Sitemap: https://hsjang545.github.io/sitemap.xml'));
  assert.ok(robots.includes('Sitemap: https://hsjang545.github.io/notes/sitemap.xml'));
  const sitemap = raw(join(SITE, 'sitemap.xml'));
  assert.equal((sitemap.match(/<loc>/g) ?? []).length, 10);
  assert.ok(sitemap.includes('<loc>https://hsjang545.github.io/</loc>') && sitemap.includes('<loc>https://hsjang545.github.io/en/research.html</loc>'));
});
