/* Knodin: client logic for hubs, academy, Q&A and interactive tools */
(function () {
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function money(n) {
    return '$' + String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function init() {
    /* 1. Country index search & filter */
    var stGrid = document.querySelector('[data-st-grid]');
    if (stGrid) {
      var stF = 'all', stQ = '';
      var stCards = Array.prototype.slice.call(stGrid.children);
      var stEmpty = document.querySelector('[data-st-empty]');
      var stRun = function () {
        var n = 0;
        stCards.forEach(function (c) {
          var ok = (stF === 'all' || (c.getAttribute('data-st-cat') || '').split(' ').indexOf(stF) !== -1) &&
            (!stQ || (c.getAttribute('data-st-name') || '').indexOf(stQ) !== -1);
          c.style.display = ok ? '' : 'none';
          if (ok) n++;
        });
        if (stEmpty) stEmpty.hidden = n > 0;
      };
      document.querySelectorAll('[data-st-filter]').forEach(function (b) {
        b.addEventListener('click', function () {
          document.querySelectorAll('[data-st-filter]').forEach(function (x) { x.classList.remove('is-active'); });
          b.classList.add('is-active');
          stF = b.getAttribute('data-st-filter');
          stRun();
        });
      });
      var stSearch = document.querySelector('[data-st-search]');
      if (stSearch) stSearch.addEventListener('input', function () { stQ = stSearch.value.trim().toLowerCase(); stRun(); });
    }

    /* 2. Academy category filter */
    var acCards = Array.prototype.slice.call(document.querySelectorAll('.xk-art-card[data-ac-cat]'));
    if (acCards.length) {
      document.querySelectorAll('[data-ac-filter]').forEach(function (b) {
        b.addEventListener('click', function () {
          document.querySelectorAll('[data-ac-filter]').forEach(function (x) { x.classList.remove('is-active'); });
          b.classList.add('is-active');
          var f = b.getAttribute('data-ac-filter');
          acCards.forEach(function (c) { c.style.display = (f === 'all' || c.getAttribute('data-ac-cat') === f) ? '' : 'none'; });
        });
      });
    }

    /* 3. Q&A category filter & search */
    var qWrap = document.querySelector('[data-q-wrap]');
    if (qWrap) {
      var qCat = 'all', qText = '';
      var qGroups = Array.prototype.slice.call(qWrap.querySelectorAll('.xk-qgroup'));
      var qEmpty = document.querySelector('[data-q-empty]');
      var qRun = function () {
        var total = 0;
        qGroups.forEach(function (g) {
          var okC = qCat === 'all' || g.getAttribute('data-q-cat') === qCat;
          var shown = 0;
          g.querySelectorAll('.xk-qitem').forEach(function (d) {
            var ok = okC && (!qText || (d.getAttribute('data-q-text') || '').indexOf(qText) !== -1);
            d.style.display = ok ? '' : 'none';
            if (ok) { shown++; if (qText) d.open = true; }
          });
          g.style.display = shown ? '' : 'none';
          total += shown;
        });
        if (qEmpty) qEmpty.hidden = total > 0;
      };
      document.querySelectorAll('[data-q-filter]').forEach(function (b) {
        b.addEventListener('click', function () {
          document.querySelectorAll('[data-q-filter]').forEach(function (x) { x.classList.remove('is-active'); });
          b.classList.add('is-active');
          qCat = b.getAttribute('data-q-filter');
          qRun();
        });
      });
      var qSearch = document.querySelector('[data-q-search]');
      if (qSearch) qSearch.addEventListener('input', function () { qText = qSearch.value.trim().toLowerCase(); qRun(); });
    }

    /* 4. Document checklist generator */
    var clOut = document.querySelector('[data-cl-out]');
    if (clOut) {
      var S = {
        goal: document.getElementById('cl-goal'),
        base: document.getElementById('cl-base'),
        fam: document.getElementById('cl-fam'),
        legal: document.getElementById('cl-legal'),
      };
      var LS = 'knodin-checklist-v1';
      var checked = {};
      try { checked = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { checked = {}; }
      var plainText = '';

      function build() {
        var goal = S.goal.value, base = S.base.value, fam = S.fam.value, legal = S.legal.value;
        var groups = [
          { title: '1. Паспорта и личные документы', items: [] },
          { title: '2. Справки, медицина и легализация', items: [] },
          { title: '3. Документы по вашему основанию', items: [] },
          { title: '4. Финансы, доход и происхождение средств', items: [] },
          { title: '5. Подача, сопровождение и логистика', items: [] },
        ];
        var add = function (gi, id, t, n) { groups[gi].items.push({ id: id, t: t, n: n }); };

        add(0, 'pass_main', 'Загранпаспорт главного заявителя', 'Срок действия не менее 6–12 мес. после окончания планируемого статуса, минимум 2 чистые страницы, хорошее состояние переплёта и фото');
        add(0, 'pass_old', 'Копии всех страниц + старые паспорта с визами', 'Ведомства часто проверяют историю поездок; приложите также национальный паспорт с нотариальным переводом, если требуется');

        add(1, 'crim', 'Справка о несудимости', 'Свежая — срок действия обычно 3–6 месяцев на дату подачи. Для длительно прожитых стран (часто 5 лет и более) справки могут требоваться из нескольких стран');
        add(1, 'medins', 'Медицинская страховка', 'Покрытие обычно от 30 000–50 000 евро, на весь срок визы или первого ВНЖ и на каждого заявителя');
        add(1, 'medcert', 'Медицинская справка (при требовании страны)', 'По официальной форме ведомства с печатью клиники и лечащего врача; проверьте срок действия (часто 1–3 месяца)');
        if (legal === 'apostille') {
          add(1, 'leg_ap', 'Апостиль на официальные документы', 'Проставляется в стране выдачи ДО перевода. Переводить нужно весь лист вместе со штампом апостиля. Не заламинируйте и не раскрепляйте!');
        } else {
          add(1, 'leg_cons', 'Полная консульская легализация', 'Цепочка: нотариус (для копий) → профильный орган / МИД → консульство принимающей страны. Сроки 3–8 недель — учтите их в датах истечения справок');
        }
        add(1, 'trans', 'Нотариально заверенный / присяжный перевод', 'Уточните, принимает ли ведомство иностранный нотариальный перевод или требуется местный присяжный (sworn) переводчик');

        if (base === 'income') {
          add(2, 'b_inc_contract', 'Договоры, подтверждающие пассивный доход', 'Договоры аренды, дивидендные решения акционеров, выплаты по облигациям с актуальными датами и печатями');
          add(2, 'b_inc_reg', 'Налоговые декларации', 'Декларация о доходах за последние 1–2 года с подтверждением уплаты налога на этот доход');
        } else if (base === 'remote') {
          add(2, 'b_rem_contract', 'Контракт на удалённую работу с зарубежной компанией', 'В договоре должно прямо следовать, что работа выполняется дистанционно и работодатель/клиент за пределами принимающей страны');
          add(2, 'b_rem_emp', 'Справка от работодателя и CV', 'Должность, оклад, стаж, разрешение работать из выбранной страны; для фрилансеров — договоры с клиентами и выписки о поступлениях за 6–12 мес.');
          add(2, 'b_rem_reg', 'Документы статуса фрилансера / ИП / ООО', 'Выписка из налогового реестра, свидетельство о регистрации бизнеса, если подаётесь как предприниматель');
        } else if (base === 'job') {
          add(2, 'b_job_offer', 'Трудовой договор или официальный job offer', 'Подписанный контракт с окладом не ниже порога программы, должностью и графиком');
          add(2, 'b_job_dipl', 'Диплом о высшем образовании и приложение', 'С нотариальной копией, апостилем/легализацией и переводом; для регулируемых профессий — признание квалификации');
          add(2, 'b_job_sponsor', 'Пакет приглашающего работодателя', 'Заявление компании-спонсора, выписка из торгового реестра, подтверждение отсутствия долгов по налогам и соцвзносам');
        } else if (base === 'business') {
          add(2, 'b_bus_plan', 'Бизнес-план на 1–3 года с финансовой моделью', 'Прогноз выручки, расходов, прибыли, налогов, денежных потоков и направления деятельности в стране');
          add(2, 'b_bus_reg', 'Регистрационные документы компании', 'Устав, выписка из реестра юрлиц, назначение директором, реестр акционеров, договор аренды офиса');
          add(2, 'b_bus_cap', 'Подтверждение уставного капитала и вложений', 'Платёжные поручения на счёт компании, договоры инвестирования, счета на оборудование; план местных рабочих мест');
        } else if (base === 'property') {
          add(2, 'b_prop_deal', 'Договор покупки / предварительный договор (SPA)', 'Объект соответствует минимальной стоимости программы; приложите кадастровые выписки и планы');
          add(2, 'b_prop_reg', 'Выписка из реестра недвижимости / право собственности', 'Подтверждение чистоты титула, отсутствия залогов и арестов, регистрация права в стране');
          add(2, 'b_prop_pay', 'Банковские поручения об оплате объекта', 'Переводы продавцу с личного счёта заявителя — не наличными и не от третьих лиц, если это запрещено программой');
        } else if (base === 'invest') {
          add(2, 'b_inv_doc', 'Договор инвестиции / депозита / паёв', 'Договор с банком или лицензированным фондом с указанием суммы и срока блокировки инвестиции');
          add(2, 'b_inv_cert', 'Сертификат подтверждения инвестиции', 'Официальное подтверждение банка или управляющего фондом о зачислении денег и сроке удержания');
          add(2, 'b_inv_flow', 'SWIFT-квитанции о переводе инвестиции', 'Подтверждения (MT103) о перечислении суммы с вашего собственного банковского счёта');
        } else if (base === 'pension') {
          add(2, 'b_pen_doc', 'Справка из пенсионного фонда о назначении пенсии', 'Официальный документ с указанием ежемесячного размера выплаты и вида пенсии');
          add(2, 'b_pen_flow', 'Выписки о зачислении пенсии за 6–12 месяцев', 'Показывают регулярность поступлений; дополнительные пожизненные выплаты тоже приложите');
        } else if (base === 'study') {
          add(2, 'b_stu_adm', 'Письмо о зачислении и договор с учебным заведением', 'Аккредитованный вуз/школа, программа обучения, длительность, дата начала занятий и очная форма');
          add(2, 'b_stu_fee', 'Оплата обучения (первого курса/семестра)', 'Платёжные поручения и квитанции вуза; многие страны требуют оплаты 50–100% годового обучения до подачи');
          add(2, 'b_stu_lang', 'Языковой сертификат (при требовании программы)', 'Сертификат из списка признанных экзаменов нужного уровня с датой в пределах допустимого срока');
        }

        if (base !== 'property' && base !== 'invest') {
          add(3, 'fin_bank', 'Выписки со счёта за последние 6–12 месяцев', 'С печатью банка или проверенной подписью, с остатком, покрывающим норматив с запасом 20–30%');
        }
        add(3, 'fin_soW', 'Документы происхождения средств (Source of Funds)', 'Цепочка откуда взялись деньги: договор продажи актива, декларация, наследство, трудовые договоры и накопления');
        add(3, 'fin_tax_res', 'Документы налогового резидентства', 'Справка о месте налогового учёта и декларации — запрашивают при проверке крупных средств');

        if (goal === 'vnzh') {
          add(2, 'g_vnzh_purpose', 'Пояснительное письмо и план проживания', 'Кратко опишите цель переезда, планируемый адрес и источник обеспечения — текст должен совпадать с анкетой');
        } else if (goal === 'pmzh') {
          add(2, 'g_pmzh_hist', 'Подтверждение непрерывности стажа ВНЖ', 'Копии всех карт ВНЖ, решений ведомства и выписки о пересечении границы за весь период проживания');
          add(2, 'g_pmzh_lang', 'Языковой сертификат и экзамен интеграции', 'Уровень зависит от закона страны — чаще A2–B1 по языку + тест на знание базовых законов');
          add(2, 'g_pmzh_tax', 'Справка об отсутствии налоговой задолженности', 'Местные налоговые декларации за период резидентства');
        } else if (goal === 'grazhdanstvo') {
          add(2, 'g_cit_hist', 'Полная история легального проживания', 'Копии всех документов статуса, справки о несудимости из стран проживания за 5–10 лет');
          add(2, 'g_cit_lang', 'Сертификат по языку и тест по истории/гражданству', 'Утверждённый экзамен центра сертификации языка; срок действия сертификата на дату подачи');
          add(2, 'g_cit_crim2', 'Повторные справки о несудимости из всех стран проживания', 'На финальном этапе проверяют судимости глубже, чем на ВНЖ — не сдавайте просроченные справки');
        } else {
          add(2, 'g_vis_route', 'Маршрутная бронь, обратные билеты и бронь жилья', 'Визу в Шенген просите в страну, где больше всего ночёвок, а не просто страну первого пересадочного перелёта');
          add(2, 'g_vis_ties', 'Подтверждение связи с родиной (для визы)', 'Справка с работы с сохранением должности, документы на недвижимость — снижают подозрение в невозвращении');
        }

        if (fam !== 'solo') {
          add(0, 'fam_marriage', 'Свидетельство о браке с легализацией и переводом', 'Свежая выписка/дубликат по правилам страны; проверьте совпадение фамилий в паспортах');
          add(3, 'fam_inc_extra', 'Подтверждение повышенного дохода на супруга', 'Финансовый порог увеличивается на фиксированный процент на каждого члена семьи');
          add(1, 'fam_ins_extra', 'Страховой полис на супруга(у)', 'С теми же условиями покрытия и сроками, что и у главного заявителя');
        }
        if (fam === 'family') {
          add(0, 'fam_birth', 'Свидетельства о рождении каждого ребёнка с легализацией', 'С апостилем/консульской легализацией и заверенным переводом');
          add(0, 'fam_consent', 'Нотариальное согласие второго родителя на выезд', 'Если ребёнок едет с одним родителем или оформляется одним — с переводом; при разводе — решение суда');
          add(3, 'fam_inc_kids', 'Финансовый порог на детей + страховки каждому', 'Повышенная сумма средств и страховой полис на каждого ребёнка');
          add(2, 'fam_school', 'Справка с места учёбы и переведённые табели', 'Для записи в новую школу и подтверждения статуса иждивенца для совершеннолетних детей');
        }

        add(4, 'adm_form', 'Заполненная анкета заявителя (официальная форма)', 'Поля без пустых строк (N/A где не применимо), подписи в нужных местах; сохраните копию анкеты');
        add(4, 'adm_photo', 'Фотографии по стандарту страны', 'Проверьте размер и фон — у каждой страны свои требования; фото свежее 6 месяцев');
        add(4, 'adm_fee', 'Квитанции об оплате государственных пошлин', 'С правильным кодом платежа и номером паспорта — сохраняйте оригиналы');
        add(4, 'adm_copies', 'Полный дубликат поданного пакета и календарь дат', 'Сохраните копию всего пакета и трек-номера; отметьте дату биометрии, окончания карты и старта продления (за 90 дней)');

        totalRender(groups);
      }

      function totalRender(groups) {
        var total = 0, done = 0;
        plainText = '';
        var html = '';
        groups.forEach(function (gr) {
          if (!gr.items.length) return;
          html += '<div class="xk-cl-group ex-text-card"><h2>' + escHtml(gr.title) + '</h2><ul class="xk-cl-list">';
          gr.items.forEach(function (it) {
            total++;
            var isOn = !!checked[it.id];
            if (isOn) done++;
            html += '<li class="xk-cl-item' + (isOn ? ' is-done' : '') + '"><label><input type="checkbox" data-cl-id="' + escHtml(it.id) + '"' + (isOn ? ' checked' : '') + '><span><b>' +
              escHtml(it.t) + '</b><small>' + escHtml(it.n) + '</small></span></label></li>';
            plainText += (plainText ? '\n' : '') + (isOn ? '[x] ' : '[ ] ') + it.t + ' — ' + it.n;
          });
          html += '</ul></div>';
        });
        clOut.innerHTML = html;
        var pct = total ? Math.round(done / total * 100) : 0;
        var bar = document.querySelector('[data-cl-bar]');
        if (bar) bar.style.width = pct + '%';
        var cntEl = document.querySelector('[data-cl-count]');
        if (cntEl) cntEl.textContent = 'Готово: ' + done + ' из ' + total + ' (' + pct + '%)';
        clOut.querySelectorAll('[data-cl-id]').forEach(function (cb) {
          cb.addEventListener('change', function () {
            checked[cb.getAttribute('data-cl-id')] = cb.checked;
            try { localStorage.setItem(LS, JSON.stringify(checked)); } catch (e) {}
            var li = cb.closest('.xk-cl-item');
            if (li) li.classList.toggle('is-done', cb.checked);
            var tot = 0, dn = 0, txt = '';
            clOut.querySelectorAll('[data-cl-id]').forEach(function (c2) {
              tot++;
              var on = !!checked[c2.getAttribute('data-cl-id')];
              if (on) dn++;
              var itemB = c2.closest('.xk-cl-item');
              var title = itemB ? itemB.querySelector('b').textContent : '';
              var note = itemB ? itemB.querySelector('small').textContent : '';
              txt += (txt ? '\n' : '') + (on ? '[x] ' : '[ ] ') + title + ' — ' + note;
            });
            plainText = txt;
            var p2 = tot ? Math.round(dn / tot * 100) : 0;
            if (bar) bar.style.width = p2 + '%';
            if (cntEl) cntEl.textContent = 'Готово: ' + dn + ' из ' + tot + ' (' + p2 + '%)';
          });
        });
      }

      Object.keys(S).forEach(function (k) { if (S[k]) S[k].addEventListener('change', build); });
      build();

      var copyBtn = document.querySelector('[data-cl-copy]');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        var txt = 'Чек-лист Knodin\n\n' + plainText;
        var btn = this;
        var ok = function () { var old = btn.textContent; btn.textContent = 'Скопировано ✓'; setTimeout(function () { btn.textContent = old; }, 2000); };
        var fallback = function () {
          var ta = document.createElement('textarea');
          ta.value = txt; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); ok(); } catch (e) {}
          ta.remove();
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fallback);
        else fallback();
      });
      var prBtn = document.querySelector('[data-cl-print]');
      if (prBtn) prBtn.addEventListener('click', function () { window.print(); });
      var rsBtn = document.querySelector('[data-cl-reset]');
      if (rsBtn) rsBtn.addEventListener('click', function () {
        checked = {};
        try { localStorage.removeItem(LS); } catch (e) {}
        build();
      });
    }

    /* 5. Program & company podbor */
    var pbOut = document.querySelector('[data-pb-out]');
    if (pbOut && window.__PB_PROGS) {
      var P = window.__PB_PROGS, C = window.__PB_COS || [];
      var lblCat = { vnzh: 'ВНЖ', pmzh: 'ПМЖ', grazhdanstvo: 'Гражданство', vizy: 'Визы' };
      var runPb = function () {
        var goal = document.getElementById('pb-goal').value;
        var maxB = Number(document.getElementById('pb-budget').value);
        var req = document.getElementById('pb-req').value;
        var stay = document.getElementById('pb-stay').value;
        var maxT = Number(document.getElementById('pb-term').value);

        function match(p, strict) {
          if (p.cat !== goal || p.budget > maxB) return false;
          if (strict) {
            if (maxT > 0 && p.term > maxT) return false;
            if (stay === 'none' && p.stay === 'full') return false;
            if (stay !== 'any' && stay !== 'none' && p.stay === 'none') return false;
          }
          return true;
        }
        var list = P.filter(function (p) { return match(p, true); });
        list.forEach(function (p) {
          var sc = p.score * 2;
          if (req !== 'any' && p.reqs.indexOf(req) !== -1) sc += 35;
          if (stay === 'none' && p.stay === 'none') sc += 18;
          if (p.budget <= maxB * 0.6) sc += 8;
          p._m = sc;
        });
        list.sort(function (a, b) { return b._m - a._m; });
        var fallback = [];
        if (list.length < 3) {
          var ids = {};
          list.forEach(function (p) { ids[p.slug] = 1; });
          fallback = P.filter(function (p) { return p.cat === goal && !ids[p.slug] && p.budget <= maxB * 1.5; })
            .sort(function (a, b) { return b.score - a.score; }).slice(0, 3 - list.length);
        }
        var show = list.slice(0, 9).concat(fallback);
        var countrySet = {};
        show.forEach(function (p) { countrySet[p.country] = 1; });

        var html = '<div class="xk-pb-summary"><b>По строгим фильтрам: ' + list.length + ' программ</b><span>' +
          (list.length ? 'Показываем лучшие совпадения' + (fallback.length ? '; дополнительно — близкие по бюджету варианты' : '') :
            'Под строгие ограничения программ нет — показываем сильные варианты выбранного статуса с близким бюджетом или без ограничения по сроку') + '</span></div>';

        if (show.length) {
          html += '<div class="xk-prog-grid">';
          show.forEach(function (p) {
            var link = p.cslug ? '/strany/' + p.cslug + '/' : '/programma/' + p.slug + '/';
            html += '<article class="xk-prog-card"><div class="xk-prog-top"><span class="chip">' + escHtml(lblCat[p.cat] || p.cat) + ' · ' + escHtml(p.country) +
              '</span><span class="xk-prog-score">Балл <b>' + Number(p.score).toFixed(1) + '</b></span></div>' +
              '<h3><a href="/programma/' + escHtml(p.slug) + '/">' + escHtml(p.title) + '</a></h3><p class="xk-prog-sum">' + escHtml(p.summary) + '</p>' +
              '<div class="xk-prog-meta"><div><span>Бюджет пакета</span><b>' + money(p.budget) + '</b></div><div><span>Срок</span><b>' + escHtml(p.term_label) + '</b></div></div>' +
              '<div class="xk-prog-tags">' + (p.pmzh ? '<span>до ПМЖ ~' + p.pmzh + ' г.</span>' : '') + (p.cit ? '<span>до гражданства ~' + p.cit + ' г.</span>' : '') +
              (p.family ? '<span>с семьёй</span>' : '') + '</div>' +
              '<div class="xk-cta-row xk-cta-compact"><a class="ex-btn ex-btn-sm" href="/programma/' + escHtml(p.slug) + '/">Подробнее</a>' +
              (p.cslug ? '<a class="ex-btn ex-btn-ghost ex-btn-sm" href="' + link + '">' + escHtml(p.country) + '</a>' : '') + '</div></article>';
          });
          html += '</div>';
        } else {
          html += '<div class="ex-text-card"><p>По этому статусу программы в подборке не найдены — расширьте бюджет или <a href="/kompanii/">посмотрите компании</a>.</p></div>';
        }

        var cs = C.filter(function (c) { return c.cats.indexOf(goal) !== -1; }).map(function (c) {
          var hit = c.countries.filter(function (n) { return countrySet[n]; }).length;
          return { c: c, s: c.rating * 10 + hit * 12 };
        }).sort(function (a, b) { return b.s - a.s; }).slice(0, 6);

        if (cs.length) {
          html += '<section class="ex-seo-sec" style="margin-top:28px"><h2>Подходящие компании по направлению «' + escHtml(lblCat[goal] || '') + '»</h2><div class="xk-mini-co-grid">';
          cs.forEach(function (x) {
            var c = x.c;
            html += '<a class="xk-mini-co" href="/kompanii/' + escHtml(c.slug) + '/"><img src="' + escHtml(c.logo) + '" alt="" width="42" height="42"><div class="xk-mini-co-b"><b>' +
              escHtml(c.name) + '</b><span>Рейтинг ' + Number(c.rating).toFixed(1) + ' · ' + c.revs + ' отзывов</span><small>' + escHtml(c.priceLabel) + ' · ' + escHtml(c.termLabel) + '</small></div></a>';
          });
          html += '</div></section>';
        }
        pbOut.innerHTML = html;
      };
      ['pb-goal', 'pb-budget', 'pb-req', 'pb-stay', 'pb-term'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('change', runPb);
      });
      runPb();
    }

    /* 6. Company comparison */
    var cmpPicks = document.querySelector('[data-cmp-picks]');
    var cmpOut = document.querySelector('[data-cmp-out]');
    if (cmpPicks && cmpOut && window.__CMP_COS) {
      var CC = window.__CMP_COS;
      var sel = CC.slice(0, 3).map(function (c) { return c.slug; });
      var clbl = { vnzh: 'ВНЖ', pmzh: 'ПМЖ', grazhdanstvo: 'Гражданство', vizy: 'Визы' };
      var renderCmp = function () {
        cmpPicks.innerHTML = '<div class="xk-cmp-chips">' + CC.map(function (c) {
          var on = sel.indexOf(c.slug) !== -1;
          return '<button type="button" class="chip' + (on ? ' is-active' : '') + '" data-cmp-pick="' + escHtml(c.slug) + '">' + escHtml(c.name) + '</button>';
        }).join('') + '</div><small class="xk-muted">Выбрано: ' + sel.length + ' из 4 · кликните по названию, чтобы добавить или убрать компанию</small>';

        var chosen = sel.map(function (s) { return CC.find(function (c) { return c.slug === s; }); }).filter(Boolean);
        function row(label, fn) { return '<tr><th>' + label + '</th>' + chosen.map(function (c) { return '<td>' + fn(c) + '</td>'; }).join('') + '</tr>'; }

        var h = '<div class="xk-table-wrap ex-text-card xk-cmp-tcard"><table class="xk-table xk-cmp-table"><thead><tr><th>Параметр</th>' +
          chosen.map(function (c) {
            return '<th><div class="xk-cmp-co"><img src="' + escHtml(c.logo) + '" alt="" width="36" height="36"><a href="/kompanii/' + escHtml(c.slug) + '/">' + escHtml(c.name) + '</a></div></th>';
          }).join('') + '</tr></thead><tbody>' +
          row('Место в общем рейтинге', function (c) { return '<b>№ ' + c.rank + '</b>'; }) +
          row('Оценка клиентов', function (c) { return '<b>' + Number(c.rating).toFixed(1) + '</b> / 5'; }) +
          row('Количество отзывов', function (c) { return c.revs + ' по ВНЖ'; }) +
          row('Стоимость «от»', function (c) { return escHtml(c.priceLabel); }) +
          row('Срок оформления', function (c) { return escHtml(c.termLabel); }) +
          row('Стран работы', function (c) { return c.countries; }) +
          row('Услуг в профиле', function (c) { return c.servicesCount; }) +
          row('Направления', function (c) { return c.cats.map(function (k) { return '<span class="chip">' + (clbl[k] || k) + '</span>'; }).join(' '); }) +
          row('Профиль и услуги', function (c) { return '<small>' + escHtml(c.services.join(' · ')) + '</small>'; }) +
          row('Ссылка', function (c) { return '<a class="ex-btn ex-btn-sm" href="/kompanii/' + escHtml(c.slug) + '/">Открыть профиль</a>'; }) +
          '</tbody></table></div>';
        cmpOut.innerHTML = h;

        cmpPicks.querySelectorAll('[data-cmp-pick]').forEach(function (b) {
          b.addEventListener('click', function () {
            var s = b.getAttribute('data-cmp-pick'), i = sel.indexOf(s);
            if (i !== -1) { if (sel.length > 1) sel.splice(i, 1); }
            else { if (sel.length >= 4) sel.shift(); sel.push(s); }
            renderCmp();
          });
        });
      };
      renderCmp();
    }

  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
