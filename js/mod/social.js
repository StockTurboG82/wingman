/* WINGMAN — Charisma module (social)
   Subtabs: Ladder | Log | Openers | Tips
   Stores: 'social.ladder' {counts:{}} · 'social.log' [{id,date,type,note,rating}]
   Data:   DATA.CONVO_STARTERS · DATA.TIPS
*/
(function () {
  'use strict';

  /* ---------------- constants ---------------- */

  var LADDER = [
    { text: 'Make eye contact and nod or smile at 3 strangers', target: 3 },
    { text: "Say good morning / how's it going to 5 people", target: 5 },
    { text: 'Give a genuine compliment to a stranger', target: 3 },
    { text: 'Ask a stranger a question beyond directions', target: 3 },
    { text: 'Hold a 2+ minute conversation with someone new', target: 3 },
    { text: 'Tell a story to a group and hold their attention', target: 2 },
    { text: 'Get a number or social handle from someone new', target: 2 },
    { text: 'Invite someone to concrete plans within 48 hours', target: 2 },
    { text: 'Host or organize a hangout yourself', target: 1 },
    { text: 'Approach someone you find attractive and open honestly', target: 3 },
    { text: 'Speak up or present in front of 10+ people', target: 1 },
    { text: 'Go to an event alone and leave with 2 new contacts', target: 1 }
  ];

  var LOG_TYPES = ['compliment', 'conversation', 'approach', 'event', 'date', 'network'];

  var OPENER_CONTEXTS = ['anywhere', 'gym', 'work', 'party', 'date', 'online'];

  var TIP_CATS = ['body-language', 'social', 'dating', 'texting', 'confidence'];

  var RATING_WORDS = ['Rough', 'Shaky', 'Decent', 'Solid', 'Nailed it'];

  /* ---------------- module state (UI only, not persisted) ---------------- */

  var activeTab = 'ladder';
  var openerCtx = 'anywhere';
  var tipCat = 'body-language';
  var dealtOpener = null;   // last dealt starter text
  var currentTip = null;    // last shown tip text

  /* ---------------- store helpers ---------------- */

  function getLadder() {
    var st = Store.get('social.ladder', { counts: {} });
    if (!st || typeof st !== 'object') st = { counts: {} };
    if (!st.counts || typeof st.counts !== 'object') st.counts = {};
    return st;
  }

  function getLog() {
    var log = Store.get('social.log', []);
    return Array.isArray(log) ? log : [];
  }

  function stepCount(counts, i) {
    var n = Number(counts[i]);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function clearedCount(counts) {
    var n = 0;
    for (var i = 0; i < LADDER.length; i++) {
      if (stepCount(counts, i) >= LADDER[i].target) n++;
    }
    return n;
  }

  function currentStepIndex(counts) {
    for (var i = 0; i < LADDER.length; i++) {
      if (stepCount(counts, i) < LADDER[i].target) return i;
    }
    return -1; // all cleared
  }

  /* ---------------- misc helpers ---------------- */

  function pretty(s) {
    s = String(s || '').replace(/-/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function pickRandom(pool, avoidText) {
    if (!pool.length) return null;
    if (pool.length > 1 && avoidText != null) {
      var filtered = pool.filter(function (x) { return x.text !== avoidText; });
      if (filtered.length) pool = filtered;
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function sample(pool, n, avoidText) {
    var copy = pool.filter(function (x) { return x.text !== avoidText; });
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = copy[i]; copy[i] = copy[j]; copy[j] = t;
    }
    return copy.slice(0, n);
  }

  function entryWeek(e) {
    if (!e || typeof e.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return '';
    try { return weekKey(keyToDate(e.date)); } catch (err) { return ''; }
  }

  /* ================= LADDER ================= */

  function renderLadder(box) {
    box.innerHTML = '';
    var st = getLadder();
    var counts = st.counts;
    var cleared = clearedCount(counts);
    var cur = currentStepIndex(counts);
    var pct = Math.round((cleared / LADDER.length) * 100);

    // header / overall progress
    var headTitle = cur === -1 ? 'Ladder complete' : 'Step ' + (cur + 1) + ' of 12';
    var headSub = cur === -1
      ? 'Every rung, climbed. Social courage: certified.'
      : 'One rung at a time. Reps beat theory — go get yours.';
    box.appendChild(UI.html(
      '<div class="card">' +
        '<div class="row-between">' +
          '<div class="card-title">' + esc(headTitle) + '</div>' +
          '<span class="badge ' + (cleared > 0 ? 'badge-gold' : '') + '">' + cleared + '/12 cleared</span>' +
        '</div>' +
        '<div class="progress mt-1"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="card-sub mt-1">' + esc(headSub) + '</div>' +
      '</div>'
    ));

    // current step — the big card
    if (cur === -1) {
      var doneCard = UI.html(
        '<div class="card center" style="border-color:var(--gold)">' +
          '<div style="font-size:44px">🏆</div>' +
          '<div class="card-title gold mt-1">Confidence Ladder: complete</div>' +
          '<p class="muted small mt-1">From nodding at strangers to walking into rooms solo — you did every rep. ' +
          'Keep the edge sharp: log your interactions and keep dealing openers.</p>' +
        '</div>'
      );
      box.appendChild(doneCard);
    } else {
      var step = LADDER[cur];
      var have = stepCount(counts, cur);
      var stepPct = Math.round((have / step.target) * 100);
      var card = UI.html(
        '<div class="card" style="border-color:var(--gold)">' +
          '<span class="pill" style="background:var(--gold-soft);color:var(--gold)">Current objective</span>' +
          '<div class="mt-1" style="font-size:17px;font-weight:700;line-height:1.35">' + esc(step.text) + '</div>' +
          '<div class="row-between mt-2">' +
            '<span class="muted small">' + have + '/' + step.target + ' this step</span>' +
            '<span class="muted small">+25 XP on clear</span>' +
          '</div>' +
          '<div class="progress mt-1"><div class="progress-fill" style="width:' + stepPct + '%"></div></div>' +
          '<button class="btn btn-primary btn-block mt-2">+1 done</button>' +
        '</div>'
      );
      card.querySelector('button').addEventListener('click', function () {
        var st2 = getLadder();
        var c = st2.counts;
        var idx = currentStepIndex(c);
        if (idx === -1) { renderLadder(box); return; }
        c[idx] = stepCount(c, idx) + 1;
        Store.set('social.ladder', st2);
        if (stepCount(c, idx) >= LADDER[idx].target) {
          UI.toast('Step cleared', 'success');
          Gamify.addXP(25, 'Ladder step cleared');
          var clearedNow = clearedCount(c);
          if (clearedNow >= 6) Gamify.unlock('ladder-half');
          if (clearedNow >= LADDER.length) {
            Gamify.unlock('ladder-complete');
            UI.modal({
              title: 'LADDER COMPLETE',
              content:
                '<div class="center stack">' +
                  '<div style="font-size:56px">🏆</div>' +
                  '<div class="big-num gold">All 12 steps</div>' +
                  '<p class="muted">You climbed the whole thing — eye contact to owning the room. ' +
                  'Social courage isn\'t a gift, it\'s a skill. You just proved you\'ve got it.</p>' +
                '</div>',
              actions: [{ label: 'Roger that', class: 'btn-primary', onClick: function (close) { close(); } }]
            });
          }
        } else {
          UI.toast('Logged. Keep going.', 'success');
        }
        renderLadder(box);
      });
      box.appendChild(card);
    }

    // the road: cleared ✓ rows above (compact), locked 🔒 rows below
    var roadCard = UI.html('<div class="card"><div class="card-title">The road</div></div>');
    LADDER.forEach(function (s, i) {
      var row;
      var isCleared = stepCount(counts, i) >= s.target;
      if (isCleared) {
        row = UI.html(
          '<div class="list-item">' +
            '<span class="green" style="font-weight:800">✓</span>' +
            '<div style="flex:1"><div class="list-item-sub" style="text-decoration:line-through">' +
              (i + 1) + '. ' + esc(s.text) + '</div></div>' +
          '</div>'
        );
      } else if (i === cur) {
        row = UI.html(
          '<div class="list-item">' +
            '<span class="gold" style="font-weight:800">▶</span>' +
            '<div style="flex:1"><div class="list-item-title gold small">' +
              (i + 1) + '. ' + esc(s.text) + '</div></div>' +
            '<span class="pill">now</span>' +
          '</div>'
        );
      } else {
        row = UI.html(
          '<div class="list-item" style="opacity:0.45">' +
            '<span>🔒</span>' +
            '<div style="flex:1"><div class="list-item-sub">' + (i + 1) + '. ' + esc(s.text) + '</div></div>' +
            '<span class="muted small">×' + s.target + '</span>' +
          '</div>'
        );
      }
      roadCard.appendChild(row);
    });
    box.appendChild(roadCard);
  }

  /* ================= LOG ================= */

  function renderLog(box) {
    box.innerHTML = '';
    var log = getLog();

    var thisWk = weekKey();
    var lastWk = weekKey(keyToDate(addDays(todayKey(), -7)));
    var nThis = 0, nLast = 0;
    log.forEach(function (e) {
      var wk = entryWeek(e);
      if (wk === thisWk) nThis++;
      else if (wk === lastWk) nLast++;
    });

    var diff = nThis - nLast;
    var deltaHtml;
    if (diff > 0) deltaHtml = '<span class="green">↑ ' + diff + ' more than last week</span>';
    else if (diff < 0) deltaHtml = '<span class="red">↓ ' + (-diff) + ' fewer than last week</span>';
    else deltaHtml = '<span class="muted">Dead even with last week</span>';

    box.appendChild(UI.html(
      '<div class="card">' +
        '<div class="stats-row">' +
          '<div class="stat-card"><div class="stat-value">' + nThis + '</div><div class="stat-label">This week</div></div>' +
          '<div class="stat-card"><div class="stat-value" style="color:var(--muted)">' + nLast + '</div><div class="stat-label">Last week</div></div>' +
        '</div>' +
        '<div class="center small mt-1">' + deltaHtml + '</div>' +
      '</div>'
    ));

    var logBtn = UI.html('<button class="btn btn-primary btn-block mb-2">Log interaction</button>');
    logBtn.addEventListener('click', function () { openLogModal(box); });
    box.appendChild(logBtn);

    if (!log.length) {
      box.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">🗣️</span>' +
        'No reps on the board yet.<br>Talk to one person today — then come log it.</div>'
      ));
      return;
    }

    var listCard = UI.html('<div class="card"><div class="card-title">Rep history</div></div>');
    var entries = log.slice().reverse();
    entries.sort(function (a, b) {
      return String((b && b.date) || '').localeCompare(String((a && a.date) || ''));
    });
    entries.forEach(function (e) {
      if (!e || !e.id) return;
      var rating = Number(e.rating);
      var ratingHtml = (rating >= 1 && rating <= 5)
        ? '<span class="small ' + (rating >= 4 ? 'green' : rating <= 2 ? 'red' : 'gold') + '" style="font-weight:700">' + rating + '/5</span>'
        : '';
      var noteHtml = e.note ? '<div class="list-item-sub mt-1">' + esc(e.note) + '</div>' : '';
      var row = UI.html(
        '<div class="list-item">' +
          '<div style="flex:1;min-width:0">' +
            '<div class="row">' +
              '<span class="pill">' + esc(e.type || 'social') + '</span>' +
              ratingHtml +
              '<span class="muted small right">' + esc(e.date ? fmtShort(e.date) : '') + '</span>' +
            '</div>' +
            noteHtml +
          '</div>' +
          '<button class="btn btn-ghost btn-sm" style="color:var(--muted)" aria-label="Delete entry">✕</button>' +
        '</div>'
      );
      row.querySelector('button').addEventListener('click', function () {
        UI.confirm('Delete this entry? The rep still happened — but it comes off the record.',
          { danger: true, okLabel: 'Delete' }
        ).then(function (ok) {
          if (!ok) return;
          var fresh = getLog().filter(function (x) { return x && x.id !== e.id; });
          Store.set('social.log', fresh);
          UI.toast('Entry deleted');
          renderLog(box);
        });
      });
      listCard.appendChild(row);
    });
    box.appendChild(listCard);
  }

  function openLogModal(box) {
    var rating = 3;

    var body = document.createElement('div');

    var typeField = UI.html(
      '<div class="field"><label class="label">Type</label>' +
        '<select class="select">' +
          LOG_TYPES.map(function (t) {
            return '<option value="' + t + '"' + (t === 'conversation' ? ' selected' : '') + '>' + pretty(t) + '</option>';
          }).join('') +
        '</select>' +
      '</div>'
    );
    body.appendChild(typeField);

    var noteField = UI.html(
      '<div class="field"><label class="label">Note</label>' +
        '<input class="input" maxlength="200" placeholder="What happened?">' +
      '</div>'
    );
    body.appendChild(noteField);

    var ratingField = UI.html(
      '<div class="field"><label class="label">How did it go?</label>' +
        '<div class="row">' +
          [1, 2, 3, 4, 5].map(function (n) {
            return '<button type="button" class="chip' + (n === rating ? ' active' : '') + '" data-r="' + n + '" style="flex:1;text-align:center">' + n + '</button>';
          }).join('') +
        '</div>' +
        '<div class="muted small center rating-word">' + RATING_WORDS[rating - 1] + '</div>' +
      '</div>'
    );
    var chips = ratingField.querySelectorAll('.chip');
    var word = ratingField.querySelector('.rating-word');
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        rating = Number(ch.dataset.r);
        chips.forEach(function (c) { c.classList.toggle('active', c === ch); });
        word.textContent = RATING_WORDS[rating - 1];
      });
    });
    body.appendChild(ratingField);

    UI.modal({
      title: 'Log interaction',
      content: body,
      actions: [
        { label: 'Cancel', class: 'btn-ghost', onClick: function (close) { close(); } },
        {
          label: 'Log it', class: 'btn-primary',
          onClick: function (close) {
            var type = typeField.querySelector('select').value;
            if (LOG_TYPES.indexOf(type) === -1) type = 'conversation';
            var note = noteField.querySelector('input').value.trim();
            var log = getLog();
            log.push({ id: uid(), date: todayKey(), type: type, note: note, rating: rating });
            Store.set('social.log', log);
            close();
            Gamify.addXP(10, 'Social rep');
            Gamify.unlock('social-first');
            if (log.length >= 50) Gamify.unlock('social-50');
            renderLog(box);
          }
        }
      ]
    });
  }

  /* ================= OPENERS ================= */

  function openerPool() {
    var starters = (window.DATA && DATA.CONVO_STARTERS) || [];
    if (!Array.isArray(starters)) starters = [];
    starters = starters.filter(function (s) { return s && s.text; });
    if (openerCtx === 'anywhere') {
      return starters.filter(function (s) { return s.context === 'anywhere'; });
    }
    return starters.filter(function (s) { return s.context === openerCtx || s.context === 'anywhere'; });
  }

  function renderOpeners(box) {
    box.innerHTML = '';

    // context chips
    var chipRow = UI.html('<div class="h-scroll mb-2"></div>');
    OPENER_CONTEXTS.forEach(function (ctx) {
      var ch = UI.html('<button class="chip' + (ctx === openerCtx ? ' active' : '') + '">' + esc(pretty(ctx)) + '</button>');
      ch.addEventListener('click', function () {
        openerCtx = ctx;
        dealtOpener = null; // fresh deal for a fresh room
        renderOpeners(box);
      });
      chipRow.appendChild(ch);
    });
    box.appendChild(chipRow);

    var pool = openerPool();
    if (!pool.length) {
      box.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">🃏</span>' +
        'The deck is empty for this one.<br>Try another context — or just say hi. That always works.</div>'
      ));
      return;
    }

    // deal (keep last if still valid for this pool)
    var current = null;
    if (dealtOpener) {
      current = pool.filter(function (s) { return s.text === dealtOpener; })[0] || null;
    }
    if (!current) {
      current = pickRandom(pool, dealtOpener);
      dealtOpener = current ? current.text : null;
    }

    if (current) {
      box.appendChild(UI.html(
        '<div class="card">' +
          '<div class="quote">' +
            '<div class="quote-text">' + esc(current.text) + '</div>' +
            '<div class="quote-author">' + esc(pretty(current.context || 'anywhere')) + ' opener — say it like you mean it</div>' +
          '</div>' +
        '</div>'
      ));
    }

    var dealBtn = UI.html('<button class="btn btn-primary btn-block mb-2">🎲 Deal me one</button>');
    dealBtn.addEventListener('click', function () {
      var next = pickRandom(openerPool(), dealtOpener);
      dealtOpener = next ? next.text : null;
      renderOpeners(box);
    });
    box.appendChild(dealBtn);

    // three more from the deck
    var extras = sample(pool, 3, dealtOpener);
    if (extras.length) {
      var moreCard = UI.html('<div class="card"><div class="card-title">More in the deck</div></div>');
      extras.forEach(function (s) {
        moreCard.appendChild(UI.html(
          '<div class="list-item">' +
            '<div style="flex:1"><div class="list-item-sub">' + esc(s.text) + '</div></div>' +
            '<span class="pill">' + esc(s.context || 'anywhere') + '</span>' +
          '</div>'
        ));
      });
      box.appendChild(moreCard);
    }
  }

  /* ================= TIPS ================= */

  function tipPool() {
    var tips = (window.DATA && DATA.TIPS) || [];
    if (!Array.isArray(tips)) tips = [];
    return tips.filter(function (t) { return t && t.text && t.category === tipCat; });
  }

  function renderTips(box) {
    box.innerHTML = '';

    var chipRow = UI.html('<div class="h-scroll mb-2"></div>');
    TIP_CATS.forEach(function (cat) {
      var ch = UI.html('<button class="chip' + (cat === tipCat ? ' active' : '') + '">' + esc(pretty(cat)) + '</button>');
      ch.addEventListener('click', function () {
        tipCat = cat;
        currentTip = null;
        renderTips(box);
      });
      chipRow.appendChild(ch);
    });
    box.appendChild(chipRow);

    var pool = tipPool();
    if (!pool.length) {
      box.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">💡</span>' +
        'No tips filed under this yet.<br>Pick another category and keep sharpening.</div>'
      ));
      return;
    }

    var tip = null;
    if (currentTip) {
      tip = pool.filter(function (t) { return t.text === currentTip; })[0] || null;
    }
    if (!tip) {
      tip = pickRandom(pool, currentTip);
      currentTip = tip ? tip.text : null;
    }

    var card = UI.html(
      '<div class="card">' +
        '<span class="pill" style="background:var(--gold-soft);color:var(--gold)">' + esc(pretty(tipCat)) + '</span>' +
        '<div class="mt-1" style="font-size:15.5px;line-height:1.5">' + esc(tip.text) + '</div>' +
        '<button class="btn btn-ghost btn-block mt-2">Another</button>' +
      '</div>'
    );
    card.querySelector('button').addEventListener('click', function () {
      var next = pickRandom(tipPool(), currentTip);
      currentTip = next ? next.text : null;
      renderTips(box);
    });
    box.appendChild(card);

    box.appendChild(UI.html(
      '<p class="muted small center">Read it. Use it once today. That\'s how it sticks.</p>'
    ));
  }

  /* ================= shell ================= */

  var TABS = [
    { id: 'ladder', label: 'Ladder', render: renderLadder },
    { id: 'log', label: 'Log', render: renderLog },
    { id: 'openers', label: 'Openers', render: renderOpeners },
    { id: 'tips', label: 'Tips', render: renderTips }
  ];

  function render(container) {
    container.innerHTML = '';

    var subtabs = UI.html('<div class="subtabs"></div>');
    var content = UI.html('<div></div>');

    TABS.forEach(function (t) {
      var b = UI.html('<button class="subtab' + (t.id === activeTab ? ' active' : '') + '">' + esc(t.label) + '</button>');
      b.addEventListener('click', function () {
        activeTab = t.id;
        subtabs.querySelectorAll('.subtab').forEach(function (s, i) {
          s.classList.toggle('active', TABS[i].id === activeTab);
        });
        t.render(content);
      });
      subtabs.appendChild(b);
    });

    container.appendChild(subtabs);
    container.appendChild(content);

    var tab = TABS.filter(function (t) { return t.id === activeTab; })[0] || TABS[0];
    tab.render(content);
  }

  App.registerModule({
    id: 'social',
    title: 'Charisma',
    icon: '🗣️',
    order: 6,
    primary: false,
    render: render
  });
})();
