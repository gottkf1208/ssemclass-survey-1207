/* 쌤클래스 설문 대시보드 — 자문실의 설문 대시보드만 따로 떼어 낸 정적 페이지 */
(() => {
'use strict';
const D = window.SURVEY_DATA;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STK = k => `stk/${k}.webp`;
const img = (k, cls = '') => `<img class="stk ${cls}" src="${STK(k)}" alt="" loading="lazy">`;
const pad = n => String(n).padStart(2, '0');
const UI = { tables: new Set() };

/* ---------------- survey ---------------- */
const sv = () => D.survey;
const areas = () => D.areas;
const schemaOf = no => D.survey.schema.find(x => x.no === +no);
function splitMulti(v) { return String(v || '').split(/,\s+/).map(x => x.trim()).filter(Boolean); }
function tally(no) {
  const s = schemaOf(no); const { rows } = sv();
  const cnt = new Map(); let n = 0;
  for (const r of rows) {
    const v = (r[s.i] || '').trim();
    const items = s.type === 'single' ? (v ? [v] : []) : splitMulti(v);
    if (items.length) n++;
    for (const it of items) cnt.set(it, (cnt.get(it) || 0) + 1);
  }
  let keys = [...cnt.keys()];
  if (s.order) { const ord = s.order.filter(k => cnt.has(k)); keys = ord.concat(keys.filter(k => !s.order.includes(k)).sort((a, b) => cnt.get(b) - cnt.get(a))); }
  else keys.sort((a, b) => cnt.get(b) - cnt.get(a));
  return { s, n, items: keys.map(k => ({ k, c: cnt.get(k), p: n ? Math.round((cnt.get(k) / n) * 100) : 0 })) };
}
function texts(no) { const s = schemaOf(no); return sv().rows.map(r => ({ t: (r[s.i] || '').trim(), g: r[1] || '' })).filter(x => x.t && x.t !== '없음'); }
const pctOf = (no, keys) => { const t = tally(no); const c = t.items.filter(x => keys.includes(x.k)).reduce((a, b) => a + b.c, 0); return { p: t.n ? Math.round((c / t.n) * 100) : 0, c, n: t.n }; };
const P = (no, keys) => pctOf(no, keys).p;
function kpis() {
  const rows = sv().rows.length;
  const mo = tally(2); const mar = mo.items.find(x => x.k === '3월') || { p: 0, c: 0 };
  const src = tally(5).items[0] || { k: '-', p: 0 };
  const free = pctOf(9, ['무료만 이용']);
  const paid = pctOf(14, ['1만 원 미만', '1만~1만 9,999원', '2만~2만 9,999원', '3만 원 이상']);
  const eve = pctOf(15, ['평일 저녁 19~20시 시작']);
  return [
    { v: rows, u: '명', t: '설문 응답', s: `${D.survey.period}` },
    { v: mar.p, u: '%', t: '3월에 자료가 가장 필요', s: `${mar.c}명이 3월을 골랐어요` },
    { v: src.p, u: '%', t: `자료 1순위 탐색처: ${src.k}`, s: '네이버·구글보다 동료' },
    { v: free.p, u: '%', t: '한 차시 자료는 무료만 이용', s: `${free.c}명 / ${free.n}명` },
    { v: paid.p, u: '%', t: '60분 실습 라이브엔 결제 의향', s: '1만 원 미만 ~ 3만 원 이상 합계' },
    { v: eve.p, u: '%', t: '평일 저녁 19~20시 시작 선호', s: `${eve.c}명 / ${eve.n}명` },
  ];
}
function lastAnswer() {
  const m = String(sv().rows.at(-1)?.[0] || '').match(/(\d{4})\.\s*(\d+)\.\s*(\d+)/);
  return m ? `${+m[2]}월 ${+m[3]}일` : '';
}

const SV_INS = {
  1: { 8: () => `가격(${P(8, ['가격이 부담되거나 무료 대안이 있음'])}%) 다음으로 <b>미리보기 부족·편집 불편·결제 번거로움</b>이 나왔어요. 가격 빼고는 모두 화면에서 고칠 수 있는 것들이에요.`, 18: () => `‘하루 전 + 당일’이 가장 많아요(${P(18, ['하루 전과 당일 둘 다'])}%). 한 번 알림으로는 부족해요.` },
  2: { 4: () => `‘필요한 주에 바로’(${P(4, ['필요한 주에 바로'])}%)와 ‘1주 전’(${P(4, ['1주 전'])}%)이 절반을 넘어요. 미리 받기보다 쓸 때 눈앞에 있는 걸 원해요.` },
  3: { 5: () => `자료를 가장 먼저 찾는 곳은 <b>교사 커뮤니티·연구회</b>(${P(5, ['교사 커뮤니티·연구회'])}%). 크리에이터도, 유통 채널도 여기 있어요.` },
  4: { 13: () => `<b>제목·주제가 내 고민과 맞음</b>이 ${P(13, ['제목·주제가 지금 내 고민과 맞음'])}%로 압도적이에요. 강사 인지도는 ${P(13, ['강사 인지도나 이전 강의가 좋았음'])}%.`, 14: () => `‘1만 원 미만’ ${P(14, ['1만 원 미만'])}% + ‘1만~2만 원’ ${P(14, ['1만~1만 9,999원'])}%. 60분 실습 라이브의 가격대는 2만 원 아래예요.` },
  5: { 9: () => { const hi = pctOf(9, ['5,000~9,999원', '1만 원 이상']); return `한 차시 자료는 <b>‘무료만 이용’이 ${P(9, ['무료만 이용'])}%</b>. 5천 원 이상을 고른 선생님은 ${hi.c ? `${hi.c}명(${hi.p}%)뿐이에요` : '없었어요'}.`; }, 8: () => `망설임의 ${P(8, ['가격이 부담되거나 무료 대안이 있음'])}%가 가격·무료 대안이에요. 나머지(미리보기·편집·결제)는 플랫폼이 고칠 수 있어요.` },
  6: { 11: () => `‘새 도구·수업법 실습’(${P(11, ['새 도구·수업법을 실습하기'])}%)과 ‘다음 수업에 바로 써 보기’(${P(11, ['다음 수업에 바로 써 보기'])}%)가 나란히 앞서요. 이수 목적은 ${P(11, ['전문성 개발·이수'])}%예요.`, 15: () => `평일 저녁 19~20시 시작이 ${P(15, ['평일 저녁 19~20시 시작'])}%. 주말은 거의 선택받지 못했어요.`, 16: () => `60분이 ${P(16, ['60분'])}%로 기본값이에요.` },
  7: { 17: () => `소식은 <b>커뮤니티·연구회</b>(${P(17, ['교사 커뮤니티·연구회에서 소식을 봄'])}%)와 <b>카톡·단톡방</b>(${P(17, ['카톡·단톡방으로 소식을 봄'])}%)에서 봐요. 출판사·연수 사이트는 ${P(17, ['출판사·연수 사이트·뉴스레터에서 소식을 봄'])}%.` },
};

/* ---------------- charts ---------------- */
function chartCard(no, insight) {
  const s = schemaOf(no); const tid = 'sv' + no;
  if (s.type === 'text') {
    const t = texts(no);
    return `<div class="cc"><div class="cc-h"><span class="qn">설문 ${no}</span><div><h4>${esc(s.label)}</h4><small>서술형 · ${t.length}건</small></div></div>
      ${t.length ? `<div class="quotes">${t.map(x => `<div class="quote">${esc(x.t)}<small>${esc(x.g)}</small></div>`).join('')}</div>` : `<p class="ins">아직 응답이 없어요.</p>`}</div>`;
  }
  if (s.type === 'months') {
    const t = tally(no); const map = Object.fromEntries(t.items.map(x => [x.k, x]));
    const max = Math.max(1, ...t.items.map(x => x.c));
    const table = UI.tables.has(tid);
    const cells = Array.from({ length: 12 }, (_, i) => { const k = `${i + 1}월`; const x = map[k] || { c: 0, p: 0 }; const r = x.c / max; const bg = x.c ? `rgba(249,103,66,${(0.1 + r * 0.9).toFixed(2)})` : '#F4F4F6'; return `<div class="mo" data-tip="${k}: ${x.c}명 (${x.p}%)"><div class="cell ${r > 0.55 ? 'dk' : ''}" style="background:${bg}">${x.c || ''}</div><small>${k}</small></div>`; }).join('');
    return `<div class="cc"><div class="cc-h"><span class="qn">설문 ${no}</span><div><h4>${esc(s.label)}</h4><small>복수 선택 · 응답 ${t.n}명 · 칸의 숫자는 고른 사람 수</small></div><div class="r"><button class="btn ghost xs" data-act="tbl" data-t="${tid}">${table ? '그래프' : '표'}</button></div></div>
      ${insight ? `<p class="ins">${insight}</p>` : ''}
      ${table ? tblOf(t) : `<div class="months">${cells}</div>`}</div>`;
  }
  const t = tally(no); const table = UI.tables.has(tid); const top = t.items.slice().sort((a, b) => b.c - a.c)[0];
  const auto = top ? `가장 많이 고른 답은 <b>${esc(top.k)}</b> — ${top.c}명(${top.p}%)이에요.` : '';
  return `<div class="cc"><div class="cc-h"><span class="qn">설문 ${no}</span><div><h4>${esc(s.label)}</h4><small>${s.type === 'multi' ? '복수 선택 · ' : ''}응답 ${t.n}명 · 막대는 응답자 대비 비율</small></div><div class="r"><button class="btn ghost xs" data-act="tbl" data-t="${tid}">${table ? '그래프' : '표'}</button></div></div>
    <p class="ins">${insight || auto}</p>
    ${table ? tblOf(t) : `<div class="bars">${t.items.map(x => `<div class="bar" data-tip="${esc(x.k)}: ${x.c}명 · ${x.p}%"><span class="l">${esc(x.k)}</span><span class="tr"><span class="f ${top && x.c < top.c * 0.35 ? 'lo' : ''}" style="width:${t.n ? (x.c / t.n) * 100 : 0}%"></span></span><span class="v">${x.c}명<small>${x.p}%</small></span></div>`).join('')}</div>`}
  </div>`;
}
function tblOf(t) { return `<table class="tbl" style="margin-top:12px"><thead><tr><th>답</th><th>사람 수</th><th>비율(응답자 대비)</th></tr></thead><tbody>${t.items.map(x => `<tr><td style="font-weight:600;white-space:normal">${esc(x.k)}</td><td>${x.c}명</td><td>${x.p}%</td></tr>`).join('')}</tbody></table>`; }

/* ---------------- views ---------------- */
function surveyView(cur) {
  const A = areas(); const SV = D.survey; const LM = SV.linkmap;
  const side = `<aside class="side scroll" data-keep="svside">
    <div class="prof">${img('s2_14')}<div><b>설문 × 자문</b><small>${esc(SV.who)}<br>${esc(SV.period)} · ${sv().rows.length}명</small></div></div>
    <div class="nl"><a href="#/" class="${!cur ? 'on' : ''}">${img('s1_12')}<span class="t">한눈에 보기<small>핵심 숫자 6개 · 학년 · 필요한 달</small></span></a></div>
    <h4>자문 영역과 연결</h4>
    <div class="nl">${A.map(a => `<a href="#/${a.id}" class="${+cur === a.id ? 'on' : ''}"><span class="num">${pad(a.id)}</span><span class="t">${esc(a.short)}<small>설문 ${LM[a.id].qs.join('·')}번</small></span></a>`).join('')}</div>
    <h4>원자료</h4>
    <div class="nl"><a href="#/raw" class="${cur === 'raw' ? 'on' : ''}">${img('s3_42')}<span class="t">응답 표<small>${sv().rows.length}행 · 이름 없는 익명 응답</small></span></a>
    <a href="#/map" class="${cur === 'map' ? 'on' : ''}">${img('s2_41')}<span class="t">자문 문항 ↔ 설문 문항<small>연결표</small></span></a></div>
  </aside>`;
  let main = '';
  if (!cur) {
    main = `<div class="pane-in"><span class="eyebrow">${esc(SV.title)}</span>
      <div class="ph" style="margin-top:6px">${img('s2_14')}<h2>숫자로 먼저 보는 현장</h2></div>
      <p class="lead">쿼카연구회 선생님 ${sv().rows.length}명이 답했어요. AI·수업 연구에 관심이 많은 초등 선생님 중심이라 일반화에는 주의가 필요하지만, 방향은 꽤 선명해요.</p>
      <div class="kgrid">${kpis().map(k => `<div class="kt"><b>${k.v}<em>${k.u}</em></b><span>${esc(k.t)}</span><small>${esc(k.s)}</small></div>`).join('')}</div>
      ${chartCard(2, '3월이 압도적이고, 12월·7월이 그다음이에요. 큰 파도 두 번(2~3월, 12월)과 작은 파도 세 번(4·7·9월)으로 보면 편해요.')}
      ${chartCard(1)}
      <div class="mapnote">${img('s3_63')}<div>자료에는 지갑을 닫고(한 차시 ‘무료만’ ${pctOf(9, ['무료만 이용']).p}%), 실습 라이브에는 지갑을 열어요(60분 결제 의향 ${kpis()[4].v}%). 이 차이가 이번 자문의 가장 중요한 숫자예요.</div></div>
    </div>`;
  } else if (cur === 'raw') {
    const { header, rows } = sv();
    main = `<div class="pane-in" style="max-width:none"><span class="eyebrow">응답 원자료</span><div class="ph" style="margin-top:6px">${img('s3_42')}<h2>응답 표</h2></div>
      <p class="lead">이름·연락처 없이 받은 익명 응답이에요. 가로로 밀어서 볼 수 있어요.</p>
      <div class="raw" style="margin-top:12px"><table><thead><tr>${header.map((h, i) => `<th>${i ? esc((schemaOf(i) || {}).label || h) : '응답 시각'}</th>`).join('')}</tr></thead><tbody>${rows.map(rw => `<tr>${rw.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  } else if (cur === 'map') {
    main = `<div class="pane-in"><span class="eyebrow">연결표</span><div class="ph" style="margin-top:6px">${img('s2_41')}<h2>자문 문항 ↔ 설문 문항</h2></div>
      <p class="lead">자문 요청서의 질문을 선생님들께 그대로 물을 수 있게 설문을 만들었어요. 어느 설문 문항이 어느 자문 영역의 근거인지 정리했어요.</p>
      <table class="tbl" style="margin-top:14px"><thead><tr><th>자문 영역</th><th>연결 설문 문항</th><th>보는 법</th></tr></thead><tbody>
      ${A.map(a => `<tr><td><a href="#/${a.id}">${pad(a.id)} ${esc(a.short)}</a></td><td style="font-weight:500;white-space:normal">${LM[a.id].qs.map(q => `<span class="chip line" style="margin:2px">${q}. ${esc(schemaOf(q).label)}</span>`).join('')}</td><td style="font-weight:500;white-space:normal">${esc(LM[a.id].note)}</td></tr>`).join('')}
      </tbody></table></div>`;
  } else {
    const a = A.find(x => x.id === +cur);
    if (!a) { location.replace('#/'); return ''; }
    const ins = SV_INS[a.id] || {};
    main = `<div class="pane-in" style="--a:${a.color}"><span class="eyebrow">자문 영역 ${pad(a.id)}와 연결된 설문</span>
      <div class="ph" style="margin-top:6px">${img(a.icon)}<h2>${esc(a.title)}</h2></div>
      <div class="mapnote">${img('s3_63')}<div>${esc(LM[a.id].note)}</div></div>
      ${LM[a.id].qs.map(q => chartCard(q, ins[q] ? ins[q]() : '')).join('')}
    </div>`;
  }
  return `<div class="split">${side}<section class="pane scroll" data-keep="sv-${cur || 0}">${main}</section></div>`;
}
function header() {
  const last = lastAnswer();
  return `<header class="hd">
    <div class="hd-top"><div class="wrap">
      <a class="brand" href="#/"><b>쌤클래스<em>설문 대시보드</em></b><small>${esc(D.survey.title)}</small></a>
      <div class="hd-r"><span class="asof">응답 ${sv().rows.length}명${last ? ` · ${last} 응답까지` : ''}</span></div>
    </div></div>
  </header>`;
}

/* ---------------- router & render ---------------- */
function route() {
  const h = (location.hash || '#/').replace(/^#\/?/, '').split('/').filter(Boolean);
  if (h[0] === 'survey') h.shift();
  return h[0] || '';
}
function render(keepScroll) {
  const sc = {};
  if (keepScroll) $$('[data-keep]').forEach(el => (sc[el.dataset.keep] = el.scrollTop));
  const cur = route();
  $('#app').innerHTML = header() + `<main class="view">${surveyView(cur)}</main>`;
  $$('[data-keep]').forEach(el => { if (sc[el.dataset.keep] != null) el.scrollTop = sc[el.dataset.keep]; });
  document.title = cur === 'raw' ? '응답 표 · 쌤클래스 설문 대시보드' : cur === 'map' ? '연결표 · 쌤클래스 설문 대시보드' : cur ? `${(areas().find(a => a.id === +cur) || {}).short || ''} · 쌤클래스 설문 대시보드` : '쌤클래스 설문 대시보드';
}
window.addEventListener('hashchange', () => render());
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-act="tbl"]');
  if (!el) return;
  const t = el.dataset.t; UI.tables.has(t) ? UI.tables.delete(t) : UI.tables.add(t); render(true);
});
// tooltip
const tip = $('#tip');
document.addEventListener('mousemove', e => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (!t) { tip.hidden = true; return; }
  tip.textContent = t.dataset.tip; tip.hidden = false;
  const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8); tip.style.left = x + 'px'; tip.style.top = (e.clientY + 16) + 'px';
});

render();
})();
