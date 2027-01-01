// 상호작용: 목록 거르기, 기술노트 탭, 그림 확대. 스크립트가 없어도 모든 내용은 그대로 보인다.
const ko = document.documentElement.lang === 'ko';

// 프로젝트, 논문·특허: 연구분야로 거르기. 주소에 ?field=분야를 붙이면 그 분야만 연다.
const bar = document.querySelector('.filter');
if (bar) {
  const buttons = [...bar.querySelectorAll('button')];
  const items = [...document.querySelectorAll('[data-fields]')];
  const groups = [...document.querySelectorAll('[data-group]')];
  const status = document.querySelector('.filter-count');
  const apply = (key) => {
    for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.filter === key);
    for (const el of items) el.hidden = key !== 'all' && !el.dataset.fields.split(' ').includes(key);
    for (const g of groups) {
      const n = g.querySelectorAll('[data-fields]:not([hidden])').length;
      g.hidden = !n;
      const title = g.querySelector('h2, h3');
      title.textContent = title.textContent.replace(/\(\d+\)$/, `(${n})`);
    }
    const n = items.filter((el) => !el.hidden).length;
    status.textContent = key === 'all' ? '' : ko ? `${n}건` : `${n} ${n === 1 ? 'item' : 'items'}`;
  };
  bar.hidden = false;
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) apply(b.dataset.filter);
  });
  const wanted = new URLSearchParams(location.search).get('field');
  if (buttons.some((b) => b.dataset.filter === wanted)) apply(wanted);
}

// 연구 페이지의 기술노트: 묶음을 탭으로 고른다. 화살표 키로도 옮긴다.
for (const box of document.querySelectorAll('.note-tabs')) {
  const panels = [...box.querySelectorAll('section')];
  const list = document.createElement('div');
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', ko ? '기술노트 분야' : 'Tech note topics');
  const tabs = panels.map((p) => {
    const b = document.createElement('button');
    const h = p.querySelector('h4');
    b.type = 'button';
    b.id = `${p.id}-tab`;
    b.textContent = h.textContent;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', p.id);
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', b.id);
    h.hidden = true;
    return b;
  });
  const select = (k) => {
    tabs.forEach((b, i) => { b.setAttribute('aria-selected', i === k); b.tabIndex = i === k ? 0 : -1; });
    panels.forEach((p, i) => { p.hidden = i !== k; });
  };
  list.append(...tabs);
  box.prepend(list);
  select(0);
  list.addEventListener('click', (e) => { const k = tabs.indexOf(e.target.closest('button')); if (k >= 0) select(k); });
  list.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const k = (tabs.indexOf(document.activeElement) + step + tabs.length) % tabs.length;
    select(k);
    tabs[k].focus();
  });
}

// 연구 페이지의 사진과 그림: 누르면 크게 보여 준다.
const pictures = document.querySelectorAll('.zoomable img');
if (pictures.length) {
  const dialog = document.createElement('dialog');
  dialog.className = 'zoom';
  dialog.setAttribute('aria-label', ko ? '그림 확대' : 'Enlarged figure');
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = ko ? '닫기' : 'Close';
  const big = document.createElement('img');
  const caption = document.createElement('p');
  dialog.append(close, big, caption);
  document.body.append(dialog);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  for (const img of pictures) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'zoom-open';
    b.setAttribute('aria-label', `${img.alt}, ${ko ? '확대' : 'enlarge'}`);
    img.replaceWith(b);
    b.append(img);
    b.addEventListener('click', () => {
      big.src = img.src;
      big.alt = img.alt;
      caption.textContent = img.alt;
      dialog.showModal();
    });
  }
}
