/* WINGMAN — Settings module: profile, preferences, reminders, data, danger zone */
(function () {
  'use strict';

  /* ---------------- state helpers ---------------- */

  function getProfile() {
    var p = Store.get('profile', null);
    if (!p || typeof p !== 'object') p = {};
    return {
      name: typeof p.name === 'string' ? p.name : '',
      callsign: typeof p.callsign === 'string' ? p.callsign : '',
      createdAt: p.createdAt || todayKey()
    };
  }

  function getSettings() {
    var s = Store.get('settings', null);
    if (!s || typeof s !== 'object') s = {};
    var reminder = (s.reminder && typeof s.reminder === 'object') ? s.reminder : {};
    return {
      units: s.units === 'kg' ? 'kg' : 'lb',
      reminder: {
        enabled: !!reminder.enabled,
        time: (typeof reminder.time === 'string' && /^\d{2}:\d{2}$/.test(reminder.time)) ? reminder.time : '20:00'
      },
      lastReminderFired: s.lastReminderFired || null
    };
  }

  function saveSettings(s) { Store.set('settings', s); }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function nowHM() {
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function notifSupported() { return 'Notification' in window; }

  /* Count today's scheduled-but-unchecked habits (defensive against missing stores). */
  function openHabitsToday() {
    var list = Store.get('habits.list', []);
    if (!Array.isArray(list)) list = [];
    var log = Store.get('habits.log', {});
    if (!log || typeof log !== 'object') log = {};
    var doneIds = log[todayKey()];
    if (!Array.isArray(doneIds)) doneIds = [];
    var dow = new Date().getDay();
    return list.filter(function (h) {
      if (!h || h.archived) return false;
      var scheduled = (h.days == null) || (Array.isArray(h.days) && h.days.indexOf(dow) !== -1);
      return scheduled && doneIds.indexOf(h.id) === -1;
    }).length;
  }

  /* ---------------- reminder check (runs once at startup) ---------------- */

  function reminderCheck() {
    try {
      if (!notifSupported()) return;
      if (Notification.permission !== 'granted') return;
      var s = getSettings();
      if (!s.reminder.enabled) return;
      if (nowHM() < s.reminder.time) return;
      if (s.lastReminderFired === todayKey()) return;
      var open = openHabitsToday();
      if (open > 0) {
        try {
          new Notification('Wingman', {
            body: open + (open === 1 ? ' habit still open today. Close it out.' : ' habits still open today. Close them out.')
          });
        } catch (e) { /* some platforms throw on constructor — nothing to do */ }
      }
      // Mark fired either way so we don't nag repeatedly in one day.
      s.lastReminderFired = todayKey();
      saveSettings(s);
    } catch (e) {
      console.error('Reminder check failed:', e);
    }
  }

  /* ---------------- data actions ---------------- */

  function exportData() {
    try {
      var json = Store.exportAll();
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'wingman-backup-' + todayKey() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      UI.toast('Backup on its way. Keep it somewhere safe.', 'success');
    } catch (e) {
      UI.toast('Export failed — try again', 'info');
    }
  }

  function importData(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onerror = function () { UI.toast('Could not read that file', 'info'); };
    reader.onload = async function () {
      var text = reader.result;
      var ok = await UI.confirm('This replaces ALL current data on this device.', { danger: true, okLabel: 'Replace' });
      if (!ok) return;
      try {
        Store.importAll(text);
        location.reload();
      } catch (e) {
        UI.toast('Import failed — not a Wingman backup', 'info');
      }
    };
    reader.readAsText(file);
  }

  function openResetModal() {
    var content = UI.html(
      '<div class="stack">' +
        '<p>This wipes <b>everything</b> — callsign, XP, rank, habits, journal, all of it. ' +
        'No undo, no black box to recover. If you want a copy first, export a backup.</p>' +
        '<input class="input" placeholder="Type RESET to confirm" autocomplete="off" autocapitalize="characters">' +
      '</div>'
    );
    var input = content.querySelector('.input');
    var m = UI.modal({
      title: 'Full reset',
      content: content,
      actions: [
        { label: 'Cancel', class: 'btn-ghost', onClick: function (close) { close(); } },
        {
          label: 'Erase', class: 'btn-danger',
          onClick: function (close) {
            if (input.value.trim() !== 'RESET') return;
            close();
            Store.appKeys().forEach(function (k) { Store.remove(k); });
            location.reload();
          }
        }
      ]
    });
    var eraseBtn = m.el.querySelector('.modal-actions .btn-danger');
    if (eraseBtn) {
      eraseBtn.disabled = true;
      input.addEventListener('input', function () {
        eraseBtn.disabled = input.value.trim() !== 'RESET';
      });
    }
    setTimeout(function () { input.focus(); }, 50);
  }

  /* ---------------- render ---------------- */

  function render(container) {
    var profile = getProfile();
    var settings = getSettings();

    var root = UI.html(
      '<div class="stack">' +

        /* --- callsign --- */
        '<div class="section-title">Callsign</div>' +
        '<div class="card">' +
          '<div class="field"><label class="label">Name</label>' +
            '<input class="input" data-ref="name" placeholder="Your name" autocomplete="name"></div>' +
          '<div class="field"><label class="label">Callsign</label>' +
            '<input class="input" data-ref="callsign" placeholder="e.g. Maverick" autocomplete="off"></div>' +
          '<button class="btn btn-primary btn-block" data-ref="saveProfile">Save</button>' +
        '</div>' +

        /* --- preferences --- */
        '<div class="section-title">Preferences</div>' +
        '<div class="card">' +
          '<div class="field"><label class="label">Weight units</label>' +
            '<select class="select" data-ref="units">' +
              '<option value="lb">Pounds (lb)</option>' +
              '<option value="kg">Kilograms (kg)</option>' +
            '</select>' +
            '<div class="small muted">Labels only — existing entries are not converted.</div>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<div class="card-title">Daily reminder</div>' +
          '<label class="checkbox-row">' +
            '<input type="checkbox" data-ref="remEnabled">' +
            '<span>Nudge me about open habits</span>' +
          '</label>' +
          '<div class="field"><label class="label">Reminder time</label>' +
            '<input class="input" type="time" data-ref="remTime"></div>' +
          '<div class="small muted mb-1">Fires when the app is open — no server pushes on GitHub Pages.</div>' +
          '<div class="row">' +
            '<button class="btn btn-sm" data-ref="testNotif">Test notification</button>' +
            '<span class="small muted" data-ref="permStatus"></span>' +
          '</div>' +
        '</div>' +

        /* --- data --- */
        '<div class="section-title">Data</div>' +
        '<div class="card">' +
          '<p class="small muted mb-1">Everything lives on this device. Export a backup before switching phones or clearing the browser.</p>' +
          '<div class="stack">' +
            '<button class="btn btn-block" data-ref="export">Export data</button>' +
            '<button class="btn btn-block btn-ghost" data-ref="import">Import data</button>' +
          '</div>' +
          '<input type="file" accept=".json,application/json" data-ref="importFile" style="display:none">' +
        '</div>' +

        /* --- danger zone --- */
        '<div class="section-title red">Danger zone</div>' +
        '<div class="card">' +
          '<p class="small muted mb-1">Ejection seat. Wipes every trace of Wingman from this device.</p>' +
          '<button class="btn btn-danger btn-block" data-ref="reset">Reset everything</button>' +
        '</div>' +

        /* --- about --- */
        '<div class="section-title">About</div>' +
        '<div class="card">' +
          '<div class="card-title">Wingman v1.0 — Built for the climb.</div>' +
          '<p class="small muted mt-1">Get it on your home screen for the full cockpit experience:</p>' +
          '<p class="small mt-1"><b>iPhone:</b> Share → Add to Home Screen</p>' +
          '<p class="small"><b>Android:</b> Menu ⋮ → Install app</p>' +
          '<div class="divider"></div>' +
          '<div class="small muted" data-ref="storage">Storage: checking…</div>' +
        '</div>' +

      '</div>'
    );

    function ref(name) { return root.querySelector('[data-ref="' + name + '"]'); }

    /* -- callsign card -- */
    var nameInput = ref('name');
    var callsignInput = ref('callsign');
    nameInput.value = profile.name;
    callsignInput.value = profile.callsign;
    ref('saveProfile').addEventListener('click', function () {
      var current = getProfile();
      Store.set('profile', {
        name: nameInput.value.trim(),
        callsign: callsignInput.value.trim() || current.callsign || 'Pilot',
        createdAt: current.createdAt // never lose the enlistment date
      });
      UI.toast('Roger that.', 'success');
    });

    /* -- units -- */
    var unitsSel = ref('units');
    unitsSel.value = settings.units;
    unitsSel.addEventListener('change', function () {
      var s = getSettings();
      s.units = unitsSel.value === 'kg' ? 'kg' : 'lb';
      saveSettings(s);
      UI.toast('Units set to ' + s.units + '.', 'success');
    });

    /* -- daily reminder -- */
    var remEnabled = ref('remEnabled');
    var remTime = ref('remTime');
    var permStatus = ref('permStatus');
    remEnabled.checked = settings.reminder.enabled;
    remTime.value = settings.reminder.time;

    function refreshPermStatus() {
      if (!notifSupported()) { permStatus.textContent = 'Not supported on this device'; return; }
      var p = Notification.permission;
      permStatus.textContent =
        p === 'granted' ? 'Notifications allowed' :
        p === 'denied' ? 'Blocked in browser settings' : 'Permission not asked yet';
    }
    refreshPermStatus();

    remEnabled.addEventListener('change', function () {
      var s = getSettings();
      s.reminder.enabled = remEnabled.checked;
      saveSettings(s);
      if (remEnabled.checked) {
        if (!notifSupported()) {
          UI.toast('Notifications aren’t supported on this device', 'info');
        } else if (Notification.permission === 'default') {
          try {
            Notification.requestPermission().then(function () { refreshPermStatus(); });
          } catch (e) { /* older Safari callback form — status refreshes next visit */ }
        } else if (Notification.permission === 'denied') {
          UI.toast('Notifications are blocked — allow them in browser settings', 'info');
        } else {
          UI.toast('Reminder armed for ' + s.reminder.time + '.', 'success');
        }
      }
    });

    remTime.addEventListener('change', function () {
      var s = getSettings();
      var v = remTime.value;
      s.reminder.time = /^\d{2}:\d{2}$/.test(v) ? v : '20:00';
      saveSettings(s);
    });

    ref('testNotif').addEventListener('click', function () {
      if (!notifSupported()) {
        UI.toast('Notifications aren’t supported on this device', 'info');
        return;
      }
      if (Notification.permission !== 'granted') {
        UI.toast('Enable the reminder first to grant permission', 'info');
        return;
      }
      try {
        new Notification('Wingman', { body: 'Comms check. Loud and clear.' });
      } catch (e) {
        UI.toast('This browser blocks direct notifications here', 'info');
      }
    });

    /* -- data -- */
    ref('export').addEventListener('click', exportData);
    var importFile = ref('importFile');
    ref('import').addEventListener('click', function () { importFile.click(); });
    importFile.addEventListener('change', function () {
      var file = importFile.files && importFile.files[0];
      importFile.value = ''; // allow re-picking the same file
      importData(file);
    });

    /* -- danger zone -- */
    ref('reset').addEventListener('click', openResetModal);

    /* -- storage estimate -- */
    var storageEl = ref('storage');
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      navigator.storage.estimate().then(function (est) {
        if (!storageEl.isConnected || !est) return;
        var used = est.usage || 0;
        var mb = used / (1024 * 1024);
        var usedStr = mb >= 1 ? mb.toFixed(1) + ' MB' : Math.max(1, Math.round(used / 1024)) + ' KB';
        var quota = est.quota ? (est.quota / (1024 * 1024)).toFixed(0) + ' MB available' : '';
        storageEl.textContent = 'Storage: ~' + usedStr + ' used' + (quota ? ' of ' + quota : '');
      }).catch(function () {
        storageEl.textContent = 'Storage: estimate unavailable';
      });
    } else {
      storageEl.textContent = 'Storage: estimate unavailable on this browser';
    }

    container.appendChild(root);
  }

  /* ---------------- register ---------------- */

  App.registerModule({
    id: 'settings',
    title: 'Settings',
    icon: '⚙️',
    order: 13,
    primary: false,
    render: render,
    onInit: function () { reminderCheck(); }
  });
})();
