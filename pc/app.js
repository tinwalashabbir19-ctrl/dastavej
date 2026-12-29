/* Dastavej QR Generator & PDF - PC companion app.
 * Shares QR payloads, history format, backup format and Google Drive
 * solo-storage format
 * with the Android app (see PROVISIONS.md). */
(function () {
  'use strict';
  var Core = window.DastavejCore;
  var APP_VERSION = window.DASTAVEJ_APP_VERSION || '1.0.0';

  function $(id) { return document.getElementById(id); }
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(t._h); t._h = setTimeout(function () {
      t.classList.add('hidden'); }, 3400);
  }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  function copyText(text, doneMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta);
      ta.select(); try { document.execCommand('copy'); } catch (e) {}
      ta.remove(); toast(doneMsg || 'Copied.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(function () {
        toast(doneMsg || 'Copied.'); }, fallback);
    else fallback();
  }

  /* ---------- theme ---------- */
  var settings = {};
  try { settings = JSON.parse(localStorage.getItem('dastavejSettings') || '{}'); }
  catch (e) { settings = {}; }
  function applyTheme() {
    var dark = settings.theme === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    $('themeBtn').textContent = dark ? 'Light' : 'Dark';
  }
  function saveSettings() {
    localStorage.setItem('dastavejSettings', JSON.stringify(settings));
  }
  $('themeBtn').addEventListener('click', function () {
    settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
    saveSettings(); applyTheme();
  });
  applyTheme();
  $('appVersion').textContent = APP_VERSION;

  /* ---------- language (12, shared table with Android) ---------- */
  var I18N = window.DastavejI18n;
  function T(key) { return I18N ? I18N.t(key, settings.lang || 'en') : key; }
  function applyLanguage() {
    var lang = settings.lang || 'en';
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir',
      I18N && I18N.isRtl(lang) ? 'rtl' : 'ltr');
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = T(el.dataset.i18n);
    });
    document.querySelectorAll('.kind-card').forEach(function (c) {
      c.querySelector('strong').textContent = T('qr_' + c.dataset.type);
    });
    var sel = $('langSelect');
    if (sel) sel.value = lang;
  }
  (function initLanguage() {
    var sel = $('langSelect');
    if (sel && I18N) {
      I18N.LANGS.forEach(function (l) {
        var o = document.createElement('option');
        o.value = l[0]; o.textContent = l[1] + ' (' + l[2] + ')';
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () {
        settings.lang = sel.value; saveSettings(); applyLanguage();
        if (typeof selectType === 'function' && currentType)
          $('formTitle').textContent = T('qr_' + currentType);
      });
    }
    applyLanguage();
  })();

  /* ---------- navigation ---------- */
  document.querySelectorAll('.nav-item').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.nav-item').forEach(function (b) {
        b.classList.toggle('active', b === btn); });
      document.querySelectorAll('.screen').forEach(function (s) {
        s.classList.toggle('active', s.id === 'screen-' + btn.dataset.screen); });
      window.scrollTo(0, 0);
    });
  });
  /* Deep link: index.html#cloud opens that screen directly. */
  (function () {
    var want = (location.hash || '').replace('#', '');
    if (!want) return;
    var btn = document.querySelector(
      '.nav-item[data-screen="' + want + '"]');
    if (btn) btn.click();
  })();

  /* ---------- install prompt (PWA) ---------- */
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferredInstall = e;
    $('installBtn').classList.remove('hidden');
  });
  $('installBtn').addEventListener('click', function () {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    deferredInstall.userChoice.then(function () {
      deferredInstall = null; $('installBtn').classList.add('hidden'); });
  });
  if ('serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.hostname === 'localhost' ||
       location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  /* ================= QR GENERATOR ================= */
  var COLORS = [ ['#0b3d2e', '#fdf6e3'], ['#000000', '#ffffff'],
                 ['#9fe8c9', '#0b3d2e'] ];
  var currentType = 'contact';
  var currentColor = 0;
  var currentContent = null;
  var photoB64 = '';
  var fieldValues = {}; // type -> [values], survives type switching
  var routeStops = -1; // visible stop fields, -1 = derive from values

  var kindGrid = $('kindGrid');
  Core.TYPES.forEach(function (type, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'kind-card';
    b.dataset.type = type;
    b.innerHTML = '<strong></strong><span></span>';
    b.querySelector('strong').textContent = T('qr_' + type);
    b.querySelector('span').textContent = Core.TYPE_DESCS[i];
    b.addEventListener('click', function () { selectType(type); });
    kindGrid.appendChild(b);
  });

  function selectType(type, presetValues) {
    currentType = type;
    document.querySelectorAll('.kind-card').forEach(function (c) {
      c.classList.toggle('active', c.dataset.type === type); });
    var idx = Core.TYPES.indexOf(type);
    $('formTitle').textContent = T('qr_' + type);
    $('formDesc').textContent = Core.TYPE_DESCS[idx];
    if (presetValues) fieldValues[type] = type === 'route'
      ? Core.normalizeRouteValues(presetValues) : presetValues.slice();
    buildForm();
    updatePreview();
  }


  function fieldLabel(en) {
    var base = en.replace(' *', '');
    var map = { 'Full name': 'f_fullname', 'Mobile number': 'f_mobile',
      'Phone number': 'f_mobile', 'WhatsApp number': 'f_mobile',
      'Email': 'f_email', 'Company': 'f_company', 'Address': 'f_address',
      'City': 'f_city', 'Your message': 'f_message',
      'Amount in rupees': 'f_amount', 'Wi-Fi password': 'f_password' };
    return map[base] ? T(map[base]) + (en.indexOf('*') >= 0 ? ' *' : '') : en;
  }

  function buildForm() {
    var form = $('qrForm'); form.innerHTML = '';
    if (currentType === 'route') { buildRouteForm(form); return; }
    var specs = Core.FIELDS[currentType];
    var saved = fieldValues[currentType] || [];
    specs.forEach(function (spec, i) {
      var label = spec[0], kind = spec[1], hint = spec[2];
      var wrap = document.createElement('div'); wrap.className = 'field';
      var lab = document.createElement('label');
      lab.textContent = fieldLabel(label); lab.htmlFor = 'f' + i;
      wrap.appendChild(lab);
      var input;
      if (kind === 'textarea') {
        input = document.createElement('textarea'); input.rows = 3;
      } else if (kind === 'select') {
        input = document.createElement('select');
        hint.split('|').forEach(function (opt) {
          var o = document.createElement('option');
          o.value = opt; o.textContent = opt === 'nopass' ? 'No password' : opt;
          input.appendChild(o);
        });
      } else if (kind === 'photo') {
        input = document.createElement('input');
        input.type = 'file'; input.accept = 'image/*';
        input.id = 'f' + i;
        var note = document.createElement('p'); note.className = 'muted';
        note.textContent = 'Optional. The photo is shrunk very small; '
          + 'some scanner apps ignore it. Without photo scans fastest.';
        var row = document.createElement('div');
        row.style.display = 'flex'; row.style.gap = '10px';
        row.style.alignItems = 'center'; row.style.flexWrap = 'wrap';
        var thumb = document.createElement('img');
        thumb.alt = 'Contact photo preview';
        thumb.style.width = '56px'; thumb.style.height = '56px';
        thumb.style.objectFit = 'cover'; thumb.style.borderRadius = '12px';
        var removeBtn = document.createElement('button');
        removeBtn.type = 'button'; removeBtn.className = 'btn';
        removeBtn.textContent = 'Remove photo';
        function refreshPhotoUi() {
          var has = !!photoB64;
          thumb.style.display = has ? '' : 'none';
          if (has) thumb.src = 'data:image/jpeg;base64,' + photoB64;
          removeBtn.style.display = has ? '' : 'none';
        }
        removeBtn.addEventListener('click', function () {
          photoB64 = '';
          input.value = '';
          if (fieldValues[currentType]) fieldValues[currentType][i] = '';
          refreshPhotoUi();
          updatePreview();
        });
        input.addEventListener('change', function () {
          if (!input.files[0]) { photoB64 = ''; refreshPhotoUi(); updatePreview(); return; }
          shrinkPhoto(input.files[0], function (b64) {
            photoB64 = b64; refreshPhotoUi(); updatePreview();
          });
        });
        row.appendChild(input); row.appendChild(thumb); row.appendChild(removeBtn);
        wrap.appendChild(row); wrap.appendChild(note);
        refreshPhotoUi();
        form.appendChild(wrap);
        return;
      } else {
        input = document.createElement('input');
        input.type = kind === 'checkbox' ? 'checkbox' : kind;
        if (hint) input.placeholder = hint;
      }
      input.id = 'f' + i; input.dataset.index = i;
      if (kind === 'checkbox') input.checked = saved[i] === '1';
      else if (saved[i] != null) input.value = saved[i];
      input.addEventListener('input', updatePreview);
      input.addEventListener('change', updatePreview);
      wrap.appendChild(input);
      form.appendChild(wrap);
    });
  }

  function shrinkPhoto(file, cb) {
    var img = new Image();
    img.onload = function () {
      var size = 96;
      var c = document.createElement('canvas');
      c.width = size; c.height = size;
      var ctx = c.getContext('2d');
      var scale = Math.max(size / img.width, size / img.height);
      var w = img.width * scale, h = img.height * scale;
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      var url = c.toDataURL('image/jpeg', 0.6);
      cb(url.split(',')[1] || '');
      URL.revokeObjectURL(img.src);
    };
    img.onerror = function () { cb(''); };
    img.src = URL.createObjectURL(file);
  }


  var ROUTE_MODES = [['driving','Driving'],['walking','Walking'],
    ['two-wheeler','Two-wheeler'],['transit','Bus / Train'],
    ['bicycling','Bicycling']];
  function routeField(form, label, id, value, hint) {
    var wrap = document.createElement('div'); wrap.className = 'field';
    var lab = document.createElement('label');
    lab.textContent = label; lab.htmlFor = id;
    var input = document.createElement('input');
    input.type = 'text'; input.id = id; input.value = value || '';
    if (hint) input.placeholder = hint;
    input.addEventListener('input', updatePreview);
    wrap.appendChild(lab); wrap.appendChild(input);
    form.appendChild(wrap);
    return input;
  }
  function routeButton(form, label, primary, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn' + (primary ? ' btn-primary' : '');
    b.textContent = label;
    b.style.margin = '4px 8px 10px 0';
    b.addEventListener('click', fn);
    form.appendChild(b);
    return b;
  }
  /* Route Map: mode, start, up to 18 stops, final place (20 total).
   * Values: [mode, start, stop1..18, final] - same as Android. */

  /* Numbered coloured route markers S, 1, 2 ... F (same as Android). */
  function routeMarkerList(places) {
    var box = document.createElement('div');
    box.className = 'route-markers';
    Core.routeMarkers(places).forEach(function (m, i, all) {
      var row = document.createElement('div'); row.className = 'route-row';
      var pin = document.createElement('span'); pin.className = 'route-pin';
      pin.style.background = m.color; pin.textContent = m.label;
      var texts = document.createElement('div');
      var role = document.createElement('div'); role.className = 'route-role';
      role.style.color = m.color; role.textContent = m.role;
      var place = document.createElement('div');
      place.className = 'route-place'; place.textContent = m.place;
      texts.appendChild(role); texts.appendChild(place);
      row.appendChild(pin); row.appendChild(texts);
      box.appendChild(row);
      if (i < all.length - 1) {
        var line = document.createElement('div');
        line.className = 'route-line'; line.style.background = m.color;
        box.appendChild(line);
      }
    });
    return box;
  }

  /* Pinch-zoomable route preview: place names beside pins stay readable,
   * whole words wrap, never truncated. Pinch / Ctrl+wheel / buttons zoom,
   * drag pans, double-click resets. */
  function routeZoomPreview(places) {
    var view = document.createElement('div'); view.className = 'route-zoom';
    var inner = document.createElement('div'); inner.className = 'route-zoom-inner';
    inner.appendChild(routeMarkerList(places));
    view.appendChild(inner);
    var bar = document.createElement('div'); bar.className = 'route-zoom-bar';
    var scale = 1, tx = 0, ty = 0;
    function apply() {
      inner.style.transform = 'translate(' + tx + 'px,' + ty + 'px) '
        + 'scale(' + scale + ')';
    }
    function zoomBy(f, cx, cy) {
      var ns = Math.max(1, Math.min(4, scale * f));
      if (cx != null) {
        tx = cx - (cx - tx) * ns / scale;
        ty = cy - (cy - ty) * ns / scale;
      }
      scale = ns;
      if (scale === 1) { tx = 0; ty = 0; }
      apply();
    }
    [['Zoom In', 1.3], ['Zoom Out', 1 / 1.3], ['Reset Zoom', 0]]
      .forEach(function (cfg) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'btn'; b.textContent = cfg[0];
        b.addEventListener('click', function () {
          if (cfg[1] === 0) { scale = 1; tx = 0; ty = 0; apply(); }
          else zoomBy(cfg[1], view.clientWidth / 2, view.clientHeight / 2);
        });
        bar.appendChild(b);
      });
    var hint = document.createElement('span'); hint.className = 'muted';
    hint.textContent = 'Pinch to zoom, drag to move';
    bar.appendChild(hint);
    var pointers = {}, lastDist = 0, lastX = 0, lastY = 0;
    view.addEventListener('pointerdown', function (e) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      lastX = e.clientX; lastY = e.clientY;
      view.setPointerCapture(e.pointerId);
    });
    view.addEventListener('pointermove', function (e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var pts = Object.values(pointers);
      if (pts.length === 2) {
        var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var rect = view.getBoundingClientRect();
        if (lastDist) zoomBy(d / lastDist,
          (pts[0].x + pts[1].x) / 2 - rect.left,
          (pts[0].y + pts[1].y) / 2 - rect.top);
        lastDist = d;
      } else if (pts.length === 1 && scale > 1) {
        tx += e.clientX - lastX; ty += e.clientY - lastY; apply();
      }
      lastX = e.clientX; lastY = e.clientY;
    });
    function endPointer(e) {
      delete pointers[e.pointerId]; lastDist = 0;
    }
    view.addEventListener('pointerup', endPointer);
    view.addEventListener('pointercancel', endPointer);
    view.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return;
      e.preventDefault();
      var rect = view.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15,
        e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });
    view.addEventListener('dblclick', function () {
      scale = 1; tx = 0; ty = 0; apply();
    });
    var wrap = document.createElement('div');
    wrap.appendChild(view); wrap.appendChild(bar);
    return wrap;
  }

  function refreshRoutePreview() {
    var box = $('routePreview');
    if (!box) return;
    box.innerHTML = '';
    var places = Core.routePlacesFromValues(readValues());
    if (places.length < 2) {
      var p = document.createElement('p'); p.className = 'muted';
      p.textContent = 'Type start and final place. Numbered markers '
        + 'S, 1, 2 ... F will appear here in order.';
      box.appendChild(p);
      return;
    }
    box.appendChild(routeZoomPreview(places));
    box.appendChild(routeMarkerList(places));
  }
  function routeCardCanvas() {
    var places = Core.routePlacesFromValues(readValues());
    var markers = Core.routeMarkers(places);
    var w = 1080, rowH = 150, h = 300 + places.length * rowH + 640;
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#F5EFE0'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0B3D2E'; ctx.font = 'bold 54px sans-serif';
    ctx.fillText('Dastavej Route Map', 60, 100);
    ctx.fillStyle = '#4A6B5D'; ctx.font = '34px sans-serif';
    ctx.fillText('Travel: ' + Core.routeModeLabel(readValues()[0])
      + '   Follow S to F in order', 60, 160);
    var y = 250;
    markers.forEach(function (m, i) {
      var cy = y + 55;
      if (i < markers.length - 1) {
        ctx.strokeStyle = m.color; ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(115, cy + 58);
        ctx.lineTo(115, cy + rowH - 58); ctx.stroke();
      }
      ctx.fillStyle = m.color;
      ctx.beginPath(); ctx.arc(115, cy, 55, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 52px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(m.label, 115, cy + 19);
      ctx.textAlign = 'left';
      ctx.fillStyle = m.color; ctx.font = 'bold 32px sans-serif';
      ctx.fillText(m.role, 210, cy - 8);
      ctx.fillStyle = '#14231C'; ctx.font = 'bold 44px sans-serif';
      var words = m.place.split(' '), line = '', ly = cy + 42;
      words.forEach(function (word) {
        if (ctx.measureText(line + ' ' + word).width > w - 270 && line) {
          if (ly <= cy + 95) ctx.fillText(line, 210, ly);
          ly += 50; line = word;
        } else line = line ? line + ' ' + word : word;
      });
      if (line && ly <= cy + 95) ctx.fillText(line, 210, ly);
      y += rowH;
    });
    var qr = $('qrCanvas');
    if (qr && currentContent) ctx.drawImage(qr, 60, y + 20, 440, 440);
    ctx.fillStyle = '#0B3D2E'; ctx.font = 'bold 38px sans-serif';
    ctx.fillText('Scan to open route', 540, y + 120);
    ctx.fillText(places.length > 11 ? 'Leg 1, then Leg 2' : 'in Google Maps', 540, y + 175);
    ctx.fillStyle = '#4A6B5D'; ctx.font = '31px sans-serif';
    var noteWords = Core.ROUTE_PINS_NOTE.split(' '), nline = '', ny = y + 245;
    noteWords.forEach(function (word) {
      if (ctx.measureText(nline + ' ' + word).width > 480 && nline) {
        ctx.fillText(nline, 540, ny); ny += 42; nline = word;
      } else nline = nline ? nline + ' ' + word : word;
    });
    if (nline) ctx.fillText(nline, 540, ny);
    return c;
  }
  function saveRouteCard(asPdf) {
    if (!currentContent) { toast('Fill the details first.'); return; }
    if (Core.routePlacesFromValues(readValues()).length < 2) {
      toast('Type start and final place first.'); return;
    }
    var card = routeCardCanvas();
    if (!asPdf) {
      card.toBlob(function (blob) {
        download(blob, 'Dastavej-Route-Card.png');
        recordHistory(); toast('Route Card image downloaded.');
      }, 'image/png');
      return;
    }
    // Slice tall 20-place cards over readable PDF pages.
    var PDFLib = window.PDFLib;
    var sliceH = Math.floor((842 - 60) * card.width / (595 - 60));
    var slices = [];
    for (var top = 0; top < card.height; top += sliceH) {
      (function (y0) {
        var hh = Math.min(sliceH, card.height - y0);
        var c = document.createElement('canvas');
        c.width = card.width; c.height = hh;
        c.getContext('2d').drawImage(card, 0, y0, card.width, hh,
          0, 0, card.width, hh);
        slices.push(new Promise(function (resolve) {
          c.toBlob(function (blob) {
            blob.arrayBuffer().then(resolve);
          }, 'image/png');
        }));
      })(top);
    }
    Promise.all(slices).then(function (bufs) {
      return PDFLib.PDFDocument.create().then(function (doc) {
        doc.setTitle('Dastavej Route Map');
        doc.setProducer('Dastavej QR Generator & PDF');
        var chain = Promise.resolve();
        bufs.forEach(function (buf) {
          chain = chain.then(function () {
            return doc.embedPng(buf).then(function (img) {
              var page = doc.addPage([595, 842]);
              var w = 535, h = w * img.height / img.width;
              page.drawImage(img, { x: 30, y: 842 - 30 - h,
                width: w, height: h });
            });
          });
        });
        return chain.then(function () { return doc.save(); });
      });
    }).then(function (pdfBytes) {
      download(new Blob([pdfBytes], { type: 'application/pdf' }),
        'Dastavej-Route-Card.pdf');
      recordHistory(); toast('Route Card PDF downloaded.');
    }).catch(function () { toast('Could not make the PDF. Try image.'); });
  }

  function buildRouteForm(form) {
    var saved = Core.normalizeRouteValues(fieldValues.route || []);
    fieldValues.route = saved.slice();
    if (routeStops < 0) {
      routeStops = 1;
      for (var i = 2; i <= 19; i++)
        if (saved[i] && String(saved[i]).trim()) routeStops = i - 1;
    }
    var wrap = document.createElement('div'); wrap.className = 'field';
    var lab = document.createElement('label');
    lab.textContent = 'How will you travel?'; lab.htmlFor = 'rMode';
    var sel = document.createElement('select'); sel.id = 'rMode';
    ROUTE_MODES.forEach(function (m) {
      var o = document.createElement('option');
      o.value = m[0]; o.textContent = m[1];
      if ((saved[0] || 'driving') === m[0]) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', updatePreview);
    wrap.appendChild(lab); wrap.appendChild(sel);
    form.appendChild(wrap);

    routeField(form, 'Start place *', 'rStart', saved[1],
      'e.g. Bandra Station, Mumbai');
    routeButton(form, 'Use my current location', false, function () {
      if (!navigator.geolocation) {
        toast('Location is not available in this browser. Type the start place.');
        return;
      }
      toast('Finding your location…');
      navigator.geolocation.getCurrentPosition(function (pos) {
        var el = $('rStart');
        if (el) el.value = pos.coords.latitude.toFixed(6) + ','
          + pos.coords.longitude.toFixed(6);
        toast('Start place set to your current location.');
        updatePreview();
      }, function () {
        toast('Location could not be found. Type the start place instead.');
      }, { timeout: 10000 });
    });

    for (var sIdx = 0; sIdx < routeStops; sIdx++) {
      (function (stop) {
        routeField(form, 'Stop ' + (stop + 1) + ' (optional)',
          'rStop' + stop, saved[2 + stop], 'e.g. Dadar Station, Mumbai');
        var up = routeButton(form, 'Move Up', false, function () {
          var vals = readValues();
          var tmp = vals[2 + stop];
          vals[2 + stop] = vals[1 + stop]; vals[1 + stop] = tmp;
          fieldValues.route = vals; buildForm(); updatePreview();
        });
        up.disabled = stop === 0;
        var down = routeButton(form, 'Move Down', false, function () {
          var vals = readValues();
          var tmp = vals[2 + stop];
          vals[2 + stop] = vals[3 + stop]; vals[3 + stop] = tmp;
          fieldValues.route = vals; buildForm(); updatePreview();
        });
        down.disabled = stop >= routeStops - 1;
        routeButton(form, 'Remove Stop', false, function () {
          var vals = readValues();
          for (var j = 2 + stop; j < 19; j++) vals[j] = vals[j + 1];
          vals[19] = '';
          routeStops = Math.max(0, routeStops - 1);
          fieldValues.route = vals; buildForm(); updatePreview();
        });
      })(sIdx);
    }
    if (routeStops < 18) {
      routeButton(form, 'Add Stop', true, function () {
        readValues();
        routeStops = Math.min(18, routeStops + 1);
        buildForm(); updatePreview();
      });
    } else {
      var max = document.createElement('p'); max.className = 'muted';
      max.textContent = '20 places added. This is the full route '
        + 'for one QR code.';
      form.appendChild(max);
    }
    routeField(form, 'Final place *', 'rFinal', saved[11],
      'e.g. Gateway of India, Mumbai');
    var note = document.createElement('p'); note.className = 'muted';
    note.textContent = 'Add up to 20 places in total. Each place can '
      + 'be a name or address, or map numbers like 19.0760,72.8777. '
      + 'Up to 11 places opens directly in Google Maps. More places '
      + 'opens the Dastavej route page with Leg 1 and Leg 2 buttons, '
      + 'so no place is dropped.';
    form.appendChild(note);
    var prevLab = document.createElement('p');
    prevLab.innerHTML = '<b>Route markers preview</b>';
    form.appendChild(prevLab);
    var prev = document.createElement('div'); prev.id = 'routePreview';
    form.appendChild(prev);
    var pinsNote = document.createElement('p'); pinsNote.className = 'muted';
    pinsNote.textContent = Core.ROUTE_PINS_NOTE;
    form.appendChild(pinsNote);
    routeButton(form, 'Save Route Card Image', true, function () {
      saveRouteCard(false);
    });
    routeButton(form, 'Save Route Card PDF', false, function () {
      saveRouteCard(true);
    });
    refreshRoutePreview();
  }

  function readValues() {
    if (currentType === 'route') {
      var rv = [];
      rv[0] = $('rMode') ? $('rMode').value : 'driving';
      rv[1] = $('rStart') ? $('rStart').value : '';
      for (var i = 0; i < 18; i++)
        rv[2 + i] = $('rStop' + i) ? $('rStop' + i).value : '';
      rv[20] = $('rFinal') ? $('rFinal').value : '';
      fieldValues.route = rv.slice();
      return rv;
    }
    var specs = Core.FIELDS[currentType];
    var values = [];
    specs.forEach(function (spec, i) {
      if (spec[1] === 'photo') { values[i] = photoB64; return; }
      var input = $('f' + i);
      if (!input) { values[i] = ''; return; }
      values[i] = spec[1] === 'checkbox' ? (input.checked ? '1' : '0')
                                         : input.value;
    });
    fieldValues[currentType] = values.slice();
    return values;
  }

  function updatePreview() {
    var values = readValues();
    if (currentType === 'route') refreshRoutePreview();
    var res = Core.build(currentType, values);
    var errBox = $('formError');
    var canvas = $('qrCanvas'), svg = $('barcodeSvg'), empty = $('previewEmpty');
    currentContent = res.ok ? res.content : null;
    if (!res.ok) {
      errBox.textContent = values.some(function (x) { return x && x !== '0'; })
        ? res.error : '';
      canvas.classList.add('hidden'); svg.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }
    errBox.textContent = '';
    empty.classList.add('hidden');
    if (currentType === 'barcode') {
      canvas.classList.add('hidden'); svg.classList.remove('hidden');
      var format = (values[1] || 'CODE-128').replace('-', '');
      try {
        window.JsBarcode(svg, res.content, { format: format,
          lineColor: COLORS[currentColor][0],
          background: COLORS[currentColor][1],
          width: 2.4, height: 110, displayValue: true, fontSize: 18 });
      } catch (e) { errBox.textContent = 'That code cannot be drawn in this format.'; }
      return;
    }
    svg.classList.add('hidden'); canvas.classList.remove('hidden');
    var withLogo = $('logoToggle').checked;
    window.QRCodeLib.toCanvas(canvas, res.content, {
      width: 640, margin: 2,
      errorCorrectionLevel: withLogo ? 'H' : 'M',
      color: { dark: COLORS[currentColor][0], light: COLORS[currentColor][1] }
    }, function (error) {
      /* Library sets inline 640x640 style; clear it so CSS keeps square. */
      canvas.style.width = ''; canvas.style.height = '';
      if (error) { errBox.textContent = 'These details are too long for one QR code. Please shorten them.'; return; }
      if (withLogo) drawCentreLogo(canvas);
    });
  }
  function drawCentreLogo(canvas) {
    var ctx = canvas.getContext('2d');
    var s = canvas.width * 0.20, x = (canvas.width - s) / 2, y = (canvas.height - s) / 2;
    ctx.fillStyle = COLORS[currentColor][1];
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 8, y - 8, s + 16, s + 16, 18);
    else ctx.rect(x - 8, y - 8, s + 16, s + 16);
    ctx.fill();
    var img = new Image();
    img.onload = function () { ctx.drawImage(img, x, y, s, s); };
    img.src = 'icons/icon-192.png';
  }
  $('logoToggle').addEventListener('change', updatePreview);
  document.querySelectorAll('#colorRow .chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      currentColor = parseInt(chip.dataset.color, 10);
      document.querySelectorAll('#colorRow .chip').forEach(function (c) {
        c.classList.toggle('active', c === chip); });
      updatePreview();
    });
  });

  function recordHistory() {
    if (!currentContent) return;
    var entries = Core.parseHistory(localStorage.getItem('qrGenHistory') || '');
    entries = Core.addHistory(entries, {
      type: currentType, content: currentContent,
      values: fieldValues[currentType] || [],
      color: currentColor, logo: $('logoToggle').checked,
      when: Date.now() }, 30);
    localStorage.setItem('qrGenHistory', Core.serializeHistory(entries));
    renderHistory();
  }
  function renderHistory() {
    var box = $('historyList'); box.innerHTML = '';
    var entries = Core.parseHistory(localStorage.getItem('qrGenHistory') || '');
    if (!entries.length) {
      box.innerHTML = '<p class="muted">No QR codes yet. Download or print one and it appears here.</p>';
      return;
    }
    entries.forEach(function (e, idx) {
      var row = document.createElement('div'); row.className = 'history-row';
      var grow = document.createElement('div'); grow.className = 'grow';
      var title = document.createElement('div');
      title.textContent = Core.label(e.type, e.content);
      var when = document.createElement('div'); when.className = 'when';
      when.textContent = new Date(e.when).toLocaleString();
      grow.appendChild(title); grow.appendChild(when);
      var open = document.createElement('button');
      open.className = 'btn'; open.type = 'button'; open.textContent = 'Open';
      open.addEventListener('click', function () {
        currentColor = e.color || 0;
        $('logoToggle').checked = !!e.logo;
        document.querySelectorAll('#colorRow .chip').forEach(function (c) {
          c.classList.toggle('active',
            parseInt(c.dataset.color, 10) === currentColor); });
        photoB64 = e.type === 'contact' && e.values && e.values[11]
          ? e.values[11] : '';
        routeStops = -1;
        selectType(e.type, e.values || []);
        window.scrollTo(0, 0);
      });
      var del = document.createElement('button');
      del.className = 'btn'; del.type = 'button'; del.textContent = 'Delete';
      del.addEventListener('click', function () {
        entries.splice(idx, 1);
        localStorage.setItem('qrGenHistory', Core.serializeHistory(entries));
        renderHistory();
      });
      row.appendChild(grow); row.appendChild(open); row.appendChild(del);
      box.appendChild(row);
    });
  }

  function previewPngBlob(cb) {
    if (currentType === 'barcode') {
      var svg = $('barcodeSvg');
      var xml = new XMLSerializer().serializeToString(svg);
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = Math.max(img.width * 2, 800); c.height = Math.max(img.height * 2, 320);
        var ctx = c.getContext('2d');
        ctx.fillStyle = COLORS[currentColor][1]; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(cb, 'image/png');
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      return;
    }
    $('qrCanvas').toBlob(cb, 'image/png');
  }
  $('dlPng').addEventListener('click', function () {
    if (!currentContent) { toast('Fill the details first.'); return; }
    previewPngBlob(function (blob) {
      download(blob, 'Dastavej-QR.png'); recordHistory();
      toast('QR image downloaded.');
    });
  });
  $('dlPdf').addEventListener('click', function () {
    if (!currentContent) { toast('Fill the details first.'); return; }
    previewPngBlob(function (blob) {
      blob.arrayBuffer().then(function (buf) {
        return makeQrPdf(buf, currentContent);
      }).then(function (pdfBytes) {
        download(new Blob([pdfBytes], { type: 'application/pdf' }),
          'Dastavej-QR.pdf');
        recordHistory(); toast('QR PDF downloaded.');
      }).catch(function () { toast('Could not make the PDF. Try Download PNG.'); });
    });
  });
  function makeQrPdf(pngBuf, content) {
    var PDFLib = window.PDFLib;
    return PDFLib.PDFDocument.create().then(function (doc) {
      doc.setTitle('Dastavej QR Code');
      doc.setProducer('Dastavej QR Generator & PDF');
      return doc.embedPng(pngBuf).then(function (img) {
        return doc.embedFont(PDFLib.StandardFonts.HelveticaBold)
          .then(function (bold) {
            return doc.embedFont(PDFLib.StandardFonts.Helvetica)
              .then(function (font) {
                var page = doc.addPage([595, 842]);
                var bottle = PDFLib.rgb(11/255, 61/255, 46/255);
                page.drawRectangle({ x: 0, y: 752, width: 595, height: 90, color: bottle });
                page.drawText('Dastavej QR Generator & PDF',
                  { x: 48, y: 792, size: 20, font: bold,
                    color: PDFLib.rgb(253/255, 246/255, 227/255) });
                var size = 360;
                page.drawImage(img, { x: (595 - size) / 2, y: 340,
                  width: size, height: size * img.height / img.width });
                var lines = String(content).split('\n').slice(0, 6);
                lines.forEach(function (line, i) {
                  page.drawText(line.substring(0, 80),
                    { x: 48, y: 300 - i * 18, size: 11, font: font, color: bottle });
                });
                return doc.save();
              });
          });
      });
    });
  }
  $('printQr').addEventListener('click', function () {
    if (!currentContent) { toast('Fill the details first.'); return; }
    recordHistory(); window.print();
  });
  $('copyQr').addEventListener('click', function () {
    if (!currentContent) { toast('Fill the details first.'); return; }
    copyText(currentContent, 'QR text copied.'); recordHistory();
  });

  /* ================= SCAN ================= */
  var camStream = null, camTimer = null, lastScan = null;
  function showScanResult(format, text) {
    var info = Core.parseScan(format, text);
    lastScan = info;
    $('scanHeading').textContent =
      Core.formatName(format) + ' scanned — ' + info.heading;
    var box = $('scanDetails'); box.innerHTML = '';
    Object.keys(info.details).forEach(function (k) {
      var row = document.createElement('div');
      var b = document.createElement('b'); b.textContent = k;
      row.appendChild(b);
      row.appendChild(document.createTextNode(info.details[k]));
      box.appendChild(row);
    });
    if (info.kind === 'route') {
      var places = [];
      if (info.routeStart) places.push(info.routeStart);
      (info.routeStops || []).forEach(function (st) { places.push(st); });
      if (info.routeFinal) places.push(info.routeFinal);
      if (places.length >= 2) {
        var head = document.createElement('div');
        head.innerHTML = '<b>Route markers in order</b>';
        box.appendChild(head);
        box.appendChild(routeZoomPreview(places));
        box.appendChild(routeMarkerList(places));
        var rn = document.createElement('p'); rn.className = 'muted';
        rn.textContent = Core.ROUTE_PINS_NOTE + (places.length > 11
          ? ' This route has ' + places.length + ' places, so navigation '
            + 'opens in legs. Leg 1 is Places 1-11, Leg 2 continues from '
            + 'the joining place.' : '');
        box.appendChild(rn);
      }
    }
    var actions = $('scanActions'); actions.innerHTML = '';
    Core.scanActions(info).forEach(function (action, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn' + (i === 0 ? ' btn-primary' : '');
      btn.textContent = action.label;
      btn.addEventListener('click', function () { runScanAction(action.id, info); });
      actions.appendChild(btn);
    });
    $('scanResult').classList.remove('hidden');
    $('scanStatus').textContent = '';
    $('scanResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function runScanAction(id, s) {
    var digits = Core.digits;
    if (id.indexOf('openRouteLeg') === 0) {
      var leg = parseInt(id.substring('openRouteLeg'.length), 10) - 1;
      if (s.routeLegs && s.routeLegs[leg])
        window.open(s.routeLegs[leg], '_blank');
      return;
    }
    switch (id) {
      case 'addContact': {
        var vcf = s.rawText.toLowerCase().startsWith('begin:vcard')
          ? s.rawText
          : Core.build('contact', [s.name || 'Contact', s.phone, s.secondPhone,
              s.email, s.company, s.jobTitle, s.address, '', '',
              s.website, s.note, s.photoB64]).content;
        download(new Blob([vcf], { type: 'text/vcard' }),
          (s.name || 'contact').replace(/[^\w ]/g, '') + '.vcf');
        toast('Contact file downloaded. Open it to save in Contacts.');
        break;
      }
      case 'call': location.href = 'tel:' + s.phone; break;
      case 'callWhats': location.href = 'tel:+' + s.whatsapp; break;
      case 'whatsappNum':
        window.open('https://wa.me/' + digits(s.phone), '_blank'); break;
      case 'sendEmail':
        location.href = 'mailto:' + s.email
          + (s.subject || s.body
            ? '?subject=' + encodeURIComponent(s.subject || '')
              + '&body=' + encodeURIComponent(s.body || '') : '');
        break;
      case 'openLink': window.open(s.url || s.website, '_blank'); break;
      case 'sendSms':
        location.href = 'sms:' + (s.smsNumber || s.phone)
          + (s.smsBody ? '?&body=' + encodeURIComponent(s.smsBody) : '');
        break;
      case 'copyPassword': copyText(s.wifiPassword, 'Wi-Fi password copied.'); break;
      case 'copyUpi': copyText(s.upiId, 'UPI ID copied.'); break;
      case 'copyNum': copyText(s.phone || s.whatsapp, 'Number copied.'); break;
      case 'copyEmail': copyText(s.email, 'Email address copied.'); break;
      case 'copyGeo': copyText(s.geoQuery || s.coords, 'Place copied.'); break;
      case 'openRoute':
        window.open(s.url, '_blank'); break;
      case 'openMaps':
        window.open('https://maps.google.com/?q='
          + encodeURIComponent(s.geoQuery || s.coords || s.eventPlace), '_blank');
        break;
      case 'addCalendar': {
        var ics = s.rawText.indexOf('BEGIN:VCALENDAR') >= 0 ? s.rawText
          : 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\n' + s.rawText + '\r\nEND:VCALENDAR';
        download(new Blob([ics], { type: 'text/calendar' }), 'event.ics');
        toast('Calendar file downloaded. Open it to add the event.');
        break;
      }
      case 'searchWeb':
        window.open('https://www.google.com/search?q='
          + encodeURIComponent(s.rawText), '_blank');
        break;
      case 'share':
        if (navigator.share) navigator.share({ text: s.rawText }).catch(function () {});
        else copyText(s.rawText, 'Copied. Paste it anywhere to share.');
        break;
      default: copyText(s.rawText, 'Copied.');
    }
  }
  $('scanSavePdf').addEventListener('click', function () {
    if (!lastScan) return;
    var text = Object.keys(lastScan.details).map(function (k) {
      return k + ': ' + lastScan.details[k]; }).join('\n');
    var PDFLib = window.PDFLib;
    PDFLib.PDFDocument.create().then(function (doc) {
      doc.setProducer('Dastavej QR Generator & PDF');
      return doc.embedFont(PDFLib.StandardFonts.Helvetica).then(function (font) {
        var page = doc.addPage([595, 842]);
        page.drawText(lastScan.heading, { x: 48, y: 780, size: 18, font: font });
        text.split('\n').slice(0, 40).forEach(function (line, i) {
          page.drawText(line.substring(0, 90),
            { x: 48, y: 740 - i * 18, size: 12, font: font });
        });
        return doc.save();
      });
    }).then(function (bytes) {
      download(new Blob([bytes], { type: 'application/pdf' }),
        'Dastavej-Scan-Result.pdf');
      toast('Scan result PDF downloaded.');
    });
  });
  $('scanAgain').addEventListener('click', function () {
    $('scanResult').classList.add('hidden');
    $('scanStatus').textContent = 'Ready. Start webcam or choose an image.';
  });

  function decodeImageData(imageData) {
    var code = window.jsQR(imageData.data, imageData.width, imageData.height,
      { inversionAttempts: 'attemptBoth' });
    if (code && code.data) { showScanResult('QR_CODE', code.data); return true; }
    return false;
  }
  $('scanFile').addEventListener('change', function () {
    var file = $('scanFile').files[0];
    if (!file) return;
    $('scanStatus').textContent = 'Reading image…';
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      var ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(img.src);
      var found = false;
      try {
        // Full gallery ladder: scales, rotations, contrast, centre crops
        // (jsQR attemptBoth covers inverted codes).
        var payload = window.DastavejCore.galleryDecode(
          ctx.getImageData(0, 0, c.width, c.height),
          function (data, w, h) {
            var code = window.jsQR(data, w, h,
              { inversionAttempts: 'attemptBoth' });
            return code && code.data ? code.data : null;
          });
        if (payload) { showScanResult('QR_CODE', payload); found = true; }
      } catch (e) { found = false; }
      if (found) return;
      if ('BarcodeDetector' in window) {
        var det = new window.BarcodeDetector();
        var variants = [c];
        [90, 270].forEach(function (deg) {
          var rc = document.createElement('canvas');
          rc.width = c.height; rc.height = c.width;
          var rctx = rc.getContext('2d');
          rctx.translate(rc.width / 2, rc.height / 2);
          rctx.rotate(deg * Math.PI / 180);
          rctx.drawImage(c, -c.width / 2, -c.height / 2);
          variants.push(rc);
        });
        (function tryVariant(i) {
          if (i >= variants.length) {
            $('scanStatus').textContent =
              'No QR code or barcode found in that image. '
              + 'Try cropping closer to the code.';
            return;
          }
          det.detect(variants[i]).then(function (codes) {
            if (codes.length)
              showScanResult(String(codes[0].format || 'barcode')
                .toUpperCase().replace(/-/g, '_'), codes[0].rawValue);
            else tryVariant(i + 1);
          }).catch(function () { tryVariant(i + 1); });
        })(0);
      } else {
        $('scanStatus').textContent =
          'No QR code found in that image. Barcode photo scanning needs '
          + 'Chrome or Edge on Windows; QR photos work everywhere.';
      }
    };
    img.onerror = function () { $('scanStatus').textContent = 'That image could not be opened.'; };
    img.src = URL.createObjectURL(file);
    $('scanFile').value = '';
  });

  $('camStart').addEventListener('click', function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('scanStatus').textContent =
        'Webcam needs the installed app or a secure (https) page. '
        + 'Scan from Image works here.';
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .then(function (stream) {
        camStream = stream;
        var video = $('camVideo');
        video.srcObject = stream;
        video.classList.remove('hidden');
        $('camStart').classList.add('hidden');
        $('camStop').classList.remove('hidden');
        $('scanStatus').textContent = 'Point the webcam at a QR code or barcode.';
        var detector = 'BarcodeDetector' in window
          ? new window.BarcodeDetector() : null;
        var canvas = document.createElement('canvas');
        camTimer = setInterval(function () {
          if (video.readyState < 2) return;
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0);
          var done = false;
          try {
            done = decodeImageData(ctx.getImageData(0, 0, canvas.width, canvas.height));
          } catch (e) {}
          if (done) { stopCam(); return; }
          if (detector) detector.detect(canvas).then(function (codes) {
            if (codes.length) {
              stopCam();
              showScanResult(String(codes[0].format || 'barcode')
                .toUpperCase().replace(/-/g, '_'), codes[0].rawValue);
            }
          }).catch(function () {});
        }, 350);
      })
      .catch(function () {
        $('scanStatus').textContent =
          'Webcam could not start. Please allow camera permission, '
          + 'or use Scan from Image.';
      });
  });
  function stopCam() {
    if (camTimer) clearInterval(camTimer);
    camTimer = null;
    if (camStream) camStream.getTracks().forEach(function (t) { t.stop(); });
    camStream = null;
    $('camVideo').classList.add('hidden');
    $('camStart').classList.remove('hidden');
    $('camStop').classList.add('hidden');
  }
  $('camStop').addEventListener('click', stopCam);

  /* ================= PDF TOOLS ================= */
  var PDFLib = window.PDFLib;
  function pdfStatus(msg) { $('pdfStatus').textContent = msg; }
  function fileBytes(file) { return file.arrayBuffer(); }

  $('viewFile').addEventListener('change', function () {
    var f = $('viewFile').files[0];
    if (!f) return;
    $('pdfViewer').src = URL.createObjectURL(f);
    $('pdfViewer').classList.remove('hidden');
    fileBytes(f).then(function (buf) {
      return PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
    }).then(function (doc) {
      $('viewInfo').textContent = f.name + ' • ' + doc.getPageCount()
        + ' page(s) • ' + Math.round(f.size / 1024) + ' KB';
    }).catch(function () {
      $('viewInfo').textContent = f.name + ' (viewer opened; page count unreadable)';
    });
  });

  $('mergeFiles').addEventListener('change', function () {
    var files = Array.from($('mergeFiles').files);
    $('mergeInfo').textContent = files.length
      ? files.map(function (f) { return f.name; }).join(', ') : '';
    $('mergeBtn').disabled = files.length < 2;
  });
  $('mergeBtn').addEventListener('click', function () {
    var files = Array.from($('mergeFiles').files);
    pdfStatus('Merging…');
    PDFLib.PDFDocument.create().then(function (out) {
      out.setProducer('Dastavej QR Generator & PDF');
      var chain = Promise.resolve();
      files.forEach(function (f) {
        chain = chain.then(function () {
          return fileBytes(f).then(function (buf) {
            return PDFLib.PDFDocument.load(buf);
          }).then(function (doc) {
            return out.copyPages(doc, doc.getPageIndices());
          }).then(function (pages) {
            pages.forEach(function (p) { out.addPage(p); });
          });
        });
      });
      return chain.then(function () { return out.save(); });
    }).then(function (bytes) {
      download(new Blob([bytes], { type: 'application/pdf' }), 'Dastavej-Merged.pdf');
      pdfStatus('Merged PDF downloaded.');
    }).catch(function () {
      pdfStatus('Merge failed. A file may be password-protected or damaged.');
    });
  });

  var toolFile = null;
  $('toolFile').addEventListener('change', function () {
    toolFile = $('toolFile').files[0] || null;
    var on = !!toolFile;
    ['splitBtn','watermarkBtn','pageNumBtn','compressBtn'].forEach(function (id) {
      $(id).disabled = !on; });
    if (!toolFile) { $('toolInfo').textContent = ''; return; }
    fileBytes(toolFile).then(function (buf) {
      return PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
    }).then(function (doc) {
      $('toolInfo').textContent = toolFile.name + ' • ' + doc.getPageCount()
        + ' page(s)';
    }).catch(function () {
      $('toolInfo').textContent = toolFile.name + ' (could not read page count)';
    });
  });
  function loadTool() {
    return fileBytes(toolFile).then(function (buf) {
      return PDFLib.PDFDocument.load(buf);
    });
  }
  function parseRange(text, total) {
    if (!text.trim()) return Array.from({ length: total }, function (_, i) { return i; });
    var out = [];
    text.split(',').forEach(function (part) {
      part = part.trim();
      var m = part.match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) {
        for (var i = parseInt(m[1],10); i <= parseInt(m[2],10); i++)
          if (i >= 1 && i <= total) out.push(i - 1);
      } else if (/^\d+$/.test(part)) {
        var n = parseInt(part, 10);
        if (n >= 1 && n <= total) out.push(n - 1);
      }
    });
    return out;
  }
  $('splitBtn').addEventListener('click', function () {
    pdfStatus('Splitting…');
    loadTool().then(function (doc) {
      var indices = parseRange($('splitRange').value, doc.getPageCount());
      if (!indices.length) throw new Error('range');
      return PDFLib.PDFDocument.create().then(function (out) {
        out.setProducer('Dastavej QR Generator & PDF');
        return out.copyPages(doc, indices).then(function (pages) {
          pages.forEach(function (p) { out.addPage(p); });
          return out.save();
        });
      });
    }).then(function (bytes) {
      download(new Blob([bytes], { type: 'application/pdf' }), 'Dastavej-Split.pdf');
      pdfStatus('Split PDF downloaded.');
    }).catch(function () {
      pdfStatus('Split failed. Check the page range, e.g. 1-3,5.');
    });
  });
  $('watermarkBtn').addEventListener('click', function () {
    var text = $('watermarkText').value.trim() || 'Dastavej';
    pdfStatus('Adding watermark…');
    loadTool().then(function (doc) {
      doc.setProducer('Dastavej QR Generator & PDF');
      return doc.embedFont(PDFLib.StandardFonts.HelveticaBold).then(function (font) {
        doc.getPages().forEach(function (page) {
          var size = page.getSize();
          page.drawText(text, {
            x: size.width / 2 - font.widthOfTextAtSize(text, 44) / 2,
            y: size.height / 2, size: 44, font: font,
            color: PDFLib.rgb(11/255, 61/255, 46/255), opacity: 0.16,
            rotate: PDFLib.degrees(32) });
        });
        return doc.save();
      });
    }).then(function (bytes) {
      download(new Blob([bytes], { type: 'application/pdf' }),
        'Dastavej-Watermarked.pdf');
      pdfStatus('Watermarked PDF downloaded.');
    }).catch(function () { pdfStatus('Watermark failed for that PDF.'); });
  });
  $('pageNumBtn').addEventListener('click', function () {
    pdfStatus('Adding page numbers…');
    loadTool().then(function (doc) {
      doc.setProducer('Dastavej QR Generator & PDF');
      return doc.embedFont(PDFLib.StandardFonts.Helvetica).then(function (font) {
        var total = doc.getPageCount();
        doc.getPages().forEach(function (page, i) {
          var label = 'Page ' + (i + 1) + ' of ' + total;
          page.drawText(label, {
            x: page.getSize().width / 2 - font.widthOfTextAtSize(label, 11) / 2,
            y: 24, size: 11, font: font,
            color: PDFLib.rgb(11/255, 61/255, 46/255) });
        });
        return doc.save();
      });
    }).then(function (bytes) {
      download(new Blob([bytes], { type: 'application/pdf' }),
        'Dastavej-Numbered.pdf');
      pdfStatus('Numbered PDF downloaded.');
    }).catch(function () { pdfStatus('Page numbers failed for that PDF.'); });
  });
  $('compressBtn').addEventListener('click', function () {
    pdfStatus('Compressing…');
    var before = toolFile.size;
    loadTool().then(function (doc) {
      doc.setProducer('Dastavej QR Generator & PDF');
      return doc.save({ useObjectStreams: true });
    }).then(function (bytes) {
      download(new Blob([bytes], { type: 'application/pdf' }),
        'Dastavej-Compressed.pdf');
      pdfStatus('Compressed: ' + Math.round(before / 1024) + ' KB → '
        + Math.round(bytes.length / 1024) + ' KB.');
    }).catch(function () { pdfStatus('Compress failed for that PDF.'); });
  });

  /* ================= MY GOOGLE DRIVE (solo storage) =================
   * Every user connects THEIR OWN Google account; encrypted PDFs live in
   * their own Drive appDataFolder (scope drive.appdata only). No central
   * server, no developer storage load. Same encrypted format as Android.
   * Web OAuth client registered 29 Dec 2026 in config.js (Testing mode:
   * only test-user emails connect until consent is published; origin
   * http://localhost only for now). Never fakes a connection. */
  var Drive = window.DastavejDrive;
  var GOOGLE_WEB_CLIENT_ID = window.DASTAVEJ_GOOGLE_WEB_CLIENT_ID || '';
  var driveToken = null, driveTokenClient = null;
  function driveState() {
    try { return JSON.parse(localStorage.getItem('dastavejDrive') || 'null'); }
    catch (e) { return null; }
  }
  function driveKeyBytes() {
    var st = driveState() || {};
    if (st.keyB64) return Drive.b64urlDecode(st.keyB64);
    var key = crypto.getRandomValues(new Uint8Array(32));
    st.keyB64 = Drive.b64urlEncode(key);
    localStorage.setItem('dastavejDrive', JSON.stringify(st));
    return key;
  }
  function humanSize(n) { return Drive.humanSize(n); }
  function renderCloud() {
    var st = driveState(), box = $('cloudState');
    if (st && st.email) {
      box.innerHTML = '<p><strong>My Google Drive Connected</strong></p>'
        + '<p>' + st.email + '</p>'
        + '<p class="muted">' + Drive.accountTotalLine(st.used || 0, st.quota || 0)
        + (st.lastSync ? ' • Last sync: ' + st.lastSync : '') + '</p>'
        + '<p class="muted">This total is your whole Google account. '
        + 'Dastavej did not use it.</p>'
        + '<p><strong>' + Drive.dastavejFilesLine(
            st.fileCount === undefined ? -1 : st.fileCount,
            st.fileBytes || 0) + '</strong></p>'
        + '<p class="muted">Files are encrypted on this computer before '
        + 'upload to your own Drive. Dastavej sees only its own private '
        + 'folder, never your other Drive files.</p>';
      $('connectCloud').textContent = 'Sync Now';
      $('changeCloud').classList.remove('hidden');
      $('disconnectCloud').classList.remove('hidden');
      $('uploadDriveWrap').classList.remove('hidden');
    } else {
      box.innerHTML = '';
      $('connectCloud').textContent = 'Connect My Drive';
      $('changeCloud').classList.add('hidden');
      $('disconnectCloud').classList.add('hidden');
      $('uploadDriveWrap').classList.add('hidden');
      $('driveFiles').innerHTML = '';
    }
  }
  function cloudNotLive() {
    $('cloudStatus').textContent =
      'Drive setup is being finished. My Google Drive is built and ready; '
      + 'one free registration step by the developer is being finished so '
      + 'Google recognises Dastavej. Nothing for you to do; your files '
      + 'stay safe on this computer, and when it opens, one tap on '
      + 'Connect My Drive links your own Google account and storage.';
  }
  function driveFetch(url, opts) {
    opts = opts || {};
    opts.headers = Object.assign({}, opts.headers || {},
      { Authorization: 'Bearer ' + driveToken });
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error('Drive error ' + r.status);
      return r;
    });
  }
  /* selectAccount=true always shows Google's email selection list;
     the default account is never connected silently. */
  function ensureDriveToken(cb, selectAccount) {
    if (driveToken && !selectAccount) { cb(driveToken); return; }
    if (!window.google || !google.accounts || !google.accounts.oauth2) {
      $('cloudStatus').textContent =
        'Google sign-in could not load. Check internet and try again.';
      return;
    }
    if (!driveTokenClient) {
      driveTokenClient = google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_WEB_CLIENT_ID, scope: Drive.SCOPE,
        callback: function (resp) {
          if (resp && resp.access_token) {
            driveToken = resp.access_token;
            if (ensureDriveToken._cb) ensureDriveToken._cb(driveToken);
          } else {
            $('cloudStatus').textContent = 'Drive connection cancelled. '
              + 'Dastavej Drive is in Google testing mode right now, so '
              + 'only approved test emails can connect. Choose the '
              + 'approved test email from the list.';
          }
        },
        error_callback: function () {
          $('cloudStatus').textContent = 'Google did not connect. '
            + 'Dastavej Drive is in Google testing mode right now, so '
            + 'only approved test emails can connect, and PC connect '
            + 'needs this page opened from localhost or its hosted '
            + 'address. Nothing was synced; files are safe here.';
        } });
    }
    ensureDriveToken._cb = cb;
    var st = driveState();
    driveTokenClient.requestAccessToken(selectAccount
      ? { prompt: 'select_account' }
      : (st && st.email ? { hint: st.email } : {}));
  }
  function refreshDriveAbout() {
    return driveFetch(Drive.aboutUrl()).then(function (r) { return r.json(); })
      .then(function (about) {
        var st = driveState() || {};
        st.email = about.user && about.user.emailAddress;
        st.used = about.storageQuota ? Number(about.storageQuota.usage || 0) : 0;
        st.quota = about.storageQuota && about.storageQuota.limit
          ? Number(about.storageQuota.limit) : 0;
        localStorage.setItem('dastavejDrive', JSON.stringify(st));
        renderCloud();
        return st;
      });
  }
  function listDriveFiles() {
    return driveFetch(Drive.listUrl()).then(function (r) { return r.json(); })
      .then(function (res) {
        var files = (res.files || []).map(function (f) {
          return { id: f.id,
            name: (f.appProperties && f.appProperties.originalName)
              || Drive.localName(f.name) || f.name,
            size: Number(f.size || 0) };
        });
        var stc = driveState() || {};
        stc.fileCount = files.length;
        stc.fileBytes = files.reduce(function (a, f) { return a + f.size; }, 0);
        localStorage.setItem('dastavejDrive', JSON.stringify(stc));
        renderCloud();
        var box = $('driveFiles');
        if (!files.length) {
          box.innerHTML = '<p class="muted">No PDFs in your Drive yet. '
            + 'Upload one below, or sync from your phone.</p>';
          return files;
        }
        box.innerHTML = '<h3>Your PDFs in Drive</h3>' + files.map(function (f, i) {
          return '<p>' + f.name + ' <span class="muted">('
            + humanSize(f.size) + ')</span> '
            + '<button class="btn" type="button" data-dl="' + i
            + '">Download</button> '
            + '<button class="btn" type="button" data-del="' + i
            + '">Delete</button></p>';
        }).join('');
        box.querySelectorAll('[data-dl]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var f = files[Number(btn.getAttribute('data-dl'))];
            driveFetch(Drive.API + '/files/' + f.id + '?alt=media')
              .then(function (r) { return r.arrayBuffer(); })
              .then(function (buf) {
                return Drive.decrypt(new Uint8Array(buf), driveKeyBytes());
              })
              .then(function (plain) {
                download(new Blob([plain], { type: 'application/pdf' }), f.name);
                $('cloudStatus').textContent = 'Downloaded ' + f.name;
              })
              .catch(function () {
                $('cloudStatus').textContent =
                  'Could not unlock that file. Is the recovery key the '
                  + 'same as on your phone?';
              });
          });
        });
        box.querySelectorAll('[data-del]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var f = files[Number(btn.getAttribute('data-del'))];
            driveFetch(Drive.API + '/files/' + f.id, { method: 'DELETE' })
              .then(function () {
                $('cloudStatus').textContent = 'Deleted ' + f.name
                  + ' from your Drive.';
                return listDriveFiles();
              })
              .catch(function () {
                $('cloudStatus').textContent = 'Delete failed. Try again.';
              });
          });
        });
        return files;
      });
  }
  function syncDrive() {
    ensureDriveToken(function () {
      refreshDriveAbout().then(listDriveFiles).then(function () {
        var st = driveState() || {};
        st.lastSync = new Date().toLocaleString();
        localStorage.setItem('dastavejDrive', JSON.stringify(st));
        renderCloud();
        $('cloudStatus').textContent =
          'Synced with your Google Drive. Upload PDFs below; phone PDFs '
          + 'appear here after phone sync.';
      }).catch(function () {
        $('cloudStatus').textContent =
          'No internet right now. Files will sync when you tap Sync Now.';
      });
    });
  }
  $('connectCloud').addEventListener('click', function () {
    if (!GOOGLE_WEB_CLIENT_ID) { cloudNotLive(); return; }
    var st = driveState();
    if (st && st.email) { syncDrive(); return; }
    driveKeyBytes();
    ensureDriveToken(function () {
      refreshDriveAbout().then(function (st2) {
        $('cloudStatus').textContent =
          'My Google Drive Connected: ' + st2.email
          + '. Save your recovery key below.';
        $('recoveryInput').value = Drive.keyToText(driveKeyBytes());
        return listDriveFiles();
      }).catch(function () {
        $('cloudStatus').textContent =
          'Could not connect. Check internet and tap Connect My Drive again.';
      });
    }, true);
  });
  $('changeCloud').addEventListener('click', function () {
    if (!GOOGLE_WEB_CLIENT_ID) { cloudNotLive(); return; }
    driveToken = null;
    ensureDriveToken(function () {
      refreshDriveAbout().then(function (st2) {
        $('cloudStatus').textContent =
          'My Google Drive Connected: ' + st2.email;
        return listDriveFiles();
      }).catch(function () {
        $('cloudStatus').textContent =
          'Could not connect. Check internet and try Change account again.';
      });
    }, true);
  });
  $('disconnectCloud').addEventListener('click', function () {
    var st = driveState() || {};
    delete st.email; delete st.used; delete st.quota; delete st.lastSync;
    delete st.fileCount; delete st.fileBytes;
    localStorage.setItem('dastavejDrive', JSON.stringify(st));
    if (driveToken && window.google && google.accounts.oauth2)
      google.accounts.oauth2.revoke(driveToken, function () {});
    driveToken = null;
    renderCloud();
    $('cloudStatus').textContent =
      'Disconnected. Files stay safe in your own Google Drive.';
  });
  $('driveUpload').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    ensureDriveToken(function () {
      file.arrayBuffer().then(function (buf) {
        return Drive.encrypt(new Uint8Array(buf), driveKeyBytes());
      }).then(function (enc) {
        var boundary = 'dastavej' + Date.now();
        var meta = JSON.stringify(
          Drive.metadata(file.name, file.lastModified || Date.now(), true));
        var head = new TextEncoder().encode('--' + boundary + '\r\n'
          + 'Content-Type: application/json; charset=UTF-8\r\n\r\n' + meta
          + '\r\n--' + boundary + '\r\n'
          + 'Content-Type: application/octet-stream\r\n\r\n');
        var tail = new TextEncoder().encode('\r\n--' + boundary + '--\r\n');
        var body = new Uint8Array(head.length + enc.length + tail.length);
        body.set(head, 0); body.set(enc, head.length);
        body.set(tail, head.length + enc.length);
        return driveFetch(Drive.UPLOAD_API
          + '/files?uploadType=multipart', {
            method: 'POST',
            headers: { 'Content-Type':
              'multipart/related; boundary=' + boundary },
            body: body });
      }).then(function () {
        $('cloudStatus').textContent =
          'Uploaded ' + file.name + ' to your Drive, encrypted.';
        return listDriveFiles();
      }).catch(function () {
        $('cloudStatus').textContent =
          'Upload failed. Check internet and try again.';
      });
    });
    this.value = '';
  });
  $('recoverCloud').addEventListener('click', function () {
    var key = Drive.keyFromText($('recoveryInput').value);
    if (!key) {
      $('cloudStatus').textContent =
        'That recovery key does not look right.';
      return;
    }
    var st = driveState() || {};
    st.keyB64 = Drive.b64urlEncode(key);
    localStorage.setItem('dastavejDrive', JSON.stringify(st));
    $('cloudStatus').textContent =
      'Recovery key saved. Now connect the same Google account.';
  });
  $('showRecoveryKey').addEventListener('click', function () {
    $('recoveryInput').value = Drive.keyToText(driveKeyBytes());
    $('cloudStatus').textContent =
      'Save this recovery key somewhere private. Without it, nobody can '
      + 'unlock your encrypted files on a new phone or PC.';
  });
  renderCloud();

  /* ================= BACKUP =================
   * Same .dastavej format as Android: PBKDF2-HMAC-SHA256 (60000),
   * salt(16) | ivLen(1) | iv | AES-256-GCM(zip). Zip holds PDFs plus
   * dastavej-data.json (QR history + settings). See PROVISIONS.md. */
  var backupPdfFiles = [];
  $('backupPdfs').addEventListener('change', function () {
    backupPdfFiles = Array.from($('backupPdfs').files);
    $('backupPdfInfo').textContent = backupPdfFiles.length
      ? backupPdfFiles.length + ' PDF(s) will be included: '
        + backupPdfFiles.map(function (f) { return f.name; }).join(', ')
      : '';
  });
  function deriveBackupKey(pin, salt) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pin),
      'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: salt, iterations: 60000, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false,
        ['encrypt', 'decrypt']);
    });
  }
  function encryptBackup(zipBytes, pin) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return deriveBackupKey(pin, salt).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, zipBytes);
    }).then(function (enc) {
      var out = new Uint8Array(16 + 1 + iv.length + enc.byteLength);
      out.set(salt, 0); out[16] = iv.length;
      out.set(iv, 17); out.set(new Uint8Array(enc), 17 + iv.length);
      return out;
    });
  }
  function decryptBackup(data, pin) {
    var salt = data.slice(0, 16), ivLen = data[16];
    var iv = data.slice(17, 17 + ivLen);
    var enc = data.slice(17 + ivLen);
    return deriveBackupKey(pin, salt).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, enc);
    });
  }
  $('exportBackup').addEventListener('click', function () {
    var pin = $('backupPin').value;
    if (pin.length < 4) {
      $('backupStatus').textContent = 'PIN must be at least 4 characters.';
      return;
    }
    var zip = new window.JSZip();
    zip.file(Core.BACKUP_DATA_NAME, Core.makeBackupData(
      localStorage.getItem('qrGenHistory') || '', settings, APP_VERSION));
    var chain = Promise.resolve();
    backupPdfFiles.forEach(function (f) {
      chain = chain.then(function () {
        return f.arrayBuffer().then(function (buf) { zip.file(f.name, buf); });
      });
    });
    chain.then(function () {
      return zip.generateAsync({ type: 'uint8array' });
    }).then(function (zipBytes) {
      return encryptBackup(zipBytes, pin);
    }).then(function (enc) {
      download(new Blob([enc], { type: 'application/octet-stream' }),
        'Dastavej-Backup.dastavej');
      $('backupStatus').textContent =
        'Backup downloaded. Restore it here or in the phone app with the same PIN.';
    }).catch(function () {
      $('backupStatus').textContent = 'Backup failed. Please try again.';
    });
  });
  $('importBackup').addEventListener('change', function () {
    var file = $('importBackup').files[0];
    var pin = $('backupPin').value;
    if (!file) return;
    if (pin.length < 4) {
      $('backupStatus').textContent = 'Type the backup PIN first, then choose the file.';
      $('importBackup').value = '';
      return;
    }
    file.arrayBuffer().then(function (buf) {
      return decryptBackup(new Uint8Array(buf), pin);
    }).then(function (zipBytes) {
      return window.JSZip.loadAsync(zipBytes);
    }).then(function (zip) {
      var jobs = [], pdfCount = 0;
      var restoredBox = $('restoredFiles'); restoredBox.innerHTML = '';
      Object.keys(zip.files).forEach(function (name) {
        var entry = zip.files[name];
        if (entry.dir) return;
        if (name === Core.BACKUP_DATA_NAME) {
          jobs.push(entry.async('string').then(function (json) {
            var data = Core.parseBackupData(json);
            if (!data) return;
            if (data.qrGenHistory != null)
              localStorage.setItem('qrGenHistory', data.qrGenHistory);
            if (data.settings) {
              settings = Object.assign({}, settings, data.settings);
              saveSettings(); applyTheme();
            }
            renderHistory();
          }));
        } else if (/\.pdf$/i.test(name)) {
          pdfCount++;
          jobs.push(entry.async('blob').then(function (blob) {
            var row = document.createElement('div');
            row.className = 'history-row';
            var grow = document.createElement('div');
            grow.className = 'grow'; grow.textContent = name;
            var btn = document.createElement('button');
            btn.className = 'btn'; btn.type = 'button';
            btn.textContent = 'Download PDF';
            btn.addEventListener('click', function () {
              download(new Blob([blob], { type: 'application/pdf' }), name);
            });
            row.appendChild(grow); row.appendChild(btn);
            restoredBox.appendChild(row);
          }));
        }
      });
      return Promise.all(jobs).then(function () { return pdfCount; });
    }).then(function (pdfCount) {
      $('backupStatus').textContent = 'Backup restored. QR history and '
        + 'settings are back' + (pdfCount
          ? ', with ' + pdfCount + ' PDF(s) ready to download below.' : '.');
      toast('Backup restored.');
    }).catch(function () {
      $('backupStatus').textContent = 'Restore failed. Wrong PIN or file.';
    });
    $('importBackup').value = '';
  });

  /* ---------- start ---------- */
  selectType('contact');
  renderHistory();
  /* Dastavej route link (12-20 places): #route=mode/place/place...
   * Open Scan screen with S/1..18/F markers and Leg buttons. */
  function openHashRoute() {
    if ((location.hash || '').indexOf('#route=') !== 0) return false;
    var btn = document.querySelector('.nav-item[data-screen="scan"]');
    if (btn) btn.click();
    showScanResult('QR_CODE', location.href);
    return true;
  }
  openHashRoute();
  window.addEventListener('hashchange', openHashRoute);
})();
