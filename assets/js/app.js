/* =========================================================
   SALON DE LUMI — app.js
   - 실시간 시술 견적 · 소요시간 계산기
   - 룩북 필터 · 룩 상세 모달
   - 디자이너 슬롯 · 원클릭 예약 문의서
   - 원장님 모드 체험 (localStorage)
   ========================================================= */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const won = (n) => Math.round(n).toLocaleString('ko-KR');

  /* ---------------- data ---------------- */
  const LENGTHS = {
    short:  { label: '숏', add: 0 },
    bob:    { label: '단발', add: 10000 },
    medium: { label: '미디엄', add: 20000 },
    long:   { label: '롱', add: 35000 }
  };

  const SERVICES = {
    cut:     { name: '컷', price: 60000, time: 40, addFactor: 0 },
    perm:    { name: '디자인 펌', price: 220000, time: 150, addFactor: 1 },
    color:   { name: '컬러 / 염색', price: 190000, time: 100, addFactor: 1 },
    clinic:  { name: '두피·모발 클리닉', price: 90000, time: 30, addFactor: 0.5 },
    styling: { name: '스타일링', price: 45000, time: 30, addFactor: 0 }
  };

  const DESIGNERS = [
    { id: 'seoyun', name: '한서윤', rank: '원장', mult: 1.5,  slots: ['11:00', '14:00', '16:30'] },
    { id: 'doa',    name: '김도아', rank: '실장', mult: 1.25, slots: ['10:30', '15:00'] },
    { id: 'seo',    name: '이서',   rank: '디자이너', mult: 1.0, slots: ['12:00', '17:00'] },
    { id: 'yujin',  name: '박유진', rank: '디자이너', mult: 1.0, slots: ['13:00', '16:00'] }
  ];

  const LOOKS = {
    curl: {
      cat: 'Permanent', title: '시그니처 레이어드 C컬', img: 'look-curl', alt: '레이어드 C컬 스타일',
      desc: '정수리 볼륨은 살리고 끝선만 안쪽으로 말아, 자라도 어색하지 않은 레이어드 컷. 손질은 드라이 두 번이면 충분합니다.',
      specs: [['추천 모질', '중간 ~ 굵은 모발'], ['유지 기간', '8 ~ 10주'], ['소요 시간', '약 3시간'], ['시술 구성', '컷 + 디자인 펌']],
      from: '펌 220,000원~', length: 'medium', services: ['cut', 'perm']
    },
    wave: {
      cat: 'Perm · Color', title: '글로시 웨이브 발레야', img: 'look-perm', alt: '글로시 웨이브 펌과 발레야 컬러',
      desc: '결을 살린 굵은 웨이브에 허니·애쉬 톤을 얹었습니다. 빛의 방향에 따라 다른 결을 보여주는 시그니처 룩입니다.',
      specs: [['추천 모질', '숱 많은 모발'], ['유지 기간', '10 ~ 12주'], ['소요 시간', '약 4시간'], ['시술 구성', '디자인 펌 + 컬러']],
      from: '펌 + 컬러 410,000원~', length: 'long', services: ['perm', 'color']
    },
    bob: {
      cat: 'Cut', title: '클래식 블런트 밥', img: 'look-bob', alt: '블런트 단발 커트',
      desc: '턱선에 정확히 맞춘 블런트 커트. 숱을 정돈해 머리를 묶어도 라인이 무너지지 않고, 자라도 형태가 오래 남습니다.',
      specs: [['추천 모질', '곧은 모발'], ['유지 기간', '6 ~ 8주'], ['소요 시간', '50분'], ['시술 구성', '컷 + 드라이']],
      from: '컷 60,000원', length: 'short', services: ['cut', 'styling']
    },
    ash: {
      cat: 'Color', title: '애쉬 브라운 톤 다운', img: 'look-color', alt: '애쉬 브라운 발레야 컬러',
      desc: '붉은 기를 지운 애쉬 브라운. 뿌리 염색을 최소화하는 발레야 방식으로 자라도 이질감이 적습니다.',
      specs: [['추천 피부톤', '밝은 톤 · 쿨톤'], ['유지 기간', '6 ~ 8주'], ['뿌리 보수', '4주'], ['소요 시간', '약 1시간 40분']],
      from: '컬러 190,000원~', length: 'long', services: ['color', 'clinic']
    },
    spa: {
      cat: 'Care', title: '두피 리추얼 스파', img: 'spa', alt: '두피 스파 케어',
      desc: '두피 스케일링과 아로마 마사지, 모발 수분 팩을 한 번에. 시술 후 3일은 두피가 가장 편안한 상태로 유지됩니다.',
      specs: [['추천 두피', '민감 · 지성 두피'], ['소요 시간', '30분'], ['효과', '즉시 · 진정'], ['시술 구성', '두피·모발 클리닉']],
      from: '클리닉 90,000원', length: 'medium', services: ['clinic']
    },
    dry: {
      cat: 'Cut · Styling', title: '에어리 레이어드 드라이', img: 'styling', alt: '드라이와 아이론으로 마무리한 레이어드 스타일',
      desc: '컷 라인을 살린 드라이와 아이론 스타일링. 촬영·모임 전 한 시간이면 충분하고, 다음 날 아침 손질이 가장 편한 스타일입니다.',
      specs: [['추천 모질', '모든 모발'], ['유지 기간', '1일'], ['소요 시간', '40분'], ['시술 구성', '스타일링 + 컷']],
      from: '스타일링 45,000원', length: 'medium', services: ['cut', 'styling']
    }
  };

  const STORE = {
    owner: 'lumi.owner',
    banner: 'lumi.banner',
    discount: 'lumi.discount',
    slots: 'lumi.slots'
  };

  const DEFAULT_BANNER = '12월 신규 고객 첫 방문 20% · 지명 예약 시 스타일링 포함';

  const state = {
    length: 'medium',
    services: new Set(['cut', 'perm']),
    designer: 'seoyun',
    discount: true,
    banner: DEFAULT_BANNER,
    owner: false,
    slots: {}
  };

  /* ---------------- storage ---------------- */
  const safeGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const safeDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* noop */ } };

  function defaultSlots() {
    const map = {};
    DESIGNERS.forEach((d) => {
      map[d.id] = {};
      d.slots.forEach((t) => { map[d.id][t] = 'open'; });
    });
    return map;
  }

  function loadState() {
    state.slots = defaultSlots();
    const owner = safeGet(STORE.owner);
    state.owner = owner === '1';
    const banner = safeGet(STORE.banner);
    if (banner !== null) state.banner = banner;
    const disc = safeGet(STORE.discount);
    if (disc !== null) state.discount = disc === '1';
    const slots = safeGet(STORE.slots);
    if (slots) {
      try {
        const parsed = JSON.parse(slots);
        DESIGNERS.forEach((d) => {
          if (!parsed[d.id]) return;
          d.slots.forEach((t) => {
            if (parsed[d.id][t] === 'closed' || parsed[d.id][t] === 'open') state.slots[d.id][t] = parsed[d.id][t];
          });
        });
      } catch (e) { /* ignore corrupt value */ }
    }
  }
  function saveSlots() { safeSet(STORE.slots, JSON.stringify(state.slots)); }

  /* ---------------- helpers ---------------- */
  const designerOf = (id) => DESIGNERS.find((d) => d.id === id) || DESIGNERS[0];
  const isOpen = (id, time) => !state.slots[id] || state.slots[id][time] !== 'closed';
  const openSlots = (id) => designerOf(id).slots.filter((t) => isOpen(id, t));
  const fmtDur = (min) => {
    if (min <= 0) return '0분';
    const h = Math.floor(min / 60), m = min % 60;
    return h ? (m ? h + '시간 ' + m + '분' : h + '시간') : m + '분';
  };
  const pad2 = (n) => String(n).padStart(2, '0');

  function addMinutes(time, min) {
    if (!time) return '';
    const parts = time.split(':');
    let total = Number(parts[0]) * 60 + Number(parts[1]) + min;
    const nextDay = total >= 1440;
    total = ((total % 1440) + 1440) % 1440;
    return (nextDay ? '다음 날 ' : '') + pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
  }

  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('is-show'), 2400);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (err) {
        return false;
      }
    }
  }

  /* ---------------- estimate ---------------- */
  function compute() {
    const length = LENGTHS[state.length] || LENGTHS.medium;
    const items = [];
    let base = 0, minutes = 0;
    Array.from(state.services).forEach((key) => {
      const s = SERVICES[key];
      if (!s) return;
      const lengthAdd = Math.round((length.add * s.addFactor) / 1000) * 1000;
      const amount = s.price + lengthAdd;
      base += amount;
      minutes += s.time;
      items.push({ key, s, lengthAdd, amount });
    });
    const count = items.length;
    if (count > 1) minutes -= 15 * (count - 1);
    minutes = Math.max(0, minutes);

    const d = designerOf(state.designer);
    const adjusted = Math.round((base * d.mult) / 1000) * 1000;
    const surcharge = adjusted - base;
    const discount = state.discount ? Math.round((adjusted * 0.2) / 1000) * 1000 : 0;
    const total = Math.max(0, adjusted - discount);

    return { length, items, count, base, adjusted, surcharge, discount, total, minutes, designer: d };
  }

  function renderCalc() {
    const r = compute();
    const rows = $('#sumRows');
    const adj = $('#sumAdjust');

    if (!r.count) {
      rows.innerHTML = '<li class="is-empty">기장과 시술을 선택하면 예상 견적이 계산됩니다.</li>';
      adj.innerHTML = '';
    } else {
      rows.innerHTML = r.items.map((it) => {
        const tag = it.s.addFactor > 0 && r.length.add
          ? '<small>' + r.length.label + ' 기장 +' + won(it.lengthAdd) + '</small>'
          : '';
        return '<li><span>' + it.s.name + tag + '</span><b>' + won(it.amount) + '원</b></li>';
      }).join('');

      let extra = '';
      if (r.surcharge > 0) {
        extra += '<div class="adj"><span>디자이너 할증 · ' + r.designer.rank + ' ×' + r.designer.mult + '</span><b>+' + won(r.surcharge) + '원</b></div>';
      }
      if (r.discount > 0) {
        extra += '<div class="adj is-discount"><span>첫 방문 20% 할인</span><b>−' + won(r.discount) + '원</b></div>';
      }
      adj.innerHTML = extra;
    }

    $('#sumTotal').innerHTML = won(r.total) + '<span>원</span>';
    $('#sumTime').innerHTML = r.minutes
      ? (() => {
          const h = Math.floor(r.minutes / 60), m = r.minutes % 60;
          return (h ? h + '<span>시간</span> ' : '') + (m ? m + '<span>분</span>' : (h ? '' : '0<span>분</span>'));
        })()
      : '0<span>분</span>';

    const time = $('#rsvTime').value;
    const note = $('#sumTimeNote');
    if (!note) return;
    if (r.minutes && time && isOpen(state.designer, time)) {
      note.textContent = time + ' 시작 시 ' + addMinutes(time, r.minutes) + ' 종료';
    } else if (r.count > 1) {
      note.textContent = '동시 진행 ' + (15 * (r.count - 1)) + '분 절감';
    } else {
      note.textContent = '';
    }
  }

  /* ---------------- booking ---------------- */
  function designerLabel(id) {
    const d = designerOf(id);
    return d.name + ' ' + d.rank;
  }

  function populateDesignerSelect() {
    const sel = $('#rsvDesigner');
    if (!sel) return;
    sel.innerHTML = DESIGNERS.map((d) => '<option value="' + d.id + '">' + d.name + ' ' + d.rank + '</option>').join('');
    sel.value = state.designer;
  }

  function populateTimes() {
    const sel = $('#rsvTime');
    if (!sel) return;
    const d = designerOf(state.designer);
    const current = sel.value;
    let html = '<option value="">시간 선택</option>';
    d.slots.forEach((t) => {
      if (isOpen(state.designer, t)) {
        html += '<option value="' + t + '">' + t + '</option>';
      } else {
        html += '<option value="' + t + '" disabled>' + t + ' · 마감</option>';
      }
    });
    sel.innerHTML = html;
    if (current && isOpen(state.designer, current)) sel.value = current;
    else sel.value = '';
  }

  function formatDate(value) {
    if (!value) return '날짜 미정';
    const p = value.split('-');
    if (p.length !== 3) return value;
    const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return Number(p[1]) + '월 ' + Number(p[2]) + '일 (' + days[d.getDay()] + ')';
  }

  function kstToday() {
    let t = new Date();
    try { t = new Date(t.toLocaleString('en-US', { timeZone: 'Asia/Seoul' })); } catch (e) { /* local */ }
    t.setHours(0, 0, 0, 0);
    return t;
  }

  function isoDate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function populateDates() {
    const sel = $('#rsvDate');
    if (!sel) return;
    const base = kstToday();
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    let html = '';
    for (let i = 0; i < 45; i += 1) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      const monthDay = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + days[d.getDay()] + ')';
      const closed = d.getDay() === 1;
      const label = (i === 0 ? '오늘 · ' : '') + monthDay + (closed ? ' · 휴무' : '');
      html += '<option value="' + isoDate(d) + '"' + (closed ? ' disabled' : '') + '>' + label + '</option>';
    }
    sel.innerHTML = html;
    let pick = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
    if (pick.getDay() === 1) pick = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 2);
    sel.value = isoDate(pick);
  }

  function ticketText() {
    const r = compute();
    if (!r.count) return '왼쪽에서 기장과 시술을 고르면 예약 문의서가 완성됩니다.';

    const time = $('#rsvTime').value;
    const date = $('#rsvDate').value;
    const name = $('#rsvName').value.trim();
    const phone = $('#rsvPhone').value.trim();
    const note = $('#rsvNote').value.trim();

    const lines = [];
    lines.push('[살롱 드 루미 · 예약 문의]');
    lines.push('');
    lines.push('· 희망 일시 : ' + formatDate(date) + (time ? ' ' + time : ' (시간 미정)'));
    lines.push('· 디자이너 : ' + designerLabel(state.designer));
    lines.push('· 기장 : ' + r.length.label);
    lines.push('· 시술 : ' + r.items.map((i) => i.s.name).join(' · '));
    lines.push('· 예상 금액 : ' + won(r.total) + '원' + (r.discount ? ' (첫 방문 20% 할인 적용)' : ''));
    lines.push('· 예상 소요 : ' + fmtDur(r.minutes));
    lines.push('· 성함 : ' + (name || '—'));
    if (phone) lines.push('· 연락처 : ' + phone);
    if (note) lines.push('· 요청 : ' + note.replace(/\n+/g, ' / '));
    lines.push('');
    lines.push('확인 후 회신 부탁드립니다. 감사합니다.');
    return lines.join('\n');
  }

  function renderTicket() {
    const el = $('#ticketBody');
    if (!el) return;
    el.textContent = ticketText();
    const fd = $('#formDiscountState');
    if (fd) fd.textContent = state.discount ? '적용 중' : '미적용';
  }

  /* ---------------- artists / slots ---------------- */
  function renderArtists() {
    DESIGNERS.forEach((d) => {
      const box = $('[data-slots="' + d.id + '"]');
      if (!box) return;
      const anyOpen = d.slots.some((t) => isOpen(d.id, t));
      box.innerHTML = '<span class="slots-cap">' + (anyOpen ? '오늘 예약 가능' : '오늘 예약 마감') + '</span>' + d.slots.map((t) => {
        const open = isOpen(d.id, t);
        return '<button type="button" class="slot' + (open ? '' : ' is-closed') +
          '" data-designer="' + d.id + '" data-time="' + t + '"' +
          ' aria-label="' + d.name + ' ' + t + (open ? ' 예약 문의' : ' 마감') + '"' +
          ' title="' + (state.owner ? '눌러서 여유 / 마감 전환' : t + '로 예약 문의') + '">' +
          '<i aria-hidden="true"></i>' + t + '</button>';
      }).join('');
      const card = $('.artist[data-designer="' + d.id + '"]');
      if (card) card.classList.toggle('is-soldout', d.slots.every((t) => !isOpen(d.id, t)));
    });
    if ($('#artistNote')) {
      $('#artistNote').textContent = state.owner
        ? '* 원장님 모드: 시간을 누르면 예약 가능(여유)과 마감이 바뀌고, 예약 문의서에도 바로 반영됩니다.'
        : '* 슬롯은 오늘 기준입니다. 시간을 누르면 그 디자이너·시간으로 예약 문의가 시작됩니다.';
    }
  }

  /* ---------------- promotion ---------------- */
  function renderPromo() {
    const bar = $('#promoBar');
    const text = $('#promoText');
    const val = state.banner.trim();
    if (!bar) return;
    if (val) {
      text.textContent = val;
      bar.hidden = false;
    } else {
      bar.hidden = true;
    }
    if ($('#bannerInput') && document.activeElement !== $('#bannerInput')) {
      $('#bannerInput').value = state.banner;
    }
    const sw = $('#discountToggle');
    if (sw) sw.checked = state.discount;
  }

  /* ---------------- owner mode ---------------- */
  function syncOwnerHeight() {
    const bar = $('#ownerBar');
    if (!bar) return;
    if (state.owner) {
      document.body.style.setProperty('--obh', bar.offsetHeight + 'px');
    } else {
      document.body.style.removeProperty('--obh');
    }
  }

  function setOwner(on) {
    state.owner = on;
    document.body.classList.toggle('owner-on', on);
    $('#ownerBar').hidden = !on;
    $('#ownerFab').setAttribute('aria-pressed', String(on));
    safeSet(STORE.owner, on ? '1' : '0');
    renderArtists();
    renderPromo();
    syncOwnerHeight();
    if (on) {
      toast('원장님 모드 — 슬롯·배너·할인을 직접 바꿔보세요');
    }
  }

  function resetOwner() {
    safeDel(STORE.banner);
    safeDel(STORE.discount);
    safeDel(STORE.slots);
    state.banner = DEFAULT_BANNER;
    state.discount = true;
    state.slots = defaultSlots();
    renderPromo();
    renderCalc();
    renderArtists();
    populateTimes();
    renderTicket();
    toast('처음 상태로 되돌렸습니다');
  }

  /* ---------------- lookbook ---------------- */
  function renderLooks(filter) {
    const cards = $$('.look');
    let n = 0;
    cards.forEach((card) => {
      const cats = (card.dataset.cat || '').split(' ');
      const show = filter === 'all' || cats.indexOf(filter) >= 0;
      card.classList.toggle('is-hide', !show);
      if (show) n += 1;
    });
    $('#lookCount').textContent = n + '개의 룩';
  }

  function openLook(key) {
    const look = LOOKS[key];
    if (!look) return;
    const modal = $('#lookModal');
    $('#modalImg').innerHTML = '<picture><source srcset="assets/img/' + look.img + '.webp" type="image/webp">' +
      '<img src="assets/img/' + look.img + '.jpg" alt="' + look.alt + '"></picture>';
    $('#modalCat').textContent = look.cat;
    $('#lookTitle').textContent = look.title;
    $('#modalDesc').textContent = look.desc;
    $('#modalSpecs').innerHTML = look.specs.map((s) => '<div><dt>' + s[0] + '</dt><dd>' + s[1] + '</dd></div>').join('');
    modal.dataset.look = key;
    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
  }

  function applyLookToCalc(key) {
    const look = LOOKS[key];
    if (!look) return;
    state.length = look.length;
    state.services = new Set(look.services);
    syncCalcInputs();
    renderCalc();
    renderTicket();
    const modal = $('#lookModal');
    if (modal.open) modal.close();
    toast('“' + look.title + '” 구성으로 견적을 준비했습니다');
    document.getElementById('estimate').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- form sync ---------------- */
  function syncCalcInputs() {
    const l = $('input[name="length"][value="' + state.length + '"]');
    if (l) l.checked = true;
    $$('input[name="service"]').forEach((cb) => { cb.checked = state.services.has(cb.value); });
    const d = $('input[name="designer"][value="' + state.designer + '"]');
    if (d) d.checked = true;
  }

  function selectDesigner(id, opts) {
    state.designer = id;
    const d = $('input[name="designer"][value="' + id + '"]');
    if (d) d.checked = true;
    const sel = $('#rsvDesigner');
    if (sel) sel.value = id;
    populateTimes();
    renderCalc();
    renderTicket();
    if (opts && opts.scroll) {
      document.getElementById('reserve').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ---------------- live open state ---------------- */
  function renderOpenState() {
    const el = $('#openState');
    if (!el) return;
    const now = new Date();
    let kst;
    try {
      kst = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
    } catch (e) {
      kst = now;
    }
    const day = kst.getDay();
    const minutes = kst.getHours() * 60 + kst.getMinutes();
    const HOURS = { 0: [600, 1080], 1: null, 2: [600, 1200], 3: [600, 1200], 4: [600, 1200], 5: [600, 1200], 6: [600, 1140] };
    const today = HOURS[day];
    if (!today) {
      el.dataset.state = 'closed';
      el.textContent = '월요일 휴무';
    } else if (minutes >= today[0] && minutes < today[1]) {
      el.dataset.state = 'open';
      el.textContent = '영업 중 · ' + pad2(Math.floor(today[1] / 60)) + ':' + pad2(today[1] % 60) + ' 종료';
    } else {
      el.dataset.state = 'closed';
      el.textContent = minutes < today[0] ? '오늘 ' + pad2(Math.floor(today[0] / 60)) + ':00 오픈' : '오늘 영업 종료';
    }
  }

  /* ---------------- init ---------------- */
  function init() {
    loadState();

    // date options = next 45 days (KST)
    populateDates();

    populateDesignerSelect();
    syncCalcInputs();
    populateTimes();

    // ticket number
    const no = $('#ticketNo');
    if (no) no.textContent = String(1000 + (new Date().getDate() * 7 + 11));

    renderPromo();
    renderCalc();
    renderArtists();
    renderTicket();
    renderOpenState();
    setInterval(renderOpenState, 60000);

    if (state.owner) setOwner(true);

    /* --- calculator events --- */
    $('#calcForm').addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'length') {
        state.length = t.value;
      } else if (t.name === 'service') {
        if (t.checked) state.services.add(t.value);
        else state.services.delete(t.value);
      } else if (t.name === 'designer') {
        state.designer = t.value;
        const sel = $('#rsvDesigner');
        if (sel) sel.value = t.value;
        populateTimes();
      }
      renderCalc();
      renderTicket();
    });

    /* --- booking events --- */
    $('#rsvDesigner').addEventListener('change', (e) => {
      selectDesigner(e.target.value);
    });
    $('#rsvTime').addEventListener('change', () => {
      renderCalc();
      renderTicket();
    });
    ['#rsvDate', '#rsvName', '#rsvPhone', '#rsvNote'].forEach((sel) => {
      const el = $(sel);
      if (!el) return;
      el.addEventListener('input', renderTicket);
      el.addEventListener('change', renderTicket);
    });
    /* --- ticket actions --- */
    $('#copyBtn').addEventListener('click', async () => {
      const ok = await copyText($('#ticketBody').textContent);
      toast(ok ? '예약 문의서를 복사했습니다' : '복사가 되지 않았습니다. 문의서를 직접 선택해 주세요');
    });
    $('#resetBtn').addEventListener('click', () => {
      $('#rsvName').value = '';
      $('#rsvPhone').value = '';
      $('#rsvNote').value = '';
      $('#rsvTime').value = '';
      populateDates();
      renderCalc();
      renderTicket();
      toast('예약 문의서를 비웠습니다');
    });

    $('#copyAddr').addEventListener('click', async () => {
      const ok = await copyText('서울 강남구 도산대로51길 12, 2층');
      toast(ok ? '주소를 복사했습니다' : '복사가 되지 않았습니다');
    });

    /* --- lookbook --- */
    $('#lookTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.tab');
      if (!tab) return;
      $$('.tab').forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', String(on));
      });
      renderLooks(tab.dataset.filter);
    });
    $('#lookGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.look-btn');
      if (btn) openLook(btn.dataset.look);
    });
    $('#modalClose').addEventListener('click', () => $('#lookModal').close());
    $('#lookModal').addEventListener('click', (e) => {
      if (e.target === $('#lookModal')) $('#lookModal').close();
    });
    $('#modalQuote').addEventListener('click', () => applyLookToCalc($('#lookModal').dataset.look));
    $('#modalReserve').addEventListener('click', () => {
      $('#lookModal').close();
      document.getElementById('reserve').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    /* --- artists / slots --- */
    $('#artistGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.slot');
      if (!btn) return;
      const id = btn.dataset.designer;
      const time = btn.dataset.time;
      if (state.owner) {
        state.slots[id][time] = isOpen(id, time) ? 'closed' : 'open';
        saveSlots();
        renderArtists();
        if (state.designer === id) populateTimes();
        renderCalc();
        renderTicket();
        toast(designerOf(id).name + ' · ' + time + (isOpen(id, time) ? ' 예약 가능' : ' 마감 처리'));
      } else {
        const open = isOpen(id, time);
        selectDesigner(id);
        if (open) {
          const sel = $('#rsvTime');
          sel.value = time;
          renderCalc();
          renderTicket();
        }
        toast(designerOf(id).name + ' · ' + time + (open ? '로 예약 문의를 준비했습니다' : '은 마감입니다'));
        document.getElementById('reserve').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    /* --- owner mode --- */
    $('#ownerFab').addEventListener('click', () => setOwner(!state.owner));
    $('#ownerExit').addEventListener('click', () => setOwner(false));
    $('#ownerReset').addEventListener('click', resetOwner);
    $('#bannerInput').addEventListener('input', (e) => {
      state.banner = e.target.value;
      safeSet(STORE.banner, state.banner);
      renderPromo();
    });
    $('#discountToggle').addEventListener('change', (e) => {
      state.discount = e.target.checked;
      safeSet(STORE.discount, state.discount ? '1' : '0');
      renderCalc();
      renderTicket();
      toast(state.discount ? '첫 방문 20% 할인을 켰습니다' : '첫 방문 할인을 껐습니다');
    });

    /* --- header / nav --- */
    const head = $('#siteHead');
    const onScroll = () => head.classList.toggle('is-stuck', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const burger = $('#burger');
    const nav = $('#nav');
    burger.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        nav.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });

    /* --- active nav --- */
    const links = $$('.nav a');
    const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
    if ('IntersectionObserver' in window && sections.length) {
      const navObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id));
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      sections.forEach((s) => navObs.observe(s));
    }

    /* --- reveal --- */
    const reveals = $$('.reveal');
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries, o) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            o.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      reveals.forEach((el) => obs.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add('in'));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
