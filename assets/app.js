(function () {
  'use strict';

  var DATA = window.__DATA__ || { programs: [], categories: {}, reqs: {}, stay: {} };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var fmtMoney = function (n) {
    return '$' + Math.round(n).toLocaleString('ru-RU').replace(/\u00A0/g, ' ');
  };
  var yearWord = function (n) {
    var a = Math.abs(n) % 100, b = n % 10, w = 'лет';
    if (a < 11 || a > 14) { if (b === 1) w = 'год'; else if (b >= 2 && b <= 4) w = 'года'; }
    return n + ' ' + w;
  };

  function toast(msg) {
    var box = $('#toasts');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }

  // ---------- Theme & menu ----------
  function initChrome() {
    var btn = $('#theme-btn');
    if (btn) {
      btn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', cur);
        try { localStorage.setItem('portal-theme', cur); } catch (e) {}
      });
    }
    var burger = $('#burger'), nav = $('#nav');
    if (burger && nav) {
      burger.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      $$('a', nav).forEach(function (a) {
        a.addEventListener('click', function () { nav.classList.remove('is-open'); });
      });
    }
    var exBurger = $('#ex-burger'), exMmenu = $('#ex-mmenu');
    if (exBurger && exMmenu && !exBurger.getAttribute('data-bound')) {
      exBurger.setAttribute('data-bound', '1');
      exBurger.addEventListener('click', function () {
        var open = exMmenu.hasAttribute('hidden');
        if (open) { exMmenu.removeAttribute('hidden'); exMmenu.classList.add('is-open'); }
        else { exMmenu.setAttribute('hidden', ''); exMmenu.classList.remove('is-open'); }
        exBurger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      $$('a', exMmenu).forEach(function (a) {
        a.addEventListener('click', function () { exMmenu.setAttribute('hidden', ''); exMmenu.classList.remove('is-open'); exBurger.setAttribute('aria-expanded', 'false'); });
      });
      document.addEventListener('click', function (e) {
        if (!exMmenu.hasAttribute('hidden') && !e.target.closest('#ex-mmenu') && !e.target.closest('#ex-burger')) {
          exMmenu.setAttribute('hidden', ''); exMmenu.classList.remove('is-open'); exBurger.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  // ---------- Top rating list ----------
  function initRank() {
    var list = $('#rank-list');
    if (!list) return;
    var rows = $$('.rank-row', list);
    var chips = $$('[data-rank-cat]');
    var toggle = $('#rank-toggle');
    var LIMIT = 10;
    var cat = 'all', expanded = false;

    function apply() {
      var shown = 0, total = 0;
      rows.forEach(function (r) {
        var ok = cat === 'all' || r.getAttribute('data-cat') === cat;
        if (ok) {
          total++;
          r.hidden = !(expanded || shown < LIMIT);
          shown++;
        } else {
          r.hidden = true;
        }
      });
      if (toggle) {
        toggle.hidden = total <= LIMIT;
        toggle.textContent = expanded ? 'Свернуть рейтинг' : 'Показать весь рейтинг — ' + total + ' программ';
      }
    }
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        chips.forEach(function (x) { x.classList.remove('is-active'); });
        ch.classList.add('is-active');
        cat = ch.getAttribute('data-rank-cat');
        expanded = false;
        apply();
      });
    });
    if (toggle) {
      toggle.addEventListener('click', function () { expanded = !expanded; apply(); });
    }
    apply();
  }

  // ---------- Catalog filtering ----------
  function parseRange(s) {
    if (!s) return null;
    var parts = s.split('-');
    return [Number(parts[0] || 0), parts[1] === '' || parts[1] == null ? Infinity : Number(parts[1])];
  }

  function initCatalog() {
    var root = $('.catalog');
    if (!root) return;
    var list = $('#cards');
    if (!list) return;
    var cards = $$('.pcard', list);
    var countEl = $('#f-count'), emptyEl = $('#empty');
    var fixedCat = root.getAttribute('data-fixed-cat') || '';
    var filtersEl = $('#filters');

    var state = {
      q: '', cat: fixedCat || 'all', region: '', budget: null, term: null,
      stay: '', family: false, reqs: [], sort: 'score',
    };

    function readReqChips() {
      return $$('#f-reqs .chip.is-active').map(function (c) { return c.getAttribute('data-req'); });
    }

    function apply() {
      var visible = 0;
      cards.forEach(function (c) {
        var d = c.dataset;
        var ok = true;
        if (state.q) {
          var words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
          for (var i = 0; i < words.length; i++) {
            if ((d.name || '').indexOf(words[i]) === -1) { ok = false; break; }
          }
        }
        if (ok && state.cat !== 'all' && d.cat !== state.cat) ok = false;
        if (ok && state.region && d.region !== state.region) ok = false;
        if (ok && state.budget) {
          var b = Number(d.budget);
          if (b < state.budget[0] || b > state.budget[1]) ok = false;
        }
        if (ok && state.term) {
          var t = Number(d.term);
          if (t < state.term[0] || t > state.term[1]) ok = false;
        }
        if (ok && state.stay && d.stay !== state.stay) ok = false;
        if (ok && state.family && d.family !== '1') ok = false;
        if (ok && state.reqs.length) {
          var have = (d.reqs || '').split(',');
          for (var j = 0; j < state.reqs.length; j++) {
            if (have.indexOf(state.reqs[j]) === -1) { ok = false; break; }
          }
        }
        c.hidden = !ok;
        if (ok) visible++;
      });

      if (countEl) countEl.textContent = 'Показано ' + visible + ' из ' + cards.length;
      if (emptyEl) emptyEl.hidden = visible !== 0;

      var sorted = cards.slice().sort(function (a, b) {
        var da = a.dataset, db = b.dataset;
        switch (state.sort) {
          case 'pop': return Number(db.pop) - Number(da.pop);
          case 'budget': return Number(da.budget) - Number(db.budget);
          case 'term': return Number(da.term) - Number(db.term);
          default: return Number(db.score) - Number(da.score);
        }
      });
      sorted.forEach(function (c) { list.appendChild(c); });
    }

    function reset() {
      state.q = ''; state.cat = fixedCat || 'all'; state.region = ''; state.budget = null;
      state.term = null; state.stay = ''; state.family = false; state.reqs = []; state.sort = 'score';
      var q = $('#f-q'); if (q) q.value = '';
      var r = $('#f-region'); if (r) r.value = '';
      var b = $('#f-budget'); if (b) b.value = '';
      var t = $('#f-term'); if (t) t.value = '';
      var f = $('#f-family'); if (f) f.checked = false;
      var so = $('#f-sort'); if (so) so.value = 'score';
      $$('#f-cat .chip').forEach(function (c) { c.classList.toggle('is-active', c.getAttribute('data-cat') === (fixedCat || 'all')); });
      $$('#f-stay .chip').forEach(function (c) { c.classList.toggle('is-active', c.getAttribute('data-stay') === ''); });
      $$('#f-reqs .chip').forEach(function (c) { c.classList.remove('is-active'); c.setAttribute('aria-pressed', 'false'); });
      apply();
    }

    var q = $('#f-q');
    if (q) q.addEventListener('input', function () { state.q = q.value.trim(); apply(); });
    $$('#f-cat .chip').forEach(function (ch) {
      ch.addEventListener('click', function () {
        $$('#f-cat .chip').forEach(function (x) { x.classList.remove('is-active'); });
        ch.classList.add('is-active');
        state.cat = ch.getAttribute('data-cat');
        apply();
      });
    });
    var reg = $('#f-region');
    if (reg) reg.addEventListener('change', function () { state.region = reg.value; apply(); });
    var bud = $('#f-budget');
    if (bud) bud.addEventListener('change', function () { state.budget = parseRange(bud.value); apply(); });
    var trm = $('#f-term');
    if (trm) trm.addEventListener('change', function () { state.term = parseRange(trm.value); apply(); });
    $$('#f-stay .chip').forEach(function (ch) {
      ch.addEventListener('click', function () {
        $$('#f-stay .chip').forEach(function (x) { x.classList.remove('is-active'); });
        ch.classList.add('is-active');
        state.stay = ch.getAttribute('data-stay');
        apply();
      });
    });
    var fam = $('#f-family');
    if (fam) fam.addEventListener('change', function () { state.family = fam.checked; apply(); });
    $$('#f-reqs .chip').forEach(function (ch) {
      ch.addEventListener('click', function () {
        var on = ch.classList.toggle('is-active');
        ch.setAttribute('aria-pressed', on ? 'true' : 'false');
        state.reqs = readReqChips();
        apply();
      });
    });
    var sort = $('#f-sort');
    if (sort) sort.addEventListener('change', function () { state.sort = sort.value; apply(); });

    ['#f-reset', '#f-reset-empty'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener('click', reset);
    });

    // mobile filters toggle
    var fToggle = $('#f-toggle');
    if (filtersEl && fToggle) {
      if (window.matchMedia('(max-width: 900px)').matches) {
        filtersEl.classList.remove('is-open');
        fToggle.setAttribute('aria-expanded', 'false');
      }
      fToggle.addEventListener('click', function () {
        var open = filtersEl.classList.toggle('is-open');
        fToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    // hero search → catalog (when company rating is present, it handles hero search)
    var heroForm = $('#hero-search');
    if (heroForm && !document.querySelector('[data-co-root]')) {
      heroForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var hq = $('#hero-q');
        var val = hq ? hq.value.trim() : '';
        if (q) { q.value = val; state.q = val; }
        apply();
        var cat = $('#catalog');
        if (cat) cat.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (q && window.matchMedia('(min-width: 901px)').matches) q.focus({ preventScroll: true });
      });
    }

    apply();
  }

  // ---------- Compare ----------
  function initCompare() {
    var boxes = $$('.js-cmp');
    var bar = $('#cmp-bar'), count = $('#cmp-count');
    var modal = $('#cmp-modal'), tableWrap = $('#cmp-table-wrap');
    if (!bar || !boxes.length) return;
    var cmp = [];

    function bySlug(slug) {
      for (var i = 0; i < DATA.programs.length; i++) if (DATA.programs[i].slug === slug) return DATA.programs[i];
      return null;
    }

    function sync() {
      bar.hidden = cmp.length === 0;
      if (count) count.textContent = String(cmp.length);
    }

    function renderModal() {
      var ps = cmp.map(bySlug).filter(Boolean);
      if (!ps.length) return;
      var rows = [
        ['Направление', function (p) { return DATA.categories[p.cat] ? DATA.categories[p.cat].label : p.cat; }],
        ['Страна', function (p) { return p.country; }],
        ['Регион', function (p) { return p.region; }],
        ['Бюджет «под ключ»', function (p) { return fmtMoney(p.budget); }],
        ['Инвестиция / взнос', function (p) { return p.invest > 0 ? (p.invest_label || fmtMoney(p.invest)) : 'не требуется'; }],
        ['Срок оформления', function (p) { return p.term_label; }],
        ['Проживание', function (p) { return DATA.stay[p.stay] + (p.stay_note ? ' · ' + p.stay_note : ''); }],
        ['Семья', function (p) { return p.family ? 'Можно с семьёй' : 'Только заявитель'; }],
        ['Доход', function (p) { return p.income > 0 ? fmtMoney(p.income) + ' / мес.' : 'не требуется'; }],
        ['Путь к ПМЖ', function (p) { return p.pmzh === null ? '—' : p.pmzh === 0 ? 'программа = ПМЖ' : 'через ' + yearWord(p.pmzh); }],
        ['Гражданство', function (p) { return p.cit === null ? 'не предусмотрено' : p.cit === 0 ? 'сразу' : 'через ' + yearWord(p.cit); }],
        ['Оценка программы', function (p) { return p.score.toFixed(1) + ' / 10'; }],
      ];
      var head = '<tr><th></th>' + ps.map(function (p) {
        return '<th><a href="/programma/' + p.slug + '/">' + esc(p.title) + '</a></th>';
      }).join('') + '</tr>';
      var body = rows.map(function (r) {
        return '<tr><td>' + r[0] + '</td>' + ps.map(function (p) { return '<td>' + esc(r[1](p)) + '</td>'; }).join('') + '</tr>';
      }).join('');
      tableWrap.innerHTML = '<table class="tbl cmp-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
    }

    boxes.forEach(function (box) {
      box.addEventListener('change', function () {
        var slug = box.value;
        if (box.checked) {
          if (cmp.indexOf(slug) === -1) {
            if (cmp.length >= 4) {
              box.checked = false;
              toast('Можно сравнить не больше 4 программ');
              return;
            }
            cmp.push(slug);
            toast('Добавлено в сравнение: ' + cmp.length + ' из 4');
          }
        } else {
          cmp = cmp.filter(function (s) { return s !== slug; });
        }
        sync();
      });
    });

    var openBtn = $('#cmp-open');
    if (openBtn && modal) {
      openBtn.addEventListener('click', function () {
        renderModal();
        if (modal.showModal) modal.showModal(); else modal.setAttribute('open', '');
      });
    }
    var closeBtn = $('#cmp-close');
    if (closeBtn && modal) closeBtn.addEventListener('click', function () { modal.close(); });
    if (modal) {
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
    }
    var clearBtn = $('#cmp-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        cmp = [];
        boxes.forEach(function (b) { b.checked = false; });
        sync();
      });
    }
    var toLead = $('#cmp-to-lead');
    if (toLead && modal) toLead.addEventListener('click', function () { modal.close(); });

    sync();
  }

  // ---------- Budget calculator ----------
  function breakdown(p, spouse, children) {
    var rows = [];
    if (p.invest > 0) rows.push(['Инвестиция или взнос', p.invest]);
    rows.push(['Официальные сборы и пошлины', p.fees]);
    rows.push(['Сопровождение (типовое)', p.service]);
    if (spouse) rows.push(['Супруг(а)', p.spouse]);
    if (children > 0) rows.push(['Дети × ' + children, p.child * children]);
    var total = rows.reduce(function (s, r) { return s + r[1]; }, 0);
    return { rows: rows, total: total };
  }

  function renderBreakdown(out, p, spouse, children) {
    var b = breakdown(p, spouse, children);
    var rowsHtml = b.rows.map(function (r) {
      return '<div class="brk-row"><span>' + esc(r[0]) + '</span><b>' + fmtMoney(r[1]) + '</b></div>';
    }).join('');
    var perPerson = (p.fees + p.service);
    out.innerHTML =
      '<div class="brk-row"><span>Программа</span><b>' + esc(p.title) + '</b></div>' +
      rowsHtml +
      '<div class="brk-total"><span>Итого «под ключ»</span><b>' + fmtMoney(b.total) + '</b></div>' +
      '<p class="brk-note">Ориентир на декабрь 2026. Сюда входят ' + (p.invest > 0 ? 'инвестиция или взнос, ' : '') + 'сборы и сопровождение. Точная смета — после сравнения предложений компаний исполнителей.</p>';
  }

  function initBudgetCalc() {
    var sel = $('#cb-program');
    if (!sel) return;
    var out = $('#cb-out');
    var spouseEl = $('#cb-spouse'), childEl = $('#cb-children');
    var groups = {};
    DATA.programs.forEach(function (p) {
      if (!groups[p.cat]) groups[p.cat] = [];
      groups[p.cat].push(p);
    });
    var html = '';
    Object.keys(DATA.categories).forEach(function (cat) {
      var items = (groups[cat] || []).slice().sort(function (a, b) { return b.score - a.score; });
      if (!items.length) return;
      html += '<optgroup label="' + esc(DATA.categories[cat].label) + '">' +
        items.map(function (p) { return '<option value="' + p.slug + '">' + esc(p.title) + ' — от ' + fmtMoney(p.budget) + '</option>'; }).join('') +
        '</optgroup>';
    });
    sel.innerHTML = html;

    function update() {
      var p = DATA.programs.filter(function (x) { return x.slug === sel.value; })[0];
      if (!p) return;
      renderBreakdown(out, p, spouseEl.checked, Number(childEl.value));
    }
    sel.addEventListener('change', update);
    spouseEl.addEventListener('change', update);
    childEl.addEventListener('change', update);
    update();
  }

  function initProgramCalc() {
    var box = $('[data-pcalc]');
    if (!box) return;
    var slug = box.getAttribute('data-pcalc');
    var p = DATA.programs.filter(function (x) { return x.slug === slug; })[0];
    if (!p) return;
    var out = $('#pc-out'), sp = $('#pc-spouse'), ch = $('#pc-children');
    function update() { renderBreakdown(out, p, sp.checked, Number(ch.value)); }
    sp.addEventListener('change', update);
    ch.addEventListener('change', update);
    update();
  }

  // ---------- Path calculator ----------
  function initPathCalc() {
    var sel = $('#tp-program');
    if (!sel) return;
    var out = $('#tp-out');
    var candidates = DATA.programs.filter(function (p) { return p.pmzh !== null || p.cit !== null; });
    sel.innerHTML = candidates.map(function (p) {
      var catL = DATA.categories[p.cat] ? DATA.categories[p.cat].label : p.cat;
      return '<option value="' + p.slug + '">' + esc(p.title) + ' · ' + esc(catL) + '</option>';
    }).join('');

    function render() {
      var p = DATA.programs.filter(function (x) { return x.slug === sel.value; })[0];
      if (!p) return;
      var items = [];
      var maxY = Math.max(p.cit || 0, p.pmzh || 0, 1);
      var segs = [];
      var isPm = p.pmzh === 0;

      items.push({ y: 0, badge: 'Старт', name: isPm ? 'ПМЖ: ' + p.title : p.title, desc: isPm ? 'постоянный статус по программе' : 'подача заявки и получение статуса', final: false });

      if (p.pmzh > 0) {
        items.push({ y: p.pmzh, badge: '+' + yearWord(p.pmzh), name: 'ПМЖ', desc: 'постоянное место жительства', final: false });
      }
      if (p.cit === 0) {
        items.push({ y: 0, badge: 'Сразу', name: 'Гражданство', desc: p.cit_note || 'паспорт в рамках программы', final: true });
        segs.push({ w: 100, c: '1' });
      } else if (p.cit > 0) {
        items.push({ y: p.cit, badge: '+' + yearWord(p.cit), name: 'Гражданство', desc: p.cit_note || 'после выполнения условий проживания', final: true });
        var first = p.pmzh > 0 && p.pmzh < p.cit ? p.pmzh : p.cit;
        if (p.pmzh > 0 && p.pmzh < p.cit) {
          segs.push({ w: (p.pmzh / maxY) * 100, c: '1' });
          segs.push({ w: ((p.cit - p.pmzh) / maxY) * 100, c: '2' });
        } else {
          segs.push({ w: 100, c: '2' });
        }
      } else {
        // только ПМЖ
        segs.push({ w: 100, c: '1' });
      }

      var bars = segs.map(function (s) { return '<i style="width:' + s.w.toFixed(1) + '%"></i>'; }).join('');
      var list = items.map(function (it) {
        return '<div class="tl-item' + (it.final ? ' is-final' : '') + '"><span class="tl-badge">' + esc(it.badge) + '</span><div><div class="tl-name">' + esc(it.name) + '</div><div class="tl-desc">' + esc(it.desc) + '</div></div></div>';
      }).join('');

      var notes = [];
      if (p.stay === 'none') notes.push('Проживание в стране не требуется.');
      else if (p.stay === 'short') notes.push('Короткое проживание: ' + (p.stay_note || 'до 183 дней в году') + '.');
      else notes.push('Предполагается проживание в стране.');
      if (p.cit === null) notes.push('Гражданство по этой программе не предусмотрено.');

      out.innerHTML = '<div class="tl-bars">' + bars + '</div><div class="tl-items">' + list + '</div><p class="tl-result-note">' + esc(notes.join(' ')) + ' Сроки — ориентировочные и зависят от выполнения условий страны.</p>';
    }
    sel.addEventListener('change', render);
    render();
  }

  // ---------- Quiz ----------
  function initQuiz() {
    var pane = $('#quiz-pane');
    if (!pane) return;
    var out = $('#quiz-out');
    var go = $('#quiz-go');
    var st = { goal: '', budget: 0, stay: '', family: '', urgency: '', needs: [] };

    $$('.q-block', pane).forEach(function (block) {
      var qname = block.getAttribute('data-q');
      var multi = !!block.querySelector('[data-multi]');
      var opts = $$('.q-opt', block);
      opts.forEach(function (opt) {
        opt.addEventListener('click', function () {
          var v = opt.getAttribute('data-v');
          if (multi) {
            opt.classList.toggle('is-active');
            st.needs = $$('.q-opt.is-active', block).map(function (o) { return o.getAttribute('data-v'); });
          } else {
            opts.forEach(function (o) { o.classList.remove('is-active'); });
            opt.classList.add('is-active');
            if (qname === 'budget') st.budget = Number(v); else st[qname] = v;
          }
        });
      });
    });

    function compute() {
      var MAX = 116;
      var res = [];
      DATA.programs.forEach(function (p) {
        if (p.cat !== st.goal) return;
        var score = 30;
        var why = [];
        // budget
        if (p.budget <= st.budget) { score += 25; why.push('укладывается в бюджет'); }
        else if (p.budget <= st.budget * 1.25) { score += 12; why.push('чуть выше бюджета'); }
        // stay
        if (st.stay === 'none') {
          if (p.stay === 'none') { score += 20; why.push('без переезда'); }
          else if (p.stay === 'short') score += 6;
        } else if (st.stay === 'short') {
          if (p.stay === 'none' || p.stay === 'short') { score += 20; why.push(p.stay === 'none' ? 'можно без проживания' : 'короткое проживание'); }
          else score += 6;
        } else {
          score += 20;
          if (p.stay !== 'full') why.push('проживание необязательно');
        }
        // family
        if (st.family === 'yes') {
          if (p.family) { score += 10; why.push('можно с семьёй'); }
        } else {
          score += 10;
        }
        // urgency
        if (st.urgency === 'fast') {
          if (p.term <= 31) { score += 15; why.push('срок до месяца'); }
          else if (p.term <= 90) score += 7;
        } else if (st.urgency === 'medium') {
          if (p.term <= 90) { score += 15; why.push('срок до 3 месяцев'); }
          else if (p.term <= 180) score += 8;
        } else {
          score += 15;
        }
        // needs
        var matched = 0;
        st.needs.forEach(function (n) {
          if (p.reqs.indexOf(n) !== -1 && matched < 2) {
            matched++;
            score += 8;
            why.push('есть вариант: ' + (DATA.reqs[n] || n).toLowerCase());
          }
        });
        res.push({ p: p, score: score, pct: Math.min(99, Math.round((score / MAX) * 100)), why: why });
      });
      res.sort(function (a, b) { return b.score - a.score || b.p.score - a.p.score; });
      return res.slice(0, 5);
    }

    function renderResults() {
      var top = compute();
      if (!top.length) {
        out.innerHTML = '<div class="res-empty"><b>Ничего не нашлось</b><p>Попробуйте изменить ответы.</p></div>';
        return;
      }
      var catL = DATA.categories[st.goal] ? DATA.categories[st.goal].label : '';
      var cards = top.map(function (r) {
        var p = r.p;
        return '<div class="res-card">' +
          '<div class="res-head"><a href="/programma/' + p.slug + '/">' + esc(p.title) + '</a><span class="res-pct">' + r.pct + '%</span></div>' +
          '<div class="res-meta">' + esc(catL) + ' · от ' + fmtMoney(p.budget) + ' · ' + esc(p.term_label) + ' · оценка ' + p.score.toFixed(1) + '</div>' +
          (r.why.length ? '<div class="res-why">' + r.why.slice(0, 4).map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</div>' : '') +
          '</div>';
      }).join('');
      out.innerHTML = '<div class="res-title">Ваша подборка — топ-' + top.length + '</div>' + cards +
        '<p class="brk-note">Совпадение считается по цели, бюджету, проживанию, семье, срочности и требованиям. Перед подачей сравните условия компаний в рейтинге.</p>';
    }

    if (go) {
      go.addEventListener('click', function () {
        if (!st.goal) {
          toast('Выберите цель: ВНЖ, ПМЖ, гражданство или виза');
          return;
        }
        if (!st.budget) { st.budget = 700000; }
        renderResults();
      });
    }
  }

  // ---------- Quiz tab auto-switch ----------
  function initCalcTabs() {
    var app = $('#calc-app') || $('.calc');
    if (!app) return;
    var tabs = $$('.calc-tab', app);
    var panes = $$('.calc-pane', app);
    function activate(name) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-pane') === name;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panes.forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-pane') === name); });
    }
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () { activate(tab.getAttribute('data-pane')); });
    });
    function syncHash() {
      [['#path', 'path'], ['#path-tab', 'path'], ['#quiz', 'quiz'], ['#quiz-pane', 'quiz'], ['#budget-calc', 'company-budget']].forEach(function (pair) {
        if (location.hash === pair[0]) activate(pair[1]);
      });
    }
    [['#path', 'path'], ['#path-tab', 'path'], ['#quiz', 'quiz'], ['#budget-calc', 'company-budget']].forEach(function (pair) {
      $$('a[href$="' + pair[0] + '"]').forEach(function (a) {
        a.addEventListener('click', function () {
          activate(pair[1]);
        });
      });
    });
    window.addEventListener('hashchange', syncHash);
    syncHash();
  }

  // ---------- Company rating filtering / sorting ----------
  function initCompanyRating() {
    var roots = $$('[data-co-root]');
    if (!roots.length) return;

    roots.forEach(function (root) {
      var listEl = $('[data-co-list]', root);
      if (!listEl) return;
      var cards = $$('.co-card', listEl);
      var qEl = $('[data-co-q]', root);
      var countryEl = $('[data-co-country]', root);
      var sortEl = $('[data-co-sort]', root);
      var budgetEl = $('[data-co-budget]', root);
      var countEl = $('[data-co-count]', root);
      var emptyEl = $('[data-co-empty]', root);
      var resetEl = $('[data-co-reset]', root);
      var catChips = $$('[data-co-cat]', root);
      var defaultSort = root.getAttribute('data-co-default-sort') || 'rank';
      var state = { q: '', country: '', budget: '', cat: 'all', sort: defaultSort };
      if (sortEl) sortEl.value = defaultSort;

      function catScore(ds, cat) {
        if (cat === 'pmzh') return Number(ds.scorePmzh || 0);
        if (cat === 'grazhdanstvo') return Number(ds.scoreGrazhdanstvo || 0);
        if (cat === 'vizy') return Number(ds.scoreVizy || 0);
        return Number(ds.scoreVnzh || 0);
      }

      function apply() {
        var words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
        var visible = 0;
        cards.forEach(function (card) {
          var d = card.dataset;
          var ok = true;
          if (words.length) {
            var hay = d.name || '';
            for (var i = 0; i < words.length; i++) {
              if (hay.indexOf(words[i]) === -1) { ok = false; break; }
            }
          }
          if (ok && state.country) {
            var cs = (d.countryNames || '').split('|');
            ok = cs.indexOf(state.country) !== -1;
          }
          if (ok && state.budget) {
            ok = Number(d.price) <= Number(state.budget);
          }
          if (ok && state.cat !== 'all') {
            ok = (d.cats || '').split(',').indexOf(state.cat) !== -1;
          }
          card.hidden = !ok;
          if (ok) visible++;
        });

        var activeCat = root.getAttribute('data-active-cat') || 'vnzh';
        var sorted = cards.slice().sort(function (a, b) {
          var da = a.dataset, db = b.dataset;
          switch (state.sort) {
            case 'cat': return catScore(db, activeCat) - catScore(da, activeCat) || Number(db.rating) - Number(da.rating) || Number(da.price) - Number(db.price);
            case 'rating': return Number(db.rating) - Number(da.rating) || Number(da.price) - Number(db.price);
            case 'price': return Number(da.price) - Number(db.price) || Number(db.rating) - Number(da.rating);
            case 'term': return Number(da.term) - Number(db.term) || Number(db.rating) - Number(da.rating);
            case 'countries': return Number(db.countries) - Number(da.countries) || Number(db.rating) - Number(da.rating);
            default: return Number(da.rank) - Number(db.rank);
          }
        });
        sorted.forEach(function (c) { listEl.appendChild(c); });
        var vpos = 0;
        sorted.forEach(function (c) {
          if (!c.hidden && vpos < 3) { c.setAttribute("data-vpos", String(vpos)); vpos++; }
          else c.removeAttribute("data-vpos");
        });

        if (countEl) countEl.textContent = 'Показано ' + visible + ' из ' + cards.length;
        if (emptyEl) emptyEl.hidden = visible !== 0;
        var isDefault = !state.q && !state.country && !state.budget && state.cat === 'all' && state.sort === defaultSort;
        if (resetEl) resetEl.hidden = isDefault;
        try { root.dispatchEvent(new CustomEvent("co:filtered")); } catch (e) {}
      }

      function reset() {
        state.q = ''; state.country = ''; state.budget = ''; state.cat = 'all'; state.sort = defaultSort;
        if (qEl) qEl.value = '';
        if (countryEl) countryEl.value = '';
        if (budgetEl) budgetEl.value = '';
        if (sortEl) sortEl.value = defaultSort;
        catChips.forEach(function (ch) { ch.classList.toggle('is-active', ch.getAttribute('data-co-cat') === 'all'); });
        apply();
      }

      if (qEl) qEl.addEventListener('input', function () { state.q = qEl.value.trim(); apply(); });
      if (countryEl) countryEl.addEventListener('change', function () { state.country = countryEl.value; apply(); });
      if (budgetEl) budgetEl.addEventListener('change', function () { state.budget = budgetEl.value; apply(); });
      if (sortEl) sortEl.addEventListener('change', function () { state.sort = sortEl.value; apply(); });
      catChips.forEach(function (ch) {
        ch.addEventListener('click', function () {
          catChips.forEach(function (x) { x.classList.remove('is-active'); });
          ch.classList.add('is-active');
          state.cat = ch.getAttribute('data-co-cat');
          apply();
        });
      });
      if (resetEl) resetEl.addEventListener('click', reset);
      apply();
    });

    var heroForm = $('#hero-search');
    if (heroForm) {
      heroForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var hq = $('#hero-q');
        var firstQ = $('[data-co-q]', roots[0]);
        if (firstQ) {
          firstQ.value = hq ? hq.value.trim() : '';
          firstQ.dispatchEvent(new Event('input'));
        }
        var target = $('#companies');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (firstQ) firstQ.focus({ preventScroll: true });
      });
    }
  }

  // ---------- Split dossier master-detail ----------
  function initSplitDossier() {
    var roots = $$("[data-split-root]");
    roots.forEach(function (root) {
      var items = $$(".sp-item", root);
      var panes = $$(".sp-pane", root);
      if (!items.length || !panes.length) return;
      var current = null;

      function select(slug) {
        var found = null;
        items.forEach(function (it) {
          var on = it.getAttribute("data-pane-target") === slug;
          it.classList.toggle("is-selected", on);
          it.setAttribute("aria-selected", on ? "true" : "false");
          if (on) found = it;
        });
        panes.forEach(function (p) { p.hidden = p.getAttribute("data-pane-slug") !== slug; });
        current = found;
      }

      function ensureVisible() {
        var vis = items.filter(function (it) { return !it.hidden; });
        if (!vis.length) {
          panes.forEach(function (p) { p.hidden = true; });
          current = null;
          return;
        }
        if (!current || current.hidden) select(vis[0].getAttribute("data-pane-target"));
      }

      items.forEach(function (it) {
        it.addEventListener("click", function () { select(it.getAttribute("data-pane-target")); });
        it.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(it.getAttribute("data-pane-target")); }
        });
      });
      root.addEventListener("co:filtered", ensureVisible);
      select(items[0].getAttribute("data-pane-target"));
    });
  }

  // ---------- Company budget calculator (services + gov fees + extras) ----------
  function initCompanyBudgetCalc() {
    var curEl = $('#bc-cur');
    if (!curEl) return;
    var out = $('#bc-out');
    var peopleEl = $('#bc-people'), compEl = $('#bc-company'), govEl = $('#bc-gov'), extraEl = $('#bc-extra');
    var rates = { USD: 1, EUR: 0.92, GBP: 0.79, AED: 3.67, RUB: 90 };
    var symbols = { USD: '$', EUR: '€', GBP: '£', AED: '', RUB: '₽' };
    var prevCur = 'USD';

    function money(n, cur) {
      var s = Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ');
      if (cur === 'USD') return '$' + s;
      if (cur === 'AED') return s + ' AED';
      if (cur === 'EUR') return s + ' €';
      if (cur === 'GBP') return '£' + s;
      return s + ' ₽';
    }

    function update() {
      var cur = curEl.value || 'USD';
      var people = Math.max(1, Math.min(20, Math.round(Number(peopleEl.value) || 1)));
      var comp = Math.max(0, Number(compEl.value) || 0);
      var gov = Math.max(0, Number(govEl.value) || 0);
      var extra = Math.max(0, Number(extraEl.value) || 0);
      var govTotal = gov * people;
      var total = comp + govTotal + extra;
      out.innerHTML =
        '<div class="brk-row"><span>Услуги компании за всех</span><b>' + money(comp, cur) + '</b></div>' +
        '<div class="brk-row"><span>Госпошлины и сборы × ' + people + '</span><b>' + money(govTotal, cur) + '</b></div>' +
        '<div class="brk-row"><span>Дополнительные расходы</span><b>' + money(extra, cur) + '</b></div>' +
        '<div class="brk-total"><span>Итого смета</span><b>' + money(total, cur) + '</b></div>' +
        '<div class="brk-row brk-per"><span>На одного заявителя</span><b>' + money(total / people, cur) + '</b></div>' +
        '<p class="brk-note">Смета в ' + esc(cur) + ' (' + (rates[cur] || 1) + ' за $1 ориентировочно). В расчёт не входят инвестиции или покупка недвижимости — добавляйте их сюда как «Доп. расходы», если хотите видеть полную картину.</p>';
    }

    curEl.addEventListener('change', function () {
      var cur = curEl.value || 'USD';
      var ratio = (rates[cur] || 1) / (rates[prevCur] || 1);
      [compEl, govEl, extraEl].forEach(function (el) {
        var v = Number(el.value) || 0;
        el.value = Math.round(v * ratio / 10) * 10;
      });
      prevCur = cur;
      update();
    });
    [peopleEl, compEl, govEl, extraEl].forEach(function (el) {
      el.addEventListener('input', update);
      el.addEventListener('change', update);
    });
    var goBtn = $('#bc-go');
    if (goBtn) goBtn.addEventListener('click', update);

    function applyPreset(usdCompany, usdGov, usdExtra) {
      var cur = curEl.value || 'USD';
      var r = rates[cur] || 1;
      compEl.value = Math.round((usdCompany * r) / 50) * 50;
      govEl.value = Math.round((usdGov * r) / 50) * 50;
      extraEl.value = Math.round((usdExtra * r) / 50) * 50;
      update();
    }
    var pv = $('#bc-preset-vnzh');
    if (pv) pv.addEventListener('click', function () { applyPreset(2500, 800, 1000); });
    var pc = $('#bc-preset-cit');
    if (pc) pc.addEventListener('click', function () { applyPreset(6000, 12000, 2500); });
    update();
  }

  // ---------- Company profile: countries & reviews ----------
  function initCompanyProfile() {
    var cq = $('#co-country-q');
    var grid = $('#co-country-grid');
    var moreBtn = $('#co-country-more');
    if (grid) {
      var pills = $$('.country-pill', grid);
      var countEl = $('#co-country-count');
      function applyCountries() {
        var q = cq ? cq.value.trim().toLowerCase() : '';
        var expanded = !grid.classList.contains('is-collapsed') || q.length > 0;
        var shown = 0, matched = 0;
        pills.forEach(function (p) {
          var ok = !q || (p.getAttribute('data-cname') || '').indexOf(q) !== -1;
          if (ok) {
            matched++;
            var vis = expanded || shown < 24;
            p.hidden = !vis;
            if (vis) shown++;
          } else {
            p.hidden = true;
          }
        });
        if (countEl) countEl.textContent = q ? 'Найдено: ' + matched : 'Всего стран: ' + pills.length;
        if (moreBtn) {
          moreBtn.hidden = q.length > 0 || pills.length <= 24;
          var collapsed = grid.classList.contains('is-collapsed');
          moreBtn.textContent = collapsed ? 'Показать все ' + pills.length + ' стран' : 'Свернуть список стран';
        }
      }
      if (cq) cq.addEventListener('input', applyCountries);
      if (moreBtn) moreBtn.addEventListener('click', function () {
        grid.classList.toggle('is-collapsed');
        applyCountries();
      });
      applyCountries();
    }

    var revRoot = $('[data-rev-root]');
    if (revRoot) {
      var cards = $$('.rev-card', revRoot);
      var chips = $$('[data-rev-star]', revRoot);
      var list = $('.reviews-list', revRoot);
      var more = $('[data-rev-more]', revRoot);
      var moreWrap = $('.rev-more-wrap', revRoot);
      var star = 'all', expanded = false, LIMIT = 6;

      function applyRev() {
        var matches = [];
        cards.forEach(function (c) {
          var ok = star === 'all' || c.getAttribute('data-rating') === star;
          c.hidden = true;
          if (ok) matches.push(c);
        });
        matches.forEach(function (c, i) {
          c.hidden = !(expanded || i < LIMIT);
        });
        if (list) list.classList.toggle('is-collapsed', !expanded && matches.length > LIMIT);
        if (more) {
          more.textContent = expanded ? 'Свернуть отзывы' : 'Показать ещё отзывы (' + Math.max(0, matches.length - LIMIT) + ')';
        }
        if (moreWrap) moreWrap.hidden = matches.length <= LIMIT;
      }
      chips.forEach(function (ch) {
        ch.addEventListener('click', function () {
          chips.forEach(function (x) { x.classList.remove('is-active'); });
          ch.classList.add('is-active');
          star = ch.getAttribute('data-rev-star');
          expanded = false;
          applyRev();
        });
      });
      if (more) more.addEventListener('click', function () { expanded = !expanded; applyRev(); });
      applyRev();
    }
  }

  // ---------- Lead forms ----------
  function initLeadForms() {
    $$('.js-lead-form').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var data = {};
        $$('input, select, textarea', form).forEach(function (el) {
          if (el.name) data[el.name] = el.value;
        });
        data.name = (data.name || '').trim();
        data.contact = (data.contact || '').trim();
        var errEl = $('.form-err', form);
        if (errEl) errEl.remove();
        function fail(msg) {
          var d = document.createElement('div');
          d.className = 'form-err';
          d.textContent = msg;
          form.appendChild(d);
          form.classList.add('shake');
          setTimeout(function () { form.classList.remove('shake'); }, 350);
        }
        if (data.name.length < 2) return fail('Укажите имя — минимум 2 символа.');
        if (data.contact.length < 3) return fail('Укажите Telegram, телефон или email для связи.');

        var btn = $('button[type="submit"]', form);
        if (btn) btn.disabled = true;

        fetch('https://organic-disco-qv64gqqq96v629w9q-3040.app.github.dev/api/lead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
          .then(function (res) {
            if (res && res.ok) {
              form.innerHTML = '<div class="form-ok"><span class="ok-ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg></span>' +
                '<b>Заявка отправлена!</b><p>Спасибо, ' + esc(data.name) + '. Мы свяжемся с вами в течение рабочего дня.</p></div>';
            } else {
              if (btn) btn.disabled = false;
              fail((res && res.error) || 'Не удалось отправить заявку. Попробуйте ещё раз.');
            }
          })
          .catch(function () {
            if (btn) btn.disabled = false;
            fail('Нет соединения с сервером. Проверьте, что сайт запущен, и попробуйте ещё раз.');
          });
      });
    });
  }

  function initExnodePage() {
    var page = $('.ex-page');
    if (!page) return;
    var root = $('[data-co-root]');
    var listEl = root ? $('[data-co-list]', root) : null;
    var qEl = root ? $('[data-co-q]', root) : null;
    var countryEl = root ? $('[data-co-country]', root) : null;
    var budgetEl = root ? $('[data-co-budget]', root) : null;
    var sortEl = root ? $('[data-co-sort]', root) : null;
    var resetEl = root ? $('[data-co-reset]', root) : null;
    var activeFiltersEl = root ? $('[data-ex-active-filters]', root) : null;
    var catHintEl = root ? $('[data-ex-cat-hint]', root) : null;
    var leadersEl = page.querySelector('[data-ex-leaders]');
    var leadersTitleEl = page.querySelector('[data-ex-leaders-title]');
    var defaultSort = root ? (root.getAttribute('data-co-default-sort') || 'rank') : 'rank';
    var tabs = $$('[data-co-cat]', page);
    var defaultCat = page.getAttribute('data-ex-default-cat') || 'vnzh';
    var CAT_LABELS = { vnzh: 'ВНЖ', pmzh: 'ПМЖ', grazhdanstvo: 'Гражданство', vizy: 'Визы' };

    function currentCat() {
      var on = page.querySelector('[data-co-cat].is-active');
      return on ? on.getAttribute('data-co-cat') : (root ? (root.getAttribute('data-active-cat') || defaultCat) : defaultCat);
    }

    function syncTabs() {
      var activeCat = null;
      var activeBtn = null;
      tabs.forEach(function (t) {
        var on = t.classList.contains('is-active');
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) { activeCat = t.getAttribute('data-co-cat'); activeBtn = t; }
      });
      if (!activeCat) {
        var def = page.querySelector('[data-co-cat="' + defaultCat + '"]');
        if (def) { def.click(); return; }
      }
      if (catHintEl && activeBtn) catHintEl.textContent = activeBtn.getAttribute('data-hint') || '';
      if (resetEl && qEl && countryEl && sortEl) {
        var isDef = !qEl.value.trim() && !countryEl.value && (!budgetEl || !budgetEl.value) &&
          (sortEl.value || defaultSort) === defaultSort && (activeCat === defaultCat || (activeCat === 'all' && defaultCat === 'all'));
        resetEl.hidden = isDef;
      }
    }

    function syncRanks() {
      if (!listEl) return;
      var pos = 0;
      Array.prototype.forEach.call(listEl.children, function (card) {
        if (card.hidden) return;
        pos++;
        var b = $('[data-rank-badge]', card);
        if (b) {
          b.textContent = String(pos);
          b.classList.toggle('is-r1', pos === 1);
          b.classList.toggle('is-r2', pos === 2);
          b.classList.toggle('is-r3', pos === 3);
        }
      });
    }

    function syncCardChips(cat) {
      if (!listEl) return;
      var iconSvc = (window.__EX_ICONS__ && window.__EX_ICONS__.services) || {};
      Array.prototype.forEach.call(listEl.children, function (card) {
        var catTags = card.querySelectorAll('[data-cat-tag]');
        Array.prototype.forEach.call(catTags, function (t) {
          t.classList.toggle('is-here', t.getAttribute('data-cat-tag') === cat);
        });
        if (card.getAttribute('data-rendered-cat') === cat) return;
        card.setAttribute('data-rendered-cat', cat);
        var map = {};
        try { map = JSON.parse(card.getAttribute('data-svcmap') || '{}'); } catch (err) {}
        var titles = (map[cat] || map.vnzh || []).slice(0, 3);
        if (!titles.length) return;
        var slug = card.getAttribute('data-slug') || '';
        var html = titles.map(function (title, i) {
          var src = iconSvc[title] || '';
          return '<button type="button" class="rc-svc-chip' + (i === 0 ? ' is-cat-match' : '') + '" data-ex-list="services" data-slug="' + escHtml(slug) + '" title="' + escHtml(title) + '">' +
            (src ? '<img src="' + escHtml(src) + '" alt="" width="18" height="18" loading="lazy">' : '') +
            '<span>' + escHtml(title) + '</span></button>';
        }).join('');
        var left = Number(card.getAttribute('data-svc-total') || titles.length) - titles.length;
        if (left > 0) {
          html += '<button type="button" class="rc-more-chip" data-ex-list="services" data-slug="' + escHtml(slug) + '">+' + left + ' ' + pluralRu(left, 'услуга', 'услуги', 'услуг') + '</button>';
        }
        var row = card.querySelector('.rc-svc-row');
        if (row) row.innerHTML = html;
      });
    }

    function renderActiveFilters() {
      if (!activeFiltersEl) return;
      var chips = [];
      if (countryEl && countryEl.value) {
        var optC = countryEl.options[countryEl.selectedIndex];
        chips.push('<button type="button" class="ex-af-chip" data-af-clear="country">Страна: ' + escHtml(optC ? optC.textContent : countryEl.value) + ' <span>×</span></button>');
      }
      if (budgetEl && budgetEl.value) {
        var optB = budgetEl.options[budgetEl.selectedIndex];
        chips.push('<button type="button" class="ex-af-chip" data-af-clear="budget">Бюджет: ' + escHtml(optB ? optB.textContent : budgetEl.value) + ' <span>×</span></button>');
      }
      if (qEl && qEl.value.trim()) {
        chips.push('<button type="button" class="ex-af-chip" data-af-clear="q">Поиск: «' + escHtml(qEl.value.trim()) + '» <span>×</span></button>');
      }
      if (sortEl && sortEl.value !== defaultSort) {
        var optS = sortEl.options[sortEl.selectedIndex];
        chips.push('<button type="button" class="ex-af-chip" data-af-clear="sort">Порядок: ' + escHtml(optS ? optS.textContent : sortEl.value) + ' <span>×</span></button>');
      }
      if (chips.length) {
        chips.push('<button type="button" class="ex-af-chip ex-af-reset" data-af-clear="all">Сбросить всё</button>');
        activeFiltersEl.innerHTML = chips.join('');
        activeFiltersEl.hidden = false;
      } else {
        activeFiltersEl.innerHTML = '';
        activeFiltersEl.hidden = true;
      }
    }

    function renderLeaders(cat) {
      if (!leadersEl || !listEl) return;
      var rows = [];
      Array.prototype.forEach.call(listEl.children, function (card) {
        if (!card.hidden && rows.length < 3) rows.push(card);
      });
      leadersEl.innerHTML = rows.map(function (card, i) {
        var slug = card.getAttribute('data-slug');
        var nameEl = card.querySelector('.rc-name');
        var logoEl = card.querySelector('.rc-logo');
        var nm = nameEl ? nameEl.textContent : slug;
        var lg = logoEl ? logoEl.getAttribute('src') : '';
        var score = Number(card.getAttribute('data-rating') || 0).toFixed(1);
        return '<a href="/kompanii/' + slug + '/" class="ex-top3-row"><span class="ex-t3-rank">' + (i + 1) + '</span><img src="' + lg + '" alt="" width="24" height="24" loading="lazy"><span class="ex-t3-name">' + escHtml(nm) + '</span><b>' + score + '</b></a>';
      }).join('') || '<p class="ex-top3-empty">Нет компаний по фильтру</p>';
      if (leadersTitleEl) leadersTitleEl.textContent = 'Лидеры: ' + (CAT_LABELS[cat] || cat);
    }

    if (root) {
      root.setAttribute('data-active-cat', defaultCat);
      root.addEventListener('co:filtered', function () {
        var cat = currentCat();
        syncRanks();
        syncTabs();
        syncCardChips(cat);
        renderActiveFilters();
        renderLeaders(cat);
      });
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var c = tab.getAttribute('data-co-cat');
        if (root) root.setAttribute('data-active-cat', c);
        if (sortEl) {
          sortEl.value = defaultSort;
          sortEl.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    });

    var defaultTab = page.querySelector('[data-co-cat="' + defaultCat + '"]');
    if (defaultTab) defaultTab.click();
    syncRanks();
    syncCardChips(currentCat());
    renderLeaders(currentCat());

    if (resetEl) {
      resetEl.addEventListener('click', function () {
        if (defaultTab) defaultTab.click();
        setTimeout(function () { syncTabs(); renderActiveFilters(); }, 0);
      });
    }
    if (activeFiltersEl) {
      activeFiltersEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-af-clear]');
        if (!btn) return;
        var kind = btn.getAttribute('data-af-clear');
        if (kind === 'all') { if (resetEl) resetEl.click(); return; }
        if (kind === 'country' && countryEl) { countryEl.value = ''; countryEl.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (kind === 'budget' && budgetEl) { budgetEl.value = ''; budgetEl.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (kind === 'q' && qEl) { qEl.value = ''; qEl.dispatchEvent(new Event('input', { bubbles: true })); }
        else if (kind === 'sort' && sortEl) { sortEl.value = defaultSort; sortEl.dispatchEvent(new Event('change', { bubbles: true })); }
      });
    }
    $$('.ex-reset-proxy', page).forEach(function (btn) {
      btn.addEventListener('click', function () { if (resetEl) resetEl.click(); });
    });

    $$('[data-ex-chip]', page).forEach(function (chip) {
      chip.addEventListener('click', function () {
        var kind = chip.getAttribute('data-ex-chip');
        var val = chip.getAttribute('data-val') || '';
        if (kind === 'country' && countryEl) {
          countryEl.value = val.toLowerCase();
          countryEl.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (kind === 'budget' && budgetEl) {
          budgetEl.value = val;
          budgetEl.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (kind === 'q' && qEl) {
          qEl.value = val;
          qEl.dispatchEvent(new Event('input', { bubbles: true }));
        }
        var target = document.getElementById('companies');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    // TOC active state
    var tocLinks = $$('.ex-toc a');
    if (tocLinks.length) {
      var tocTargets = tocLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
      var onScroll = function () {
        var idx = 0;
        tocTargets.forEach(function (sec, i) { if (sec && sec.getBoundingClientRect().top <= 240) idx = i; });
        tocLinks.forEach(function (a, i) { a.classList.toggle('is-active', i === idx); });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Modals
    var listModal = $('#ex-list-modal');
    var contactModal = $('#ex-contact-modal');
    var lastFocus = null;

    function openModal(m) {
      if (!m) return;
      lastFocus = document.activeElement;
      m.hidden = false;
      document.body.style.overflow = 'hidden';
    }
    function closeModals() {
      [listModal, contactModal].forEach(function (m) { if (m) m.hidden = true; });
      document.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    $$('[data-ex-close]').forEach(function (el) { el.addEventListener('click', closeModals); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModals(); });

    var companiesCache = null;
    function withCompanies(cb) {
      if (companiesCache) return cb(companiesCache);
      fetch('/api/companies').then(function (r) { return r.json(); }).then(function (res) {
        companiesCache = (res && res.companies) || [];
        cb(companiesCache);
      }).catch(function () { cb([]); });
    }

    function escHtml(s) {
      return String(s).replace(/[&<>"']/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]; });
    }
    function starsHtml(n) {
      var s = '';
      for (var i = 1; i <= 5; i++) {
        s += '<svg class="' + (i <= n ? 'is-on' : '') + '" width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.47 5 5.53.8-4 3.9.94 5.5L10 14.42 5.06 17l.94-5.5-4-3.9 5.53-.8z"/></svg>';
      }
      return '<span class="ex-stars">' + s + '</span>';
    }

    var iconsMap = window.__EX_ICONS__ || { services: {}, tags: {} };
    function openListModal(kind, slug, companies) {
      if (!listModal) return;
      var co = companies.filter(function (c) { return c.slug === slug; })[0];
      if (!co) return;
      var titleEl = $('#ex-list-title');
      var box = $('#ex-list-items');
      var items = '';
      if (kind === 'services') {
        titleEl.textContent = 'Все услуги — ' + co.name;
        items = (co.services || []).map(function (s) {
          var src = iconsMap.services[s.title] || '';
          return '<div class="ex-litem">' + (src ? '<img src="' + escHtml(src) + '" alt="">' : '') + '<span>' + escHtml(s.title) + '</span></div>';
        }).join('');
      } else if (kind === 'tags') {
        titleEl.textContent = 'Метки — ' + co.name;
        items = (co.tags || []).map(function (t) {
          var src = iconsMap.tags[t] || '';
          return '<div class="ex-litem">' + (src ? '<img src="' + escHtml(src) + '" alt="">' : '') + '<span>' + escHtml(t) + '</span></div>';
        }).join('');
      } else {
        titleEl.textContent = 'Страны работы — ' + co.name + ' (' + (co.countries || []).length + ')';
        items = (co.countries || []).map(function (ct) {
          var fsrc = '/assets/flags/' + String(ct.code || '').toLowerCase() + '.svg';
          return '<div class="ex-litem"><img class="ex-lflag" src="' + escHtml(fsrc) + '" alt="" onerror="this.style.display=\'none\'"><span>' + escHtml(ct.name) + '</span></div>';
        }).join('');
      }
      box.innerHTML = items || '<p>Нет данных</p>';
      openModal(listModal);
    }

    var revCache = {};
    function pluralRu(n, one, few, many) {
      var a = Math.abs(n) % 100, b = n % 10;
      if (a > 10 && a < 20) return many;
      if (b === 1) return one;
      if (b >= 2 && b <= 4) return few;
      return many;
    }

    function renderInlineReviews(panel, data) {
      var revs = data.reviews || [];
      var total = revs.length;
      var cnt = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      revs.forEach(function (r) { cnt[r.rating] = (cnt[r.rating] || 0) + 1; });
      var score = Number(data.rating || 0).toFixed(1);

      var html = '<div class="rc-ir-box">' +
        '<div class="rc-ir-top">' +
          '<div class="rc-ir-title">' + (data.logo ? '<img src="' + escHtml(data.logo) + '" alt="" width="34" height="34">' : '') +
            '<div><b>Отзывы клиентов — ' + escHtml(data.name) + '</b><span>' + total + ' ' + pluralRu(total, 'отзыв', 'отзыва', 'отзывов') + ' по разным направлениям и услугам · открыты прямо под карточкой</span></div>' +
          '</div>' +
          '<button type="button" class="rc-ir-close" data-rv-collapse>Свернуть ×</button>' +
        '</div>' +
        '<div class="rc-ir-bar">' +
          '<div class="rc-ir-score"><b>' + score + '</b><div>' + starsHtml(Math.round(Number(score))) + '<small>средняя оценка</small></div></div>' +
          '<div class="ex-rv-toolbar rc-ir-chips">' +
            '<button type="button" class="ex-rchip is-active" data-rv-star="all">Все (' + total + ')</button>' +
            '<button type="button" class="ex-rchip" data-rv-star="5">5★ (' + (cnt[5] || 0) + ')</button>' +
            (cnt[4] ? '<button type="button" class="ex-rchip" data-rv-star="4">4★ (' + cnt[4] + ')</button>' : '') +
            (cnt[3] ? '<button type="button" class="ex-rchip" data-rv-star="3">3★ (' + cnt[3] + ')</button>' : '') +
            (cnt[2] ? '<button type="button" class="ex-rchip" data-rv-star="2">2★ (' + cnt[2] + ')</button>' : '') +
            (cnt[1] ? '<button type="button" class="ex-rchip" data-rv-star="1">1★ (' + cnt[1] + ')</button>' : '') +
          '</div>' +
          '<span class="ex-demo-note">Демо-контент прототипа</span>' +
        '</div>' +
        '<div class="rc-ir-grid">';

      revs.forEach(function (r) {
        html += '<article class="ex-rvcard" data-rating="' + r.rating + '">' +
          '<div class="ex-rvcard-head"><span class="ex-ava">' + escHtml(String(r.author).charAt(0)) + '</span>' +
          '<div class="ex-rvcard-author"><b>' + escHtml(r.author) + '</b><small>' + escHtml(r.date) + '</small></div>' +
          '<div class="ex-rvcard-meta"><span class="ex-tag-mini">' + escHtml(r.tag || 'ВНЖ') + '</span>' + starsHtml(r.rating) + '</div></div>' +
          '<p>' + escHtml(r.text) + '</p></article>';
      });

      html += '</div><div class="rc-ir-foot">' +
        '<span class="rc-ir-shown">Показано ' + total + ' из ' + total + ' отзывов</span>' +
        '<div class="rc-ir-foot-links"><a href="/kompanii/' + escHtml(data.slug) + '/">Подробная страница компании →</a>' +
        '<button type="button" class="rc-ir-hide-bottom" data-rv-collapse>Свернуть отзывы ↑</button></div>' +
        '</div></div>';
      panel.innerHTML = html;
      panel.setAttribute('data-loaded', '1');
    }

    function applyInlineFilter(panel, star) {
      star = String(star);
      var shown = 0, total = 0;
      $$('.ex-rvcard', panel).forEach(function (card) {
        total++;
        var match = star === 'all' || card.getAttribute('data-rating') === star;
        card.hidden = !match;
        if (match) shown++;
      });
      $$('[data-rv-star]', panel).forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-rv-star') === star);
      });
      var lbl = $('.rc-ir-shown', panel);
      if (lbl) lbl.textContent = 'Показано ' + shown + ' из ' + total + ' отзывов';
    }

    function setInlineOpen(card, open) {
      var panel = $('[data-rev-panel]', card);
      if (!panel) return;
      panel.hidden = !open;
      card.classList.toggle('is-rev-open', open);
      var n = Number(card.getAttribute('data-reviews') || 20);
      $$('[data-ex-reviews]', card).forEach(function (btn) {
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (btn.classList.contains('rc-rev-link')) btn.classList.toggle('is-open', open);
        var b = $('.rc-score-info b', btn);
        if (b) b.textContent = open ? 'Скрыть отзывы' : ('Читать ' + n + ' ' + pluralRu(n, 'отзыв', 'отзыва', 'отзывов'));
      });
    }

    function toggleInlineReviews(slug) {
      var card = page.querySelector('li.co-card[data-slug="' + slug + '"]');
      if (!card) return;
      var panel = $('[data-rev-panel]', card);
      if (!panel) return;
      if (!panel.hidden) { setInlineOpen(card, false); return; }
      setInlineOpen(card, true);
      if (panel.getAttribute('data-loaded') === '1') return;
      if (revCache[slug]) { renderInlineReviews(panel, revCache[slug]); return; }
      panel.innerHTML = '<div class="rc-ir-loading">Загружаем отзывы клиентов…</div>';
      fetch('/api/reviews/' + encodeURIComponent(slug)).then(function (r) { return r.json(); }).then(function (data) {
        if (data && data.reviews) {
          revCache[slug] = data;
          renderInlineReviews(panel, data);
        } else {
          panel.innerHTML = '<div class="rc-ir-loading">Не удалось загрузить отзывы.</div>';
        }
      }).catch(function () {
        panel.innerHTML = '<div class="rc-ir-loading">Нет соединения с сервером.</div>';
      });
    }

    page.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      var rBtn = e.target.closest('[data-ex-reviews]');
      if (rBtn) {
        e.preventDefault();
        toggleInlineReviews(rBtn.getAttribute('data-ex-reviews'));
        return;
      }
      var starBtn = e.target.closest('[data-rv-star]');
      if (starBtn) {
        var pnl = starBtn.closest('[data-rev-panel]');
        if (pnl) applyInlineFilter(pnl, starBtn.getAttribute('data-rv-star'));
        return;
      }
      var collapseBtn = e.target.closest('[data-rv-collapse]');
      if (collapseBtn) {
        var card = collapseBtn.closest('li.co-card');
        if (card) {
          setInlineOpen(card, false);
          var top = card.getBoundingClientRect().top + window.pageYOffset - 170;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
        return;
      }
      var listBtn = e.target.closest('[data-ex-list]');
      if (listBtn) {
        var kind = listBtn.getAttribute('data-ex-list');
        var slug = listBtn.getAttribute('data-slug');
        withCompanies(function (cs) { openListModal(kind, slug, cs); });
        return;
      }
      var cBtn = e.target.closest('[data-ex-contact]');
      if (cBtn && contactModal) {
        var nm = cBtn.getAttribute('data-co-name');
        $('#ex-contact-title').textContent = 'Связаться с компанией';
        $('#ex-contact-co').innerHTML = '<img src="' + esc(cBtn.getAttribute('data-co-logo')) + '" alt=""><span>' + esc(nm) + '</span>';
        var ext = $('#ex-contact-ext');
        var u = cBtn.getAttribute('data-co-url');
        if (u && u !== '#') { ext.href = u; ext.textContent = cBtn.getAttribute('data-co-label') || 'Перейти на официальный сайт'; ext.style.display = ''; }
        else { ext.style.display = 'none'; }
        $('#ex-contact-program').value = nm;
        var msg = $('.ex-cform-msg', contactModal);
        msg.textContent = '';
        msg.classList.remove('is-err');
        var sb = $('#ex-contact-form button[type="submit"]', contactModal) || $('#ex-contact-form button', contactModal);
        if (sb) sb.disabled = false;
        openModal(contactModal);
      }
      var gotoCat = e.target.closest('[data-ex-goto-cat]');
      if (gotoCat) {
        var gt = page.querySelector('[data-co-cat="' + gotoCat.getAttribute('data-ex-goto-cat') + '"]');
        if (gt) gt.click();
      }
    });

    var cform = $('#ex-contact-form');
    if (cform) {
      cform.addEventListener('submit', function (e) {
        e.preventDefault();
        var data = {};
        $$('input', cform).forEach(function (el) { if (el.name) data[el.name] = el.value; });
        data.name = (data.name || '').trim();
        data.contact = (data.contact || '').trim();
        var msg = $('.ex-cform-msg', cform);
        msg.classList.remove('is-err');
        if (data.name.length < 2) { msg.textContent = 'Укажите имя — минимум 2 символа.'; msg.classList.add('is-err'); return; }
        if (data.contact.length < 3) { msg.textContent = 'Укажите контакт для связи (минимум 3 символа).'; msg.classList.add('is-err'); return; }
        var btn = $('button[type="submit"]', cform);
        if (btn) btn.disabled = true;
        fetch('https://organic-disco-qv64gqqq96v629w9q-3040.app.github.dev/api/lead', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
        }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); }).then(function (res) {
          if (btn) btn.disabled = false;
          if (res && res.ok) {
            msg.textContent = 'Заявка отправлена! Мы свяжемся с вами в течение рабочего дня.';
            cform.reset();
          } else {
            msg.textContent = (res && res.error) || 'Не удалось отправить заявку. Попробуйте ещё раз.';
            msg.classList.add('is-err');
          }
        }).catch(function () {
          if (btn) btn.disabled = false;
          msg.textContent = 'Нет соединения с сервером. Попробуйте позже.';
          msg.classList.add('is-err');
        });
      });
    }

    // Budget calculator
    var budget = $('[data-ex-budget]');
    if (budget) {
      var bOut = $('.ex-budget-out', budget);
      var bGo = $('[data-b-go]', budget);
      var started = false;
      var bFields = {
        currency: $('[data-b="currency"]', budget),
        people: $('[data-b="people"]', budget),
        support: $('[data-b="support"]', budget),
        fees: $('[data-b="fees"]', budget),
        extra: $('[data-b="extra"]', budget),
      };
      function calcBudget() {
        ['people', 'support', 'fees', 'extra'].forEach(function (k) { bFields[k].classList.remove('is-invalid'); });
        bOut.classList.remove('is-err');
        var people = Number(bFields.people.value);
        if (!bFields.people.value || !isFinite(people) || people < 1 || people > 100 || Math.floor(people) !== people) {
          bFields.people.classList.add('is-invalid');
          bOut.textContent = 'Исправьте значение в выделенном поле.';
          bOut.classList.add('is-err');
          return;
        }
        var vals = {};
        var allFilled = true;
        ['support', 'fees', 'extra'].forEach(function (k) {
          var raw = String(bFields[k].value || '').trim();
          if (!raw) allFilled = false;
          var n = raw ? Number(raw.replace(',', '.')) : 0;
          if (raw && (!isFinite(n) || n < 0 || n > 1000000000)) {
            bFields[k].classList.add('is-invalid');
          }
          vals[k] = n;
        });
        if ($('.is-invalid', budget)) {
          bOut.textContent = 'Исправьте значение в выделенном поле.';
          bOut.classList.add('is-err');
          return;
        }
        if (!bFields.support.value.trim() && !bFields.fees.value.trim() && !bFields.extra.value.trim()) {
          bOut.textContent = 'Для расчёта введите хотя бы одну сумму.';
          bOut.classList.add('is-err');
          return;
        }
        var total = vals.support + vals.fees * people + vals.extra;
        var cur = bFields.currency.value || 'EUR';
        var fmt;
        try { fmt = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: cur }).format(total); }
        catch (err) { fmt = total.toFixed(2) + ' ' + cur; }
        bOut.textContent = (allFilled ? 'По вашей смете — ' : 'Промежуточный итог — ') + fmt;
      }
      if (bGo) bGo.addEventListener('click', function () { started = true; calcBudget(); });
      Object.keys(bFields).forEach(function (k) {
        bFields[k].addEventListener('input', function () { if (started) calcBudget(); });
        bFields[k].addEventListener('change', function () { if (started) calcBudget(); });
      });
    }
  }


  function initNavDrops() {
    document.querySelectorAll(".ex-nav-group .ex-nav-trigger").forEach(function (btn) {
      if (btn.getAttribute("data-nav-bound")) return;
      btn.setAttribute("data-nav-bound", "1");
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var grp = btn.closest(".ex-nav-group");
        var wasOpen = grp.classList.contains("is-open");
        document.querySelectorAll(".ex-nav-group.is-open").forEach(function (g) {
          g.classList.remove("is-open");
          var b = g.querySelector(".ex-nav-trigger");
          if (b) b.setAttribute("aria-expanded", "false");
        });
        if (!wasOpen) {
          grp.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".ex-nav-group")) {
        document.querySelectorAll(".ex-nav-group.is-open").forEach(function (g) {
          g.classList.remove("is-open");
          var b = g.querySelector(".ex-nav-trigger");
          if (b) b.setAttribute("aria-expanded", "false");
        });
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        document.querySelectorAll(".ex-nav-group.is-open").forEach(function (g) { g.classList.remove("is-open"); });
      }
    });
  }

  function init() {
    initChrome();
    initRank();
    initCatalog();
    initCompare();
    initBudgetCalc();
    initProgramCalc();
    initPathCalc();
    initQuiz();
    initCalcTabs();
    initCompanyRating();
    initExnodePage();
    initSplitDossier();
    initCompanyBudgetCalc();
    initCompanyProfile();
    initLeadForms();
    initNavDrops();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
