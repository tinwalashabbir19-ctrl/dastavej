/* Dastavej PC PDF Studio — Create / Edit / Scanner / Sign / Reader / Tools.
   Uses vendored pdf-lib (global PDFLib, MIT) and JSZip (global JSZip).
   PDF.js (Apache-2.0) is loaded lazily from cdnjs only for rendering/text;
   every feature degrades honestly to an embedded viewer + pdf-lib if the
   CDN is unreachable (offline PC). No other external dependency.
   Mount contract (parent index.html):
     <div class="studio-mount" data-studio="create|edit|scanner|sign|reader|tools"></div>
   Shared document: window.DastavejStudio.current {bytes,name,size}
   Pure helpers are exported for Node tests via the module.exports guard. */
(function (global) {
'use strict';

/* ============================ pure helpers ============================ */
var PAGE_SIZES = {
  A4: [595.28, 841.89], A5: [419.53, 595.28], Letter: [612, 792],
  Legal: [612, 1008], A3: [841.89, 1190.55]
};
var TEMPLATES = [
  { id: 'letter',     name: 'Formal Letter',        desc: 'Sender, recipient, subject and body' },
  { id: 'invoice',    name: 'Invoice',              desc: 'Items, tax, discount, total in words' },
  { id: 'quotation',  name: 'Quotation',            desc: 'Items, validity and terms' },
  { id: 'receipt',    name: 'Receipt',              desc: 'Payment received with amount in words' },
  { id: 'resume',     name: 'Resume',               desc: 'Profile, experience, skills, education' },
  { id: 'agreement',  name: 'Agreement',            desc: 'Parties, numbered clauses, signatures' },
  { id: 'certificate',name: 'Certificate',          desc: 'Landscape award certificate' },
  { id: 'mandal',     name: 'Mandal / Community Form', desc: 'Membership application form' },
  { id: 'leave',      name: 'Leave Application',    desc: 'Employee leave request' },
  { id: 'rent',       name: 'Rent Receipt',         desc: 'Monthly rent with amount in words' }
];
var ONES = ['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten',
  'Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
var TENS = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
function twoDigitWords(n) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
}
function threeDigitWords(n) {
  var h = Math.floor(n / 100), r = n % 100, out = '';
  if (h) out += ONES[h] + ' Hundred';
  if (r) out += (out ? ' ' : '') + twoDigitWords(r);
  return out;
}
/* Indian numbering: thousand, lakh, crore. Returns e.g. "One Lakh ... Only". */
function amountInWords(amount) {
  var n = Math.round(Math.abs(Number(amount) || 0));
  if (n === 0) return 'Zero Only';
  var crore = Math.floor(n / 10000000); n %= 10000000;
  var lakh = Math.floor(n / 100000); n %= 100000;
  var thousand = Math.floor(n / 1000); n %= 1000;
  var parts = [];
  if (crore) parts.push(amountInWords(crore).replace(/ Only$/, '') + ' Crore');
  if (lakh) parts.push(twoDigitWords(lakh) + ' Lakh');
  if (thousand) parts.push(twoDigitWords(thousand) + ' Thousand');
  if (n) parts.push(threeDigitWords(n));
  return parts.join(' ') + ' Only';
}
/* Parse "1-3,5, 8-10" into sorted unique 1-based page numbers within total. */
function parseSplitRange(text, total) {
  var out = {}, s = String(text == null ? '' : text).trim();
  if (!s) return [];
  s.split(',').forEach(function (part) {
    part = part.trim(); if (!part) return;
    var m = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      var a = +m[1], b = +m[2]; if (a > b) { var t = a; a = b; b = t; }
      for (var i = a; i <= b; i++) if (i >= 1 && (!total || i <= total)) out[i] = true;
    } else if (/^\d+$/.test(part)) {
      var v = +part; if (v >= 1 && (!total || v <= total)) out[v] = true;
    }
  });
  return Object.keys(out).map(Number).sort(function (a, b) { return a - b; });
}
/* Plan a page operation on a 0-based order array. Returns a NEW order array
   (or null when the operation is impossible, e.g. deleting the last page).
   op: {type:'rotate'|'delete'|'duplicate'|'up'|'down', index} — rotate keeps
   order (rotation tracked separately); extract uses parseSplitRange. */
function pageOpsPlan(order, op) {
  var next = (order || []).slice(), i = op && op.index;
  if (i == null || i < 0 || i >= next.length) return null;
  switch (op.type) {
    case 'rotate': return next;
    case 'delete': if (next.length <= 1) return null; next.splice(i, 1); return next;
    case 'duplicate': next.splice(i + 1, 0, next[i]); return next;
    case 'up': if (i === 0) return null; next.splice(i - 1, 0, next.splice(i, 1)[0]); return next;
    case 'down': if (i === next.length - 1) return null;
      next.splice(i + 1, 0, next.splice(i, 1)[0]); return next;
    default: return null;
  }
}
/* Parse invoice-style item lines: "Description | qty | rate" per line. */
function parseItems(text) {
  return String(text || '').split(/\n/).map(function (line) {
    var p = line.split('|').map(function (x) { return x.trim(); });
    if (!p[0]) return null;
    var qty = parseFloat(p[1]) || 1, rate = parseFloat(p[2]) || 0;
    return { desc: p[0], qty: qty, rate: rate, amount: qty * rate };
  }).filter(Boolean);
}
function computeTotals(items, taxPct, discount) {
  var subtotal = (items || []).reduce(function (s, it) { return s + it.amount; }, 0);
  var tax = subtotal * (Number(taxPct) || 0) / 100;
  var disc = Number(discount) || 0;
  return { subtotal: subtotal, tax: tax, discount: disc, total: subtotal + tax - disc };
}
function money(n) {
  return 'Rs. ' + (Number(n) || 0).toLocaleString('en-IN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function wrapText(text, maxChars) {
  var lines = [];
  String(text == null ? '' : text).split(/\n/).forEach(function (para) {
    if (!para.trim()) { lines.push(''); return; }
    var words = para.split(/\s+/), line = '';
    words.forEach(function (w) {
      while (w.length > maxChars) { if (line) { lines.push(line); line = ''; }
        lines.push(w.slice(0, maxChars)); w = w.slice(maxChars); }
      if ((line + ' ' + w).trim().length > maxChars) { lines.push(line); line = w; }
      else line = (line + ' ' + w).trim();
    });
    if (line) lines.push(line);
  });
  return lines;
}
var HELPERS = { PAGE_SIZES: PAGE_SIZES, TEMPLATES: TEMPLATES, amountInWords: amountInWords,
  parseSplitRange: parseSplitRange, pageOpsPlan: pageOpsPlan, parseItems: parseItems,
  computeTotals: computeTotals, money: money, wrapText: wrapText };
if (typeof module !== 'undefined' && module.exports) module.exports = HELPERS;
if (typeof document === 'undefined') return; /* Node test context: helpers only */

/* ============================ shared state ============================ */
var listeners = [];
var Studio = global.DastavejStudio = {
  current: null, /* {bytes:Uint8Array, name:string, size:number} */
  helpers: HELPERS,
  setCurrent: function (bytes, name) {
    Studio.current = { bytes: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
      name: name || 'document.pdf', size: bytes.length };
    Studio._pdfjsDoc = null; Studio._pdfjsKey = null;
    listeners.forEach(function (fn) { try { fn(Studio.current); } catch (e) {} });
    return Studio.current;
  },
  getCurrent: function () { return Studio.current; },
  onCurrent: function (fn) { listeners.push(fn); },
  ops: [], /* edit annotations, shared so Sign/Tools see the same document */
  signature: null /* {dataUrl, name, initials, method} */
};

/* ============================ small utilities ============================ */
function $(root, sel) { return root.querySelector(sel); }
function $all(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
  return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function uid() { return 'op' + Math.random().toString(36).slice(2, 9); }
function today() { return new Date().toISOString().slice(0, 10); }
function download(bytes, name, mime) {
  var blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type: mime || 'application/pdf' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function readFile(file) {
  return file.arrayBuffer().then(function (buf) { return new Uint8Array(buf); });
}
function dataUrlBytes(dataUrl) {
  var b64 = dataUrl.split(',')[1] || '', bin = atob(b64), out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToBase64(bytes) {
  var s = ''; for (var i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function base64ToBytes(b64) {
  var bin = atob(b64), out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function hexColor(hex) {
  var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '#123528'));
  if (!m) return global.PDFLib.rgb(0.07, 0.21, 0.16);
  var v = parseInt(m[1], 16);
  return global.PDFLib.rgb(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
}
function setStatus(root, msg, isErr) {
  var el = $(root, '.studio-status'); if (!el) return;
  el.textContent = msg || ''; el.classList.toggle('studio-err', !!isErr);
}
function busy(btn, fn) {
  return function () {
    if (btn) btn.disabled = true;
    return Promise.resolve().then(fn).catch(function (e) {
      var mount = btn && btn.closest('.studio-mount');
      if (mount) setStatus(mount, 'Sorry, that did not work: ' + (e && e.message || e), true);
    }).then(function () { if (btn) btn.disabled = false; });
  };
}
function field(label, inner) {
  return '<div class="studio-field"><label>' + esc(label) + '</label>' + inner + '</div>';
}
function textInput(name, value, ph) {
  return '<input data-f="' + name + '" value="' + esc(value || '') + '" placeholder="' + esc(ph || '') + '">';
}
function areaInput(name, value, ph) {
  return '<textarea data-f="' + name + '" placeholder="' + esc(ph || '') + '">' + esc(value || '') + '</textarea>';
}
function formValues(root) {
  var out = {};
  $all(root, '[data-f]').forEach(function (el) { out[el.getAttribute('data-f')] = el.value; });
  return out;
}
function requirePdfLib() {
  if (!global.PDFLib) throw new Error('pdf-lib is not loaded on this page.');
  return global.PDFLib;
}
function openPdfButton(label) {
  return '<label class="studio-btn studio-file-label">' + esc(label) +
    '<input type="file" accept="application/pdf,.pdf" class="studio-hidden" data-open-pdf></label>';
}
function wireOpenPdf(root, after) {
  $all(root, '[data-open-pdf]').forEach(function (input) {
    input.addEventListener('change', function () {
      var f = input.files[0]; if (!f) return;
      readFile(f).then(function (bytes) {
        Studio.setCurrent(bytes, f.name);
        setStatus(root, 'Opened ' + f.name + ' (' + Math.round(f.size / 1024) + ' KB). ' +
          'This document is now shared with Edit, Sign, Reader and Tools.');
        if (after) after();
      }).catch(function (e) { setStatus(root, 'Could not open that file: ' + e.message, true); });
      input.value = '';
    });
  });
}
function currentLabel() {
  return Studio.current ? 'Current document: ' + Studio.current.name +
    ' (' + Math.round(Studio.current.size / 1024) + ' KB)'
    : 'No document open yet. Open a PDF here, or create one in the Create section.';
}

/* ============================ PDF.js (lazy, optional) ============================ */
var pdfjsPromise = null;
function loadPdfJs() {
  if (global.pdfjsLib) return Promise.resolve(global.pdfjsLib);
  if (pdfjsPromise) return pdfjsPromise;
  pdfjsPromise = new Promise(function (resolve) {
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    s.onload = function () {
      try { global.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; } catch (e) {}
      resolve(global.pdfjsLib || null);
    };
    s.onerror = function () { resolve(null); };
    document.head.appendChild(s);
    setTimeout(function () { resolve(global.pdfjsLib || null); }, 8000);
  });
  return pdfjsPromise;
}
function pdfJsDoc(bytes) {
  return loadPdfJs().then(function (lib) {
    if (!lib) return null;
    var hash = 0;
    for (var hi = 0; hi < bytes.length; hi += Math.max(1, Math.floor(bytes.length / 512)))
      hash = ((hash * 31) + bytes[hi]) >>> 0;
    var key = bytes.length + ':' + hash;
    if (Studio._pdfjsDoc && Studio._pdfjsKey === key) return Studio._pdfjsDoc;
    return lib.getDocument({ data: bytes.slice() }).promise.then(function (doc) {
      Studio._pdfjsDoc = doc; Studio._pdfjsKey = key; return doc;
    }).catch(function () { return null; });
  });
}
function renderPdfPage(doc, pageNum, canvas, scale) {
  return doc.getPage(pageNum).then(function (page) {
    var vp = page.getViewport({ scale: scale });
    canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
    return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise
      .then(function () { return page; });
  });
}
function extractAllText(bytes) {
  return pdfJsDoc(bytes).then(function (doc) {
    if (!doc) return null;
    var pages = [];
    var chain = Promise.resolve();
    for (var i = 1; i <= doc.numPages; i++) (function (n) {
      chain = chain.then(function () {
        return doc.getPage(n).then(function (p) { return p.getTextContent(); })
          .then(function (tc) {
            pages[n - 1] = tc.items.map(function (it) { return it.str; }).join(' ');
          });
      });
    })(i);
    return chain.then(function () { return pages; });
  });
}
/* Page size/count via pdf-lib (always available, no CDN needed). */
function pdfInfo(bytes) {
  var L = requirePdfLib();
  return L.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (doc) {
    return { doc: doc, count: doc.getPageCount(),
      sizes: doc.getPages().map(function (p) { var s = p.getSize(); return [s.width, s.height]; }) };
  });
}

/* ============================ PDF writer helper ============================ */
/* Top-down cursor writer over pdf-lib so templates read like documents. */
function Writer(doc, size, landscape) {
  var L = global.PDFLib;
  this.doc = doc; this.L = L;
  this.w = landscape ? size[1] : size[0]; this.h = landscape ? size[0] : size[1];
  this.margin = 48; this.y = this.h - this.margin;
  this.page = doc.addPage([this.w, this.h]);
  this.bottle = L.rgb(0.043, 0.24, 0.18); this.mint = L.rgb(0.62, 0.91, 0.79);
  this.ink = L.rgb(0.07, 0.21, 0.16); this.grey = L.rgb(0.35, 0.42, 0.38);
  this.cream = L.rgb(0.99, 0.96, 0.89);
}
Writer.prototype.fonts = function () {
  var L = this.L, self = this;
  return Promise.all([
    this.doc.embedFont(L.StandardFonts.Helvetica),
    this.doc.embedFont(L.StandardFonts.HelveticaBold),
    this.doc.embedFont(L.StandardFonts.TimesRoman),
    this.doc.embedFont(L.StandardFonts.TimesRomanBold),
    this.doc.embedFont(L.StandardFonts.TimesRomanItalic)
  ]).then(function (f) {
    self.f = { sans: f[0], sansB: f[1], serif: f[2], serifB: f[3], serifI: f[4] };
    return self;
  });
};
Writer.prototype.newPage = function () {
  this.page = this.doc.addPage([this.w, this.h]); this.y = this.h - this.margin;
};
Writer.prototype.ensure = function (need) { if (this.y - need < this.margin) this.newPage(); };
Writer.prototype.text = function (str, opts) {
  opts = opts || {};
  var size = opts.size || 11, font = opts.font || this.f.sans;
  var width = opts.width || (this.w - this.margin * 2);
  var maxChars = Math.max(8, Math.floor(width / (size * 0.5)));
  var lines = wrapText(str, maxChars), self = this;
  lines.forEach(function (line) {
    self.ensure(size * 1.5);
    var x = opts.x != null ? opts.x : self.margin;
    if (opts.align === 'center')
      x = (self.w - font.widthOfTextAtSize(line, size)) / 2;
    else if (opts.align === 'right')
      x = self.w - self.margin - font.widthOfTextAtSize(line, size);
    self.y -= size * 1.35;
    if (line) self.page.drawText(line, { x: x, y: self.y, size: size, font: font,
      color: opts.color || self.ink });
  });
  this.y -= (opts.after != null ? opts.after : 4);
  return this;
};
Writer.prototype.rule = function (color, thickness) {
  this.ensure(14); this.y -= 6;
  this.page.drawLine({ start: { x: this.margin, y: this.y },
    end: { x: this.w - this.margin, y: this.y },
    thickness: thickness || 1, color: color || this.mint });
  this.y -= 8; return this;
};
Writer.prototype.band = function (title, sub) {
  this.page.drawRectangle({ x: 0, y: this.h - 92, width: this.w, height: 92, color: this.bottle });
  this.page.drawRectangle({ x: 0, y: this.h - 98, width: this.w, height: 6, color: this.mint });
  this.page.drawText(title, { x: this.margin, y: this.h - 56, size: 24,
    font: this.f.sansB, color: this.cream });
  if (sub) this.page.drawText(sub, { x: this.margin, y: this.h - 78, size: 11,
    font: this.f.sans, color: this.mint });
  this.y = this.h - 130; return this;
};
Writer.prototype.kv = function (label, value) {
  this.ensure(20); this.y -= 15;
  this.page.drawText(label, { x: this.margin, y: this.y, size: 11,
    font: this.f.sansB, color: this.bottle });
  var lines = wrapText(value || '-', 62);
  var self = this;
  lines.forEach(function (line, i) {
    if (i > 0) { self.ensure(16); self.y -= 14; }
    self.page.drawText(line, { x: self.margin + 150, y: self.y, size: 11,
      font: self.f.sans, color: self.ink });
  });
  this.y -= 3; return this;
};
Writer.prototype.table = function (heads, rows, widths) {
  var self = this, totalW = this.w - this.margin * 2;
  var cols = widths.map(function (w) { return w * totalW; });
  function row(cells, bold, fill) {
    self.ensure(24); self.y -= 20;
    if (fill) self.page.drawRectangle({ x: self.margin, y: self.y - 5,
      width: totalW, height: 22, color: fill });
    var x = self.margin;
    cells.forEach(function (cell, i) {
      var s = String(cell), font = bold ? self.f.sansB : self.f.sans;
      while (s.length > 3 && font.widthOfTextAtSize(s, 10.5) > cols[i] - 10)
        s = s.slice(0, -4) + '...';
      var tx = i === 0 ? x + 6 : x + cols[i] - 6 - font.widthOfTextAtSize(s, 10.5);
      self.page.drawText(s, { x: tx, y: self.y, size: 10.5, font: font,
        color: bold && fill ? self.cream : self.ink });
      x += cols[i];
    });
    self.page.drawLine({ start: { x: self.margin, y: self.y - 6 },
      end: { x: self.w - self.margin, y: self.y - 6 }, thickness: 0.5, color: self.mint });
  }
  row(heads, true, this.bottle);
  rows.forEach(function (r) { row(r, false, null); });
  this.y -= 10; return this;
};
Writer.prototype.signLine = function (label, x) {
  this.ensure(60); this.y -= 44;
  this.page.drawLine({ start: { x: x, y: this.y }, end: { x: x + 180, y: this.y },
    thickness: 1, color: this.ink });
  this.page.drawText(label, { x: x, y: this.y - 16, size: 10.5,
    font: this.f.sans, color: this.grey });
  this.y -= 24; return this;
};

/* ============================ templates ============================ */
var ITEMS_PH = 'One item per line: Description | Qty | Rate';
var TEMPLATE_FIELDS = {
  letter: [['from','Your name and address','area'],['to','Recipient name and address','area'],
    ['date','Date','date'],['subject','Subject','text'],['body','Letter body','area'],['sign','Your name (signature)','text']],
  invoice: [['business','Business name','text'],['businessAddr','Business address','area'],
    ['client','Billed to','area'],['number','Invoice number','text'],['date','Date','date'],
    ['due','Due date','date'],['items','Items','items'],['tax','Tax percent','number'],
    ['discount','Discount (Rs.)','number'],['notes','Notes','area']],
  quotation: [['business','Business name','text'],['businessAddr','Business address','area'],
    ['client','Prepared for','area'],['number','Quotation number','text'],['date','Date','date'],
    ['valid','Valid until','date'],['items','Items','items'],['tax','Tax percent','number'],
    ['discount','Discount (Rs.)','number'],['terms','Terms','area']],
  receipt: [['business','Received by (name / business)','text'],['from','Received from','text'],
    ['amount','Amount (Rs.)','number'],['purpose','Towards / purpose','text'],
    ['mode','Payment mode (Cash / UPI / Bank)','text'],['number','Receipt number','text'],['date','Date','date']],
  resume: [['name','Full name','text'],['role','Job title','text'],['contact','Phone, email, city','text'],
    ['summary','Professional summary','area'],['experience','Experience (one role per line)','area'],
    ['skills','Skills (comma separated)','area'],['education','Education','area']],
  agreement: [['title','Agreement title','text'],['partyA','Party A (full name and address)','area'],
    ['partyB','Party B (full name and address)','area'],['date','Date','date'],
    ['clauses','Clauses (one clause per line)','area'],['place','Place of signing','text']],
  certificate: [['org','Organisation name','text'],['title','Certificate title','text'],
    ['name','Awarded to','text'],['reason','For (reason / achievement)','area'],
    ['date','Date','date'],['signer','Authorised signatory','text']],
  mandal: [['mandal','Mandal / community name','text'],['name','Applicant full name','text'],
    ['father','Father / spouse name','text'],['address','Full address','area'],
    ['phone','Mobile number','text'],['email','Email','text'],['dob','Date of birth','date'],
    ['occupation','Occupation','text'],['category','Membership category','text'],
    ['amount','Membership amount (Rs.)','number'],['date','Application date','date']],
  leave: [['name','Employee name','text'],['role','Designation / department','text'],
    ['manager','Addressed to (manager)','text'],['from','Leave from','date'],['to','Leave to','date'],
    ['days','Number of days','text'],['reason','Reason for leave','area'],['date','Date','date']],
  rent: [['landlord','Landlord name','text'],['tenant','Tenant name','text'],
    ['property','Property address','area'],['amount','Rent amount (Rs.)','number'],
    ['month','Rent for month','text'],['mode','Payment mode (Cash / UPI / Bank)','text'],
    ['number','Receipt number','text'],['date','Date','date']]
};
function itemsBlock(w, v, totalsLabel) {
  var items = parseItems(v.items), t = computeTotals(items, v.tax, v.discount);
  w.table(['Description', 'Qty', 'Rate', 'Amount'],
    items.length ? items.map(function (it) {
      return [it.desc, String(it.qty), money(it.rate), money(it.amount)]; })
      : [['No items entered', '-', '-', money(0)]],
    [0.52, 0.12, 0.18, 0.18]);
  w.text('Subtotal: ' + money(t.subtotal), { align: 'right', size: 11 });
  if (t.tax) w.text('Tax (' + (v.tax || 0) + '%): ' + money(t.tax), { align: 'right', size: 11 });
  if (t.discount) w.text('Discount: - ' + money(t.discount), { align: 'right', size: 11 });
  w.text(totalsLabel + ': ' + money(t.total), { align: 'right', size: 14, font: w.f.sansB, color: w.bottle });
  w.text('Amount in words: ' + amountInWords(t.total) + '.', { size: 11, font: w.f.serifI });
  return t;
}
function buildTemplate(id, v) {
  var L = requirePdfLib();
  return L.PDFDocument.create().then(function (doc) {
    var w = new Writer(doc, PAGE_SIZES.A4, id === 'certificate');
    return w.fonts().then(function () {
      if (id === 'letter') {
        w.text(v.from || '', { size: 11 }); w.text(v.date || today(), { align: 'right' });
        w.rule(); w.text('To,', { font: w.f.sansB }); w.text(v.to || '', {});
        w.text('Subject: ' + (v.subject || ''), { font: w.f.sansB, color: w.bottle, after: 10 });
        w.text('Respected Sir / Madam,', {});
        w.text(v.body || '', { size: 11.5, after: 14 });
        w.text('Yours faithfully,', {}); w.signLine(v.sign || 'Signature', w.margin);
      } else if (id === 'invoice' || id === 'quotation') {
        var inv = id === 'invoice';
        w.band(inv ? 'INVOICE' : 'QUOTATION', v.business || '');
        w.text(v.businessAddr || '', { size: 10.5, color: w.grey });
        w.kv(inv ? 'Billed to' : 'Prepared for', v.client);
        w.kv(inv ? 'Invoice number' : 'Quotation number', v.number);
        w.kv('Date', v.date || today());
        w.kv(inv ? 'Due date' : 'Valid until', inv ? v.due : v.valid);
        w.y -= 8; itemsBlock(w, v, inv ? 'Total payable' : 'Estimated total');
        if (inv && v.notes) { w.text('Notes', { font: w.f.sansB, color: w.bottle }); w.text(v.notes, {}); }
        if (!inv && v.terms) { w.text('Terms and conditions', { font: w.f.sansB, color: w.bottle }); w.text(v.terms, {}); }
        w.signLine('Authorised signature', w.w - w.margin - 180);
      } else if (id === 'receipt') {
        w.band('RECEIPT', v.business || '');
        w.kv('Receipt number', v.number); w.kv('Date', v.date || today());
        w.rule();
        w.text('Received with thanks from ' + (v.from || '________') + ' the sum of ' +
          money(v.amount) + ' (' + amountInWords(v.amount) + ')' +
          (v.purpose ? ' towards ' + v.purpose : '') +
          (v.mode ? ', paid by ' + v.mode : '') + '.', { size: 12.5, after: 16 });
        w.signLine('Received by', w.w - w.margin - 180);
      } else if (id === 'resume') {
        w.band(v.name || 'Your Name', v.role || '');
        w.text(v.contact || '', { size: 10.5, color: w.grey }); w.rule();
        [['Professional Summary', v.summary], ['Experience', v.experience],
         ['Skills', v.skills], ['Education', v.education]].forEach(function (sec) {
          if (!sec[1]) return;
          w.text(sec[0].toUpperCase(), { font: w.f.sansB, color: w.bottle, size: 12, after: 2 });
          String(sec[1]).split(/\n/).forEach(function (line) {
            if (line.trim()) w.text('-  ' + line.trim(), { size: 11 });
          });
          w.y -= 8;
        });
      } else if (id === 'agreement') {
        w.text((v.title || 'AGREEMENT').toUpperCase(),
          { align: 'center', size: 20, font: w.f.serifB, color: w.bottle });
        w.rule();
        w.text('This agreement is made on ' + (v.date || today()) + ' between:', { size: 11.5 });
        w.text('Party A: ' + (v.partyA || ''), { size: 11.5 });
        w.text('Party B: ' + (v.partyB || ''), { size: 11.5, after: 10 });
        String(v.clauses || '').split(/\n/).filter(function (c) { return c.trim(); })
          .forEach(function (clause, i) {
            w.text((i + 1) + '.  ' + clause.trim(), { size: 11.5 });
          });
        w.y -= 10;
        w.text('Signed at ' + (v.place || '________') + ' on ' + (v.date || today()) + '.', {});
        var y0 = w.y;
        w.signLine('Party A signature', w.margin);
        w.y = y0; w.signLine('Party B signature', w.w - w.margin - 180);
      } else if (id === 'certificate') {
        var L2 = w.L;
        w.page.drawRectangle({ x: 28, y: 28, width: w.w - 56, height: w.h - 56,
          borderColor: w.bottle, borderWidth: 3 });
        w.page.drawRectangle({ x: 40, y: 40, width: w.w - 80, height: w.h - 80,
          borderColor: w.mint, borderWidth: 1.2 });
        w.margin = 90; w.y = w.h - 110;
        w.text(v.org || '', { align: 'center', size: 15, font: w.f.sansB, color: w.bottle });
        w.text((v.title || 'Certificate of Appreciation').toUpperCase(),
          { align: 'center', size: 30, font: w.f.serifB, color: w.bottle, after: 6 });
        w.text('This certificate is proudly presented to', { align: 'center', font: w.f.serifI, size: 13 });
        w.text(v.name || '', { align: 'center', size: 34, font: w.f.serifB, after: 2 });
        w.rule(w.bottle, 1.5);
        w.text(v.reason || '', { align: 'center', size: 13, font: w.f.serif });
        w.y -= 26;
        w.text('Date: ' + (v.date || today()), { size: 11.5, x: 100 });
        var yy = w.y + 18;
        w.page.drawLine({ start: { x: w.w - 280, y: yy }, end: { x: w.w - 100, y: yy },
          thickness: 1, color: w.ink });
        w.page.drawText(v.signer || 'Authorised signatory',
          { x: w.w - 280, y: yy - 18, size: 11, font: w.f.sans, color: w.grey });
      } else if (id === 'mandal') {
        w.band('MEMBERSHIP APPLICATION', v.mandal || '');
        w.kv('Applicant name', v.name); w.kv('Father / spouse', v.father);
        w.kv('Address', v.address); w.kv('Mobile', v.phone); w.kv('Email', v.email);
        w.kv('Date of birth', v.dob); w.kv('Occupation', v.occupation);
        w.kv('Category', v.category);
        w.kv('Amount', money(v.amount) + ' (' + amountInWords(v.amount) + ')');
        w.kv('Date', v.date || today());
        w.rule();
        w.text('Declaration: I confirm the above details are correct and I agree to ' +
          'follow the rules of the Mandal / community.', { size: 11, after: 8 });
        w.page.drawRectangle({ x: w.w - w.margin - 150, y: w.y - 78, width: 150, height: 78,
          borderColor: w.bottle, borderWidth: 1 });
        w.page.drawText('Office stamp', { x: w.w - w.margin - 112, y: w.y - 46,
          size: 10, font: w.f.sans, color: w.grey });
        w.signLine('Applicant signature', w.margin);
      } else if (id === 'leave') {
        w.text(v.name || '', { font: w.f.sansB, size: 13 });
        w.text(v.role || '', { color: w.grey });
        w.text(v.date || today(), { align: 'right' }); w.rule();
        w.text('To,', { font: w.f.sansB }); w.text(v.manager || '', {});
        w.text('Subject: Application for leave from ' + (v.from || '') + ' to ' + (v.to || ''),
          { font: w.f.sansB, color: w.bottle, after: 10 });
        w.text('Respected Sir / Madam,', {});
        w.text('I respectfully request leave for ' + (v.days || '___') + ' day(s), from ' +
          (v.from || '') + ' to ' + (v.to || '') + '.', { size: 11.5 });
        w.text(v.reason || '', { size: 11.5 });
        w.text('I will complete my pending work before proceeding and remain reachable ' +
          'for urgent matters. Kindly grant me leave for the above period.', { size: 11.5, after: 14 });
        w.text('Yours faithfully,', {}); w.signLine(v.name || 'Signature', w.margin);
      } else if (id === 'rent') {
        w.band('RENT RECEIPT', v.landlord || '');
        w.kv('Receipt number', v.number); w.kv('Date', v.date || today());
        w.rule();
        w.text('Received with thanks from ' + (v.tenant || '________') + ' the sum of ' +
          money(v.amount) + ' (' + amountInWords(v.amount) + ') towards rent for ' +
          (v.month || '________') + ' for the property at ' + (v.property || '________') +
          (v.mode ? ', paid by ' + v.mode : '') + '.', { size: 12.5, after: 16 });
        w.signLine('Landlord signature', w.w - w.margin - 180);
      }
      doc.setTitle((TEMPLATES.filter(function (t) { return t.id === id; })[0] || {}).name || 'Dastavej');
      doc.setProducer('Dastavej QR Generator & PDF');
      return doc.save();
    });
  });
}

/* ============================ CREATE mount ============================ */
function buildCreate(root) {
  var sizeOptions = Object.keys(PAGE_SIZES).map(function (s) {
    return '<option' + (s === 'A4' ? ' selected' : '') + '>' + s + '</option>'; }).join('');
  root.innerHTML = '<div class="studio-wrap">' +
    '<div class="studio-card"><h3>Create a PDF</h3>' +
    '<p class="studio-note" data-current></p><div class="studio-status"></div>' +
    '<div class="studio-grid">' +
      '<div><h4>Blank PDF</h4><div class="studio-row">' +
        field('Pages', '<input data-blank-pages type="number" min="1" max="200" value="1">') +
        field('Page size', '<select data-blank-size>' + sizeOptions + '</select>') +
        field('Orientation', '<select data-blank-orient><option>Portrait</option><option>Landscape</option></select>') +
      '</div><div class="studio-toolbar"><button class="studio-btn studio-btn-primary" data-blank>Download blank PDF</button>' +
      '<button class="studio-btn" data-blank-edit>Create and open in editor</button></div></div>' +
      '<div><h4>Images to PDF</h4><p class="studio-note">Choose one or more JPG or PNG images. Each image becomes one page, fitted with a small margin.</p>' +
      '<div class="studio-row">' + field('Page size', '<select data-img-size>' + sizeOptions + '</select>') + '</div>' +
      '<div class="studio-toolbar"><label class="studio-btn studio-file-label">Choose images' +
      '<input type="file" accept="image/png,image/jpeg" multiple class="studio-hidden" data-images></label></div></div>' +
    '</div>' +
    '<h4>Text to PDF</h4><div class="studio-row">' +
      field('Title', textInput('txtTitle', '', 'Document title')) +
      field('Page size', '<select data-txt-size>' + sizeOptions + '</select>') +
      field('Text size', '<input data-txt-font type="number" min="8" max="28" value="12">') +
    '</div>' + field('Your text', areaInput('txtBody', '', 'Type or paste your text here. Long text flows to new pages automatically.')) +
    '<div class="studio-toolbar"><button class="studio-btn studio-btn-primary" data-text-pdf>Download text PDF</button>' +
    '<button class="studio-btn" data-text-edit>Create and open in editor</button></div></div>' +
    '<div class="studio-card"><h3>Ready templates</h3>' +
    '<p class="studio-note">Pick a template, fill the fields, then download. Invoice, quotation, receipt and rent receipt calculate totals and write the amount in words for you.</p>' +
    '<div class="studio-template-grid">' + TEMPLATES.map(function (t) {
      return '<button class="studio-btn studio-template" data-template="' + t.id + '"><b>' +
        esc(t.name) + '</b><span>' + esc(t.desc) + '</span></button>'; }).join('') + '</div>' +
    '<div data-template-form></div></div></div>';

  function refreshCurrent() { $(root, '[data-current]').textContent = currentLabel(); }
  refreshCurrent(); Studio.onCurrent(refreshCurrent);

  function blankPdf() {
    var L = requirePdfLib(), n = Math.min(200, Math.max(1, +$(root, '[data-blank-pages]').value || 1));
    var size = PAGE_SIZES[$(root, '[data-blank-size]').value] || PAGE_SIZES.A4;
    var land = $(root, '[data-blank-orient]').value === 'Landscape';
    return L.PDFDocument.create().then(function (doc) {
      for (var i = 0; i < n; i++) doc.addPage(land ? [size[1], size[0]] : size);
      return doc.save();
    });
  }
  $(root, '[data-blank]').addEventListener('click', busy($(root, '[data-blank]'), function () {
    return blankPdf().then(function (b) { download(b, 'blank.pdf');
      setStatus(root, 'Blank PDF downloaded.'); });
  }));
  $(root, '[data-blank-edit]').addEventListener('click', busy(null, function () {
    return blankPdf().then(function (b) { Studio.setCurrent(b, 'blank.pdf');
      setStatus(root, 'Blank PDF created and shared. Open the Edit section to write on it.'); });
  }));
  function textPdf() {
    var L = requirePdfLib(), v = formValues(root);
    var size = PAGE_SIZES[$(root, '[data-txt-size]').value] || PAGE_SIZES.A4;
    var fontSize = Math.min(28, Math.max(8, +$(root, '[data-txt-font]').value || 12));
    return L.PDFDocument.create().then(function (doc) {
      var w = new Writer(doc, size, false);
      return w.fonts().then(function () {
        if (v.txtTitle) { w.text(v.txtTitle, { size: 20, font: w.f.sansB, color: w.bottle }); w.rule(); }
        w.text(v.txtBody || '', { size: fontSize });
        doc.setTitle(v.txtTitle || 'Text document');
        return doc.save();
      });
    });
  }
  $(root, '[data-text-pdf]').addEventListener('click', busy(null, function () {
    return textPdf().then(function (b) { download(b, 'text-document.pdf');
      setStatus(root, 'Text PDF downloaded.'); });
  }));
  $(root, '[data-text-edit]').addEventListener('click', busy(null, function () {
    return textPdf().then(function (b) { Studio.setCurrent(b, 'text-document.pdf');
      setStatus(root, 'Text PDF created and shared. Open the Edit section to continue.'); });
  }));
  $(root, '[data-images]').addEventListener('change', function (ev) {
    var files = Array.prototype.slice.call(ev.target.files); ev.target.value = '';
    if (!files.length) return;
    var L = requirePdfLib();
    var size = PAGE_SIZES[$(root, '[data-img-size]').value] || PAGE_SIZES.A4;
    L.PDFDocument.create().then(function (doc) {
      var chain = Promise.resolve();
      files.forEach(function (f) {
        chain = chain.then(function () { return readFile(f); }).then(function (bytes) {
          var embed = /png/i.test(f.type) ? doc.embedPng(bytes) : doc.embedJpg(bytes);
          return embed.then(function (img) {
            var page = doc.addPage(size), m = 36;
            var scale = Math.min((size[0] - m * 2) / img.width, (size[1] - m * 2) / img.height);
            page.drawImage(img, { x: (size[0] - img.width * scale) / 2,
              y: (size[1] - img.height * scale) / 2,
              width: img.width * scale, height: img.height * scale });
          });
        });
      });
      return chain.then(function () { return doc.save(); });
    }).then(function (b) {
      download(b, 'images.pdf'); Studio.setCurrent(b, 'images.pdf');
      setStatus(root, files.length + ' image(s) converted to PDF, downloaded and shared with Edit, Sign, Reader and Tools.');
    }).catch(function (e) { setStatus(root, 'Could not convert images: ' + e.message, true); });
  });

  var activeTemplate = null;
  $all(root, '[data-template]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeTemplate = btn.getAttribute('data-template');
      $all(root, '[data-template]').forEach(function (b) {
        b.classList.toggle('active', b === btn); });
      var fields = TEMPLATE_FIELDS[activeTemplate];
      $(root, '[data-template-form]').innerHTML =
        '<h4>' + esc(btn.querySelector('b').textContent) + '</h4><div class="studio-grid2">' +
        fields.map(function (f) {
          var inner;
          if (f[2] === 'area') inner = areaInput(f[0], '', '');
          else if (f[2] === 'items') inner = areaInput(f[0], 'Service / item | 1 | 1000', ITEMS_PH);
          else if (f[2] === 'date') inner = '<input data-f="' + f[0] + '" type="date" value="' + today() + '">';
          else if (f[2] === 'number') inner = '<input data-f="' + f[0] + '" type="number" step="any" value="">';
          else inner = textInput(f[0], '', '');
          return field(f[1], inner);
        }).join('') + '</div>' +
        '<div class="studio-toolbar"><button class="studio-btn studio-btn-primary" data-tpl-download>Download PDF</button>' +
        '<button class="studio-btn" data-tpl-edit>Create and open in editor</button></div>';
      var formRoot = $(root, '[data-template-form]');
      function make() { return buildTemplate(activeTemplate, formValues(formRoot)); }
      $(formRoot, '[data-tpl-download]').addEventListener('click', busy(null, function () {
        return make().then(function (b) {
          download(b, activeTemplate + '.pdf'); Studio.setCurrent(b, activeTemplate + '.pdf');
          setStatus(root, 'Template PDF downloaded and shared with Edit, Sign, Reader and Tools.');
        });
      }));
      $(formRoot, '[data-tpl-edit]').addEventListener('click', busy(null, function () {
        return make().then(function (b) {
          Studio.setCurrent(b, activeTemplate + '.pdf');
          setStatus(root, 'Template created. Open the Edit section to add text, stamps or a signature.');
        });
      }));
    });
  });
}

/* ============================ shared page viewer ============================ */
/* Renders the shared current PDF one page at a time. PDF.js canvas when the
   CDN is reachable; otherwise the browser's own PDF viewer in an iframe
   with our overlay on top (coordinates still map by page fraction). */
function makeViewer(wrap, opts) {
  opts = opts || {};
  var view = { page: 1, zoom: 1, count: 0, sizes: [], displayW: 760, displayH: 1000,
    usingPdfJs: false, blobUrl: null, textItems: [] };
  wrap.innerHTML = '<div class="studio-stage"><div class="studio-note" style="padding:28px;line-height:1.45">' +
    'No document open yet.</div></div>';
  view.stage = wrap.firstChild;
  view.overlay = null;
  function frac(ev) {
    var r = view.overlay.getBoundingClientRect();
    return { fx: Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)),
             fy: Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)) };
  }
  view.render = function () {
    if (!Studio.current) {
      view.stage.innerHTML = '<div class="studio-note" style="padding:28px;line-height:1.45">No document open yet.</div>';
      view.overlay = null; return Promise.resolve(view);
    }
    return pdfInfo(Studio.current.bytes).then(function (info) {
      view.count = info.count; view.sizes = info.sizes;
      if (view.page > view.count) view.page = view.count;
      if (view.page < 1) view.page = 1;
      var size = view.sizes[view.page - 1] || PAGE_SIZES.A4;
      view.displayW = Math.round(760 * view.zoom);
      view.displayH = Math.round(view.displayW * size[1] / size[0]);
      return pdfJsDoc(Studio.current.bytes).then(function (doc) {
        view.stage.innerHTML = '';
        view.textItems = [];
        var finish = function () {
          view.overlay = document.createElement('div');
          view.overlay.className = 'studio-overlay';
          view.overlay.style.width = view.displayW + 'px';
          view.overlay.style.height = view.displayH + 'px';
          view.stage.appendChild(view.overlay);
          if (opts.onPointer) {
            view.overlay.addEventListener('pointerdown', function (ev) {
              if (ev.target !== view.overlay) return;
              view.overlay.setPointerCapture(ev.pointerId);
              opts.onPointer('down', frac(ev), ev);
            });
            view.overlay.addEventListener('pointermove', function (ev) {
              opts.onPointer('move', frac(ev), ev);
            });
            view.overlay.addEventListener('pointerup', function (ev) {
              opts.onPointer('up', frac(ev), ev);
            });
          }
          if (opts.onRendered) opts.onRendered(view);
          return view;
        };
        if (doc) {
          view.usingPdfJs = true;
          var canvas = document.createElement('canvas');
          canvas.style.width = view.displayW + 'px';
          canvas.style.height = view.displayH + 'px';
          view.stage.appendChild(canvas);
          var scale = view.displayW / size[0] * 1.6; /* crisp render, CSS-sized */
          return renderPdfPage(doc, view.page, canvas, scale).then(function (page) {
            return page.getTextContent().then(function (tc) {
              var vp = page.getViewport({ scale: 1 });
              view.textItems = tc.items.map(function (it) {
                return { str: it.str,
                  fx: it.transform[4] / vp.width,
                  fy: 1 - (it.transform[5] + (it.height || 10)) / vp.height,
                  fw: Math.max(0.02, (it.width || 40) / vp.width),
                  fh: Math.max(0.012, (it.height || 10) / vp.height) };
              }).filter(function (t) { return t.str.trim(); });
            }).catch(function () {});
          }).then(finish).catch(function () { view.usingPdfJs = false; return fallback(); });
        }
        return fallback();
        function fallback() {
          view.usingPdfJs = false;
          view.stage.innerHTML = '';
          if (view.blobUrl) URL.revokeObjectURL(view.blobUrl);
          view.blobUrl = URL.createObjectURL(
            new Blob([Studio.current.bytes], { type: 'application/pdf' }));
          var frame = document.createElement('iframe');
          frame.src = view.blobUrl + '#page=' + view.page + '&toolbar=0&navpanes=0';
          frame.style.width = view.displayW + 'px';
          frame.style.height = view.displayH + 'px';
          frame.title = 'PDF page preview';
          view.stage.appendChild(frame);
          return finish();
        }
      });
    });
  };
  return view;
}
function pagerHtml(prefix) {
  return '<div class="studio-toolbar">' +
    '<button class="studio-chip" data-' + prefix + '-prev>Previous page</button>' +
    '<span class="studio-note" data-' + prefix + '-label style="align-self:center">Page - of -</span>' +
    '<button class="studio-chip" data-' + prefix + '-next>Next page</button>' +
    '<button class="studio-chip" data-' + prefix + '-zout>Zoom out</button>' +
    '<button class="studio-chip" data-' + prefix + '-zin>Zoom in</button></div>';
}
function wirePager(root, prefix, view, after) {
  function label() {
    var el = $(root, '[data-' + prefix + '-label]');
    if (el) el.textContent = 'Page ' + view.page + ' of ' + (view.count || '-') +
      '  ·  zoom ' + Math.round(view.zoom * 100) + '%' +
      (Studio.current ? (view.usingPdfJs ? '  ·  PDF.js rendering' : '  ·  built-in viewer (PDF.js offline)') : '');
  }
  view._label = label;
  $(root, '[data-' + prefix + '-prev]').addEventListener('click', function () {
    if (view.page > 1) { view.page--; view.render().then(function () { label(); if (after) after(); }); } });
  $(root, '[data-' + prefix + '-next]').addEventListener('click', function () {
    if (view.page < view.count) { view.page++; view.render().then(function () { label(); if (after) after(); }); } });
  $(root, '[data-' + prefix + '-zin]').addEventListener('click', function () {
    view.zoom = Math.min(3, view.zoom * 1.2); view.render().then(function () { label(); if (after) after(); }); });
  $(root, '[data-' + prefix + '-zout]').addEventListener('click', function () {
    view.zoom = Math.max(0.4, view.zoom / 1.2); view.render().then(function () { label(); if (after) after(); }); });
  return label;
}

/* ============================ EDIT mount ============================ */
var STAMPS = ['APPROVED', 'PAID', 'RECEIVED', 'URGENT', 'COPY', 'DRAFT', 'VERIFIED', 'REJECTED'];
function buildEdit(root) {
  var tool = 'text', selectedId = null, drag = null, pendingImage = null;
  root.innerHTML = '<div class="studio-wrap"><div class="studio-card">' +
    '<h3>Edit PDF</h3><p class="studio-note" data-current></p><div class="studio-status"></div>' +
    '<div class="studio-toolbar">' + openPdfButton('Open PDF') +
    '<button class="studio-btn" data-undo>Undo last</button>' +
    '<button class="studio-btn" data-clear-page>Clear this page</button>' +
    '<button class="studio-btn studio-btn-primary" data-apply>Apply edits and download</button></div>' +
    '<p class="studio-note">Pick a tool, then click or drag on the page. Placed items can be dragged to move; ' +
    'select one and pull its orange corner to resize. "Edit text" covers the old words with white and types your ' +
    'new words over them — a PDF has no flowing text to retype in place, so this cover-and-retype is the honest method. ' +
    'Turn on "Show text on page" to click existing words and fill the box automatically.</p>' +
    '<div class="studio-toolbar" data-tools>' +
      [['text','Add text'],['cover','Edit text (cover + retype)'],['image','Add image'],
       ['draw','Draw'],['highlight','Highlight'],['rect','Rectangle'],['line','Line'],
       ['stamp','Stamp'],['comment','Comment note']]
      .map(function (t) { return '<button class="studio-chip' + (t[0] === 'text' ? ' active' : '') +
        '" data-tool="' + t[0] + '">' + t[1] + '</button>'; }).join('') +
    '</div><div class="studio-row">' +
      field('Text / comment words', textInput('opText', '', 'Type words, then click the page')) +
      field('Text size', '<input data-op-size type="number" min="8" max="72" value="16">') +
      field('Colour', '<input data-op-color type="color" value="#0b3d2e">') +
      field('Stamp', '<select data-op-stamp>' + STAMPS.map(function (s) {
        return '<option>' + s + '</option>'; }).join('') + '</select>') +
      field('Image file', '<input data-op-image type="file" accept="image/png,image/jpeg">') +
    '</div>' +
    '<label class="studio-check"><input type="checkbox" data-show-text> Show text on page (click words to edit them)</label>' +
    pagerHtml('edit') +
    '<div class="studio-stage-wrap" data-stage></div>' +
    '<h4>Edits on this document</h4><div class="studio-list" data-ops></div>' +
    '</div></div>';
  wireOpenPdf(root, function () { view.page = 1; refresh(); });

  var view = makeViewer($(root, '[data-stage]'), {
    onPointer: onPointer,
    onRendered: function () { drawOps(); if (view._label) view._label(); }
  });
  var label = wirePager(root, 'edit', view, drawOps);
  function refresh() {
    $(root, '[data-current]').textContent = currentLabel();
    view.render().then(label);
  }
  Studio.onCurrent(function () { refresh(); });
  $all(root, '[data-tool]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      tool = btn.getAttribute('data-tool');
      $all(root, '[data-tool]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      if (tool === 'image') setStatus(root, 'Choose an image file above, then click the page to place it.');
    });
  });
  $(root, '[data-op-image]').addEventListener('change', function (ev) {
    var f = ev.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () { pendingImage = r.result; tool = 'image';
      $all(root, '[data-tool]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-tool') === 'image'); });
      setStatus(root, 'Image ready. Click the page to place it, then drag or resize it.'); };
    r.readAsDataURL(f);
  });
  $(root, '[data-show-text]').addEventListener('change', drawOps);
  /* Retyping: editing the words box updates the selected text/cover/comment
     edit live, so cover-and-retype is one smooth action. */
  $(root, '[data-f="opText"]').addEventListener('input', function (ev) {
    var op = Studio.ops.filter(function (o) { return o.id === selectedId; })[0];
    if (op && (op.type === 'cover' || op.type === 'text' || op.type === 'comment')) {
      op.text = ev.target.value; drawOps();
    }
  });

  function opDefaults() {
    return { size: Math.min(72, Math.max(8, +$(root, '[data-op-size]').value || 16)),
      color: $(root, '[data-op-color]').value,
      text: $(root, '[data-op-text]') ? $(root, '[data-f="opText"]').value : '' };
  }
  function onPointer(kind, p) {
    if (!Studio.current) return;
    if (kind === 'down') {
      var d = opDefaults(), op = null;
      if (tool === 'text' || tool === 'cover' || tool === 'comment') {
        if (!d.text.trim()) { setStatus(root, 'Type the words in the box above first, then click the page.', true); return; }
        op = { id: uid(), type: tool, page: view.page, fx: p.fx, fy: p.fy,
          fw: Math.min(0.9, Math.max(0.18, d.text.length * d.size * 0.55 / (view.sizes[view.page - 1] || PAGE_SIZES.A4)[0])),
          fh: tool === 'comment' ? 0.09 : (d.size * 1.6) / (view.sizes[view.page - 1] || PAGE_SIZES.A4)[1],
          text: d.text, size: d.size, color: d.color };
      } else if (tool === 'stamp') {
        op = { id: uid(), type: 'stamp', page: view.page, fx: p.fx - 0.11, fy: p.fy - 0.03,
          fw: 0.22, fh: 0.06, text: $(root, '[data-op-stamp]').value,
          size: 20, color: d.color === '#0b3d2e' ? '#b3261e' : d.color };
      } else if (tool === 'image') {
        if (!pendingImage) { setStatus(root, 'Choose an image file above first.', true); return; }
        op = { id: uid(), type: 'image', page: view.page, fx: p.fx - 0.15, fy: p.fy - 0.1,
          fw: 0.3, fh: 0.2, dataUrl: pendingImage, text: 'image', size: d.size, color: d.color };
      } else { /* drag tools */
        drag = { type: tool, page: view.page, start: p, points: [p],
          size: d.size, color: d.color };
        return;
      }
      Studio.ops.push(op); selectedId = op.id; drawOps();
      setStatus(root, 'Placed. Drag it to move, pull the orange corner to resize, or Undo to remove.');
    } else if (kind === 'move' && drag) {
      drag.points.push(p); drag.end = p; drawOps(drag);
    } else if (kind === 'up' && drag) {
      var a = drag.start, b = drag.end || p;
      var op2 = { id: uid(), type: drag.type, page: drag.page,
        fx: Math.min(a.fx, b.fx), fy: Math.min(a.fy, b.fy),
        fw: Math.max(0.004, Math.abs(b.fx - a.fx)), fh: Math.max(0.004, Math.abs(b.fy - a.fy)),
        x2: b.fx, y2: b.fy, points: drag.points, text: drag.type,
        size: drag.size, color: drag.color };
      if (drag.type === 'draw' || op2.fw > 0.008 || op2.fh > 0.008) {
        Studio.ops.push(op2); selectedId = op2.id;
      }
      drag = null; drawOps();
    }
  }
  function drawOps(preview) {
    if (!view.overlay) return;
    view.overlay.innerHTML = '';
    var W = view.displayW, H = view.displayH;
    if ($(root, '[data-show-text]').checked) {
      if (!view.textItems.length)
        setStatus(root, view.usingPdfJs ? 'No selectable text found on this page (it may be a scanned image).'
          : 'Text detection needs PDF.js, which could not load (offline?). Cover-and-retype still works by clicking the page.');
      view.textItems.forEach(function (t) {
        var el = document.createElement('div');
        el.className = 'studio-textitem'; el.textContent = t.str; el.title = 'Click to edit: ' + t.str;
        el.style.left = t.fx * W + 'px'; el.style.top = t.fy * H + 'px';
        el.style.width = t.fw * W + 'px'; el.style.height = Math.max(14, t.fh * H) + 'px';
        el.addEventListener('pointerdown', function (ev) {
          ev.stopPropagation();
          $(root, '[data-f="opText"]').value = t.str;
          tool = 'cover';
          $all(root, '[data-tool]').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-tool') === 'cover'); });
          var d = opDefaults();
          var op = { id: uid(), type: 'cover', page: view.page, fx: t.fx, fy: t.fy,
            fw: Math.max(t.fw, 0.1), fh: Math.max(t.fh * 1.25, 0.02),
            text: t.str, size: d.size, color: d.color };
          Studio.ops.push(op); selectedId = op.id; drawOps();
          setStatus(root, 'Old words covered. Now edit the words in the box above and the cover updates live. ' +
            'Drag it to position it; the new words are drawn into the PDF when you Apply.');
        });
        view.overlay.appendChild(el);
      });
    }
    var all = Studio.ops.filter(function (o) { return o.page === view.page; });
    if (preview && preview.page === view.page) {
      var a = preview.start, b = preview.end || a;
      all = all.concat([{ id: 'preview', type: preview.type, page: view.page,
        fx: Math.min(a.fx, b.fx), fy: Math.min(a.fy, b.fy),
        fw: Math.abs(b.fx - a.fx), fh: Math.abs(b.fy - a.fy),
        points: preview.points, color: preview.color, text: '' }]);
    }
    all.forEach(function (op) {
      var el = document.createElement('div');
      el.className = 'studio-op' + (op.id === selectedId ? ' selected' : '');
      el.style.left = op.fx * W + 'px'; el.style.top = op.fy * H + 'px';
      el.style.width = Math.max(8, op.fw * W) + 'px';
      el.style.height = Math.max(8, op.fh * H) + 'px';
      el.style.color = op.color || '#123528';
      if (op.type === 'text' || op.type === 'cover') {
        el.classList.add('studio-op-text');
        if (op.type === 'cover') el.classList.add('studio-op-cover');
        el.style.fontSize = Math.max(9, op.size * W / (view.sizes[view.page - 1] || PAGE_SIZES.A4)[0]) + 'px';
        el.textContent = op.text;
      } else if (op.type === 'stamp') {
        el.classList.add('studio-op-stamp'); el.textContent = op.text;
        el.style.fontSize = Math.max(11, op.fh * H * 0.55) + 'px';
      } else if (op.type === 'comment') {
        el.classList.add('studio-op-comment'); el.textContent = op.text;
      } else if (op.type === 'image') {
        var img = document.createElement('img'); img.src = op.dataUrl; el.appendChild(img);
      } else if (op.type === 'highlight') {
        el.style.background = 'rgba(255,235,120,.55)';
      } else if (op.type === 'rect') {
        el.style.border = '2.5px solid ' + (op.color || '#b3261e');
      } else if (op.type === 'line' || op.type === 'draw') {
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', W); svg.setAttribute('height', H);
        svg.style.cssText = 'position:absolute;left:' + (-op.fx * W) + 'px;top:' + (-op.fy * H) + 'px;pointer-events:none';
        var pts = op.type === 'line'
          ? [[op.fx, op.fy], [op.x2 != null ? op.x2 : op.fx + op.fw, op.y2 != null ? op.y2 : op.fy + op.fh]]
          : (op.points || []).map(function (q) { return [q.fx, q.fy]; });
        var pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        pl.setAttribute('points', pts.map(function (q) { return q[0] * W + ',' + q[1] * H; }).join(' '));
        pl.setAttribute('fill', 'none');
        pl.setAttribute('stroke', op.color || '#b3261e'); pl.setAttribute('stroke-width', '2.5');
        svg.appendChild(pl); el.appendChild(svg);
      }
      if (op.id !== 'preview') {
        var handle = document.createElement('div');
        handle.className = 'studio-handle'; el.appendChild(handle);
        el.addEventListener('pointerdown', function (ev) {
          ev.stopPropagation(); selectedId = op.id;
          var resizing = ev.target === handle;
          var startX = ev.clientX, startY = ev.clientY;
          var orig = { fx: op.fx, fy: op.fy, fw: op.fw, fh: op.fh };
          function move(e2) {
            var dx = (e2.clientX - startX) / W, dy = (e2.clientY - startY) / H;
            if (resizing) { op.fw = Math.max(0.02, orig.fw + dx); op.fh = Math.max(0.012, orig.fh + dy); }
            else { op.fx = Math.min(0.98, Math.max(0, orig.fx + dx));
                   op.fy = Math.min(0.98, Math.max(0, orig.fy + dy)); }
            drawOps();
          }
          function up() { document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up); }
          document.addEventListener('pointermove', move);
          document.addEventListener('pointerup', up);
          drawOps();
        });
      }
      view.overlay.appendChild(el);
    });
    renderOpsList();
  }
  function renderOpsList() {
    var box = $(root, '[data-ops]');
    if (!Studio.ops.length) {
      box.innerHTML = '<p class="studio-note">No edits yet. Edits stay here until you Apply, so you can undo freely.</p>';
      return;
    }
    box.innerHTML = Studio.ops.map(function (op, i) {
      return '<div class="studio-list-item"><span class="studio-grow"><b>' + esc(op.type) +
        '</b> on page ' + op.page + (op.text && op.type !== 'image' ? ': ' + esc(String(op.text).slice(0, 60)) : '') +
        '</span><button class="studio-chip" data-op-goto="' + i + '">Show</button>' +
        '<button class="studio-chip" data-op-del="' + i + '">Delete</button></div>';
    }).join('');
    $all(box, '[data-op-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        Studio.ops.splice(+b.getAttribute('data-op-del'), 1); drawOps(); });
    });
    $all(box, '[data-op-goto]').forEach(function (b) {
      b.addEventListener('click', function () {
        var op = Studio.ops[+b.getAttribute('data-op-goto')];
        view.page = op.page; selectedId = op.id; view.render().then(label);
      });
    });
  }
  $(root, '[data-undo]').addEventListener('click', function () {
    var gone = Studio.ops.pop();
    setStatus(root, gone ? 'Removed the last edit (' + gone.type + ', page ' + gone.page + ').' : 'Nothing to undo.');
    drawOps();
  });
  $(root, '[data-clear-page]').addEventListener('click', function () {
    Studio.ops = Studio.ops.filter(function (o) { return o.page !== view.page; });
    setStatus(root, 'Edits on page ' + view.page + ' cleared.'); drawOps();
  });
  $(root, '[data-apply]').addEventListener('click', busy(null, function () {
    if (!Studio.current) throw new Error('open a PDF first');
    if (!Studio.ops.length) throw new Error('place at least one edit on a page first');
    return applyOps(Studio.current.bytes, Studio.ops).then(function (bytes) {
      var name = Studio.current.name.replace(/\.pdf$/i, '') + '-edited.pdf';
      download(bytes, name); Studio.setCurrent(bytes, name); Studio.ops = [];
      setStatus(root, 'Edits applied and downloaded as ' + name + '. The edited file is now the shared document.');
      refresh();
    });
  }));
  refresh();
}
/* Draw annotation ops into a copy of the PDF with pdf-lib. */
function applyOps(bytes, ops) {
  var L = requirePdfLib();
  return L.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (doc) {
    return doc.embedFont(L.StandardFonts.Helvetica).then(function (font) {
      return doc.embedFont(L.StandardFonts.HelveticaBold).then(function (bold) {
        var chain = Promise.resolve();
        ops.forEach(function (op) {
          chain = chain.then(function () { return drawOp(doc, op, font, bold); });
        });
        return chain.then(function () { return doc.save(); });
      });
    });
  });
}
function drawOp(doc, op, font, bold) {
  var L = global.PDFLib, page = doc.getPage(op.page - 1);
  if (!page) return Promise.resolve();
  var s = page.getSize(), W = s.width, H = s.height;
  var x = op.fx * W, w = op.fw * W, h = op.fh * H, yTop = H - op.fy * H, y = yTop - h;
  var color = hexColor(op.color);
  if (op.type === 'text' || op.type === 'cover') {
    if (op.type === 'cover')
      page.drawRectangle({ x: x - 2, y: y - 2, width: w + 4, height: h + 4, color: L.rgb(1, 1, 1) });
    wrapText(op.text, Math.max(6, Math.floor(w / (op.size * 0.52)))).forEach(function (line, i) {
      page.drawText(line, { x: x, y: yTop - op.size * (i + 1) * 1.25,
        size: op.size, font: font, color: color });
    });
  } else if (op.type === 'highlight') {
    page.drawRectangle({ x: x, y: y, width: w, height: h,
      color: L.rgb(1, 0.92, 0.4), opacity: 0.45 });
  } else if (op.type === 'rect') {
    page.drawRectangle({ x: x, y: y, width: w, height: h,
      borderColor: color, borderWidth: 2.5 });
  } else if (op.type === 'line') {
    page.drawLine({ start: { x: x, y: yTop },
      end: { x: (op.x2 != null ? op.x2 : op.fx + op.fw) * W,
             y: H - (op.y2 != null ? op.y2 : op.fy + op.fh) * H },
      thickness: 2.5, color: color });
  } else if (op.type === 'draw') {
    var pts = op.points || [];
    for (var i = 1; i < pts.length; i++)
      page.drawLine({ start: { x: pts[i - 1].fx * W, y: H - pts[i - 1].fy * H },
        end: { x: pts[i].fx * W, y: H - pts[i].fy * H }, thickness: 2.2, color: color });
  } else if (op.type === 'stamp') {
    page.drawRectangle({ x: x, y: y, width: w, height: h, borderColor: color,
      borderWidth: 3, color: L.rgb(1, 1, 1), opacity: 0.35, rotate: L.degrees(-8) });
    var size = Math.min(28, h * 0.55);
    page.drawText(op.text, { x: x + (w - bold.widthOfTextAtSize(op.text, size)) / 2,
      y: y + h / 2 - size * 0.36, size: size, font: bold, color: color, rotate: L.degrees(-8) });
  } else if (op.type === 'comment') {
    page.drawRectangle({ x: x, y: y, width: w, height: h,
      color: L.rgb(1, 0.95, 0.65), borderColor: L.rgb(0.85, 0.73, 0.23), borderWidth: 1 });
    wrapText(op.text, Math.max(8, Math.floor(w / 6))).slice(0, Math.floor(h / 13))
      .forEach(function (line, i) {
        page.drawText(line, { x: x + 6, y: yTop - 14 - i * 13, size: 10, font: font,
          color: L.rgb(0.29, 0.24, 0) });
      });
  } else if (op.type === 'image' && op.dataUrl) {
    var bytes = dataUrlBytes(op.dataUrl);
    var embed = /^data:image\/png/i.test(op.dataUrl) ? doc.embedPng(bytes) : doc.embedJpg(bytes);
    return embed.then(function (img) {
      page.drawImage(img, { x: x, y: y, width: w, height: h });
    });
  }
  return Promise.resolve();
}

/* ============================ TOOLS mount ============================ */
function rebuildPages(bytes, order, rotations) {
  var L = requirePdfLib();
  return L.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (src) {
    return L.PDFDocument.create().then(function (doc) {
      return doc.copyPages(src, order).then(function (pages) {
        pages.forEach(function (p, i) {
          var rot = (rotations && rotations[i]) || 0;
          if (rot) p.setRotation(L.degrees(((p.getRotation().angle + rot) % 360 + 360) % 360));
          doc.addPage(p);
        });
        return doc.save();
      });
    });
  });
}
function addWatermark(bytes, text, opacity, size) {
  var L = requirePdfLib();
  return L.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (doc) {
    return doc.embedFont(L.StandardFonts.HelveticaBold).then(function (font) {
      doc.getPages().forEach(function (page) {
        var s = page.getSize(), fs = size || 54;
        page.drawText(text || 'DRAFT', {
          x: s.width / 2 - font.widthOfTextAtSize(text || 'DRAFT', fs) / 2,
          y: s.height / 2, size: fs, font: font,
          color: L.rgb(0.55, 0.6, 0.57), opacity: opacity == null ? 0.28 : opacity,
          rotate: L.degrees(35) });
      });
      return doc.save();
    });
  });
}
function addPageNumbers(bytes, format, position) {
  var L = requirePdfLib();
  return L.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (doc) {
    return doc.embedFont(L.StandardFonts.Helvetica).then(function (font) {
      var total = doc.getPageCount();
      doc.getPages().forEach(function (page, i) {
        var s = page.getSize();
        var label = (format || 'Page {n} of {total}')
          .replace('{n}', i + 1).replace('{total}', total);
        var w = font.widthOfTextAtSize(label, 10);
        var x = position === 'left' ? 36 : position === 'right' ? s.width - 36 - w
          : (s.width - w) / 2;
        page.drawText(label, { x: x, y: 26, size: 10, font: font,
          color: L.rgb(0.3, 0.38, 0.34) });
      });
      return doc.save();
    });
  });
}
function compressPdf(bytes) {
  var L = requirePdfLib();
  return L.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (doc) {
    return doc.save({ useObjectStreams: true });
  });
}
function mergePdfs(list) { /* [{bytes,name}] */
  var L = requirePdfLib();
  return L.PDFDocument.create().then(function (doc) {
    var chain = Promise.resolve();
    list.forEach(function (item) {
      chain = chain.then(function () {
        return L.PDFDocument.load(item.bytes, { ignoreEncryption: true })
          .then(function (src) { return doc.copyPages(src, src.getPageIndices()); })
          .then(function (pages) { pages.forEach(function (p) { doc.addPage(p); }); });
      });
    });
    return chain.then(function () { return doc.save({ useObjectStreams: true }); });
  });
}

function buildTools(root) {
  var order = [], rotations = [], selected = {};
  root.innerHTML = '<div class="studio-wrap">' +
  '<div class="studio-card"><h3>PDF tools</h3><p class="studio-note" data-current></p>' +
  '<div class="studio-status"></div><div class="studio-toolbar">' + openPdfButton('Open PDF') + '</div>' +
  '<h4>Pages</h4><p class="studio-note">Rotate, delete, duplicate or reorder pages, tick pages to extract them. ' +
  'Changes apply to the shared document straight away; download when you are happy.</p>' +
  '<div class="studio-thumb-grid" data-pages></div>' +
  '<div class="studio-toolbar"><button class="studio-btn" data-extract>Extract ticked pages</button>' +
  '<button class="studio-btn studio-btn-primary" data-download-current>Download current document</button></div>' +
  '<div class="studio-grid">' +
    '<div><h4>Merge PDFs</h4><p class="studio-note">The current document first, then the files you choose, in order.</p>' +
    '<label class="studio-btn studio-file-label">Choose PDFs to merge' +
    '<input type="file" accept="application/pdf,.pdf" multiple class="studio-hidden" data-merge></label></div>' +
    '<div><h4>Split PDF</h4><div class="studio-row">' +
    field('Pages, for example 1-3, 5', textInput('splitRange', '', '1-3, 5')) + '</div>' +
    '<div class="studio-toolbar"><button class="studio-btn" data-split>Download those pages</button></div></div>' +
    '<div><h4>Compress</h4><p class="studio-note">Re-saves with object streams. Best for text PDFs; scanned images shrink only a little.</p>' +
    '<div class="studio-toolbar"><button class="studio-btn" data-compress>Compress and download</button></div></div>' +
  '</div>' +
  '<div class="studio-grid">' +
    '<div><h4>Watermark</h4><div class="studio-row">' +
    field('Watermark words', textInput('wmText', 'DRAFT', '')) +
    field('Strength (0.05 to 0.8)', '<input data-wm-opacity type="number" step="0.05" min="0.05" max="0.8" value="0.28">') +
    '</div><div class="studio-toolbar"><button class="studio-btn" data-watermark>Add watermark and download</button></div></div>' +
    '<div><h4>Page numbers</h4><div class="studio-row">' +
    field('Format, {n} and {total}', textInput('pnFormat', 'Page {n} of {total}', '')) +
    field('Position', '<select data-pn-pos><option value="center">Centre</option><option value="left">Left</option><option value="right">Right</option></select>') +
    '</div><div class="studio-toolbar"><button class="studio-btn" data-pagenums>Add page numbers and download</button></div></div>' +
  '</div></div>' +

  '<div class="studio-card"><h3>Fill a form</h3>' +
  '<p class="studio-note">Fields inside the current PDF are listed here. Fill them, then download. ' +
  'Tick flatten to lock the answers into the page so they cannot be changed later.</p>' +
  '<div class="studio-toolbar"><button class="studio-btn" data-list-fields>List form fields</button></div>' +
  '<div data-fields></div>' +
  '<label class="studio-check"><input type="checkbox" data-flatten> Flatten after filling (lock answers)</label>' +
  '<div class="studio-toolbar"><button class="studio-btn studio-btn-primary" data-fill>Fill form and download</button></div></div>' +

  '<div class="studio-card"><h3>Redact (black out) safely</h3>' +
  '<p class="studio-note">Drag boxes over private words on the page below, then apply. The page is rebuilt as a ' +
  'picture with black boxes painted in, so the hidden words are truly gone, not just covered. This needs PDF.js ' +
  'rendering; if it cannot load, you will be told plainly and nothing is changed.</p>' +
  pagerHtml('redact') +
  '<div class="studio-stage-wrap" data-redact-stage></div>' +
  '<div class="studio-toolbar"><button class="studio-btn" data-redact-undo>Undo last box</button>' +
  '<button class="studio-btn" data-redact-clear>Clear boxes</button>' +
  '<button class="studio-btn studio-btn-primary" data-redact-apply>Apply redaction and download</button></div>' +
  '<p class="studio-note" data-redact-count>No redaction boxes yet.</p></div>' +

  '<div class="studio-card"><h3>Compare two PDFs</h3>' +
  '<p class="studio-note">Compares page counts and the words on each page (needs PDF.js for words; ' +
  'without it, only page count and size are compared).</p>' +
  '<div class="studio-row">' +
  field('First PDF', '<input type="file" accept="application/pdf,.pdf" data-cmp-a>') +
  field('Second PDF', '<input type="file" accept="application/pdf,.pdf" data-cmp-b>') + '</div>' +
  '<div class="studio-toolbar"><button class="studio-btn studio-btn-primary" data-compare>Compare</button></div>' +
  '<div class="studio-result" data-compare-out>Choose two PDFs and press Compare.</div></div>' +

  '<div class="studio-card"><h3>Batch: many PDFs at once</h3>' +
  '<div class="studio-row">' +
  field('PDF files', '<input type="file" accept="application/pdf,.pdf" multiple data-batch-files>') +
  field('Job', '<select data-batch-job><option value="compress">Compress each</option>' +
    '<option value="watermark">Watermark each</option><option value="pagenums">Page numbers on each</option>' +
    '<option value="merge">Merge all into one</option></select>') +
  field('Watermark words (if chosen)', textInput('batchWm', 'DRAFT', '')) + '</div>' +
  '<div class="studio-toolbar"><button class="studio-btn studio-btn-primary" data-batch>Run batch and download ZIP</button></div>' +
  '<p class="studio-note">Merge gives one PDF; the other jobs give a ZIP with one finished PDF per file.</p></div>' +
  '</div>';

  wireOpenPdf(root, function () { refreshPages(); redactView.page = 1; redactView.render().then(redactLabel); });
  function needCurrent() {
    if (!Studio.current) throw new Error('open a PDF first (or create one in the Create section)');
    return Studio.current;
  }
  function refreshPages() {
    $(root, '[data-current]').textContent = currentLabel();
    var box = $(root, '[data-pages]');
    if (!Studio.current) { box.innerHTML = '<p class="studio-note">Open a PDF to see its pages.</p>'; return; }
    pdfInfo(Studio.current.bytes).then(function (info) {
      order = info.sizes.map(function (_, i) { return i; });
      rotations = info.sizes.map(function () { return 0; });
      selected = {};
      box.innerHTML = order.map(function (pageIdx, i) {
        return '<div class="studio-thumb"><canvas data-thumb="' + i + '" width="130" height="170"></canvas>' +
          '<div><b>Page ' + (i + 1) + '</b></div>' +
          '<label class="studio-check" style="justify-content:center"><input type="checkbox" data-sel="' + i + '"> Extract</label>' +
          '<div class="studio-row">' +
          '<button class="studio-btn" data-pg="rotate" data-i="' + i + '">Rotate</button>' +
          '<button class="studio-btn" data-pg="duplicate" data-i="' + i + '">Duplicate</button>' +
          '<button class="studio-btn" data-pg="up" data-i="' + i + '">Move up</button>' +
          '<button class="studio-btn" data-pg="down" data-i="' + i + '">Move down</button>' +
          '<button class="studio-btn studio-btn-danger" data-pg="delete" data-i="' + i + '">Delete</button>' +
          '</div></div>';
      }).join('');
      $all(box, '[data-sel]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          selected[cb.getAttribute('data-sel')] = cb.checked; });
      });
      $all(box, '[data-pg]').forEach(function (btn) {
        btn.addEventListener('click', busy(btn, function () {
          var i = +btn.getAttribute('data-i'), type = btn.getAttribute('data-pg');
          var next = pageOpsPlan(order, { type: type, index: i });
          if (!next) { setStatus(root, type === 'delete'
            ? 'A PDF must keep at least one page.' : 'That page cannot move further.', true); return; }
          var nextRot = rotations.slice();
          if (type === 'rotate') nextRot[i] = (nextRot[i] + 90) % 360;
          if (type === 'delete') nextRot.splice(i, 1);
          if (type === 'duplicate') nextRot.splice(i + 1, 0, nextRot[i]);
          if (type === 'up' || type === 'down') {
            var j = type === 'up' ? i - 1 : i + 1, t = nextRot[i];
            nextRot[i] = nextRot[j]; nextRot[j] = t;
          }
          return rebuildPages(Studio.current.bytes, next, nextRot).then(function (bytes) {
            Studio.setCurrent(bytes, Studio.current.name);
            setStatus(root, 'Page ' + (i + 1) + ': ' + type + ' done. ' +
              'The document now has ' + next.length + ' page(s). Download it when ready.');
          });
        }));
      });
      /* thumbnails when PDF.js is available */
      pdfJsDoc(Studio.current.bytes).then(function (doc) {
        if (!doc) return;
        $all(box, '[data-thumb]').forEach(function (canvas) {
          var n = +canvas.getAttribute('data-thumb') + 1;
          doc.getPage(n).then(function (page) {
            var vp = page.getViewport({ scale: 130 / page.getViewport({ scale: 1 }).width });
            canvas.width = vp.width; canvas.height = vp.height;
            return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
          }).catch(function () {});
        });
      });
    }).catch(function (e) { setStatus(root, 'Could not read pages: ' + e.message, true); });
  }
  Studio.onCurrent(function () { refreshPages(); redactView.render().then(redactLabel); });

  $(root, '[data-extract]').addEventListener('click', busy(null, function () {
    needCurrent();
    var picked = Object.keys(selected).filter(function (k) { return selected[k]; })
      .map(Number).sort(function (a, b) { return a - b; });
    if (!picked.length) throw new Error('tick at least one page to extract');
    return rebuildPages(Studio.current.bytes,
      picked.map(function (i) { return order[i]; }),
      picked.map(function (i) { return rotations[i]; })).then(function (bytes) {
      download(bytes, 'extracted-pages.pdf');
      setStatus(root, picked.length + ' page(s) extracted and downloaded. Your document is unchanged.');
    });
  }));
  $(root, '[data-download-current]').addEventListener('click', function () {
    try { var c = needCurrent(); download(c.bytes, c.name);
      setStatus(root, 'Downloaded ' + c.name + '.'); }
    catch (e) { setStatus(root, e.message, true); }
  });
  $(root, '[data-merge]').addEventListener('change', function (ev) {
    var files = Array.prototype.slice.call(ev.target.files); ev.target.value = '';
    if (!files.length) return;
    var list = Studio.current ? [{ bytes: Studio.current.bytes, name: Studio.current.name }] : [];
    Promise.all(files.map(function (f) {
      return readFile(f).then(function (b) { return { bytes: b, name: f.name }; });
    })).then(function (extra) { return mergePdfs(list.concat(extra)); })
    .then(function (bytes) {
      download(bytes, 'merged.pdf'); Studio.setCurrent(bytes, 'merged.pdf');
      setStatus(root, (list.length + files.length) + ' PDFs merged, downloaded and shared.');
    }).catch(function (e) { setStatus(root, 'Merge failed: ' + e.message, true); });
  });
  $(root, '[data-split]').addEventListener('click', busy(null, function () {
    var c = needCurrent();
    return pdfInfo(c.bytes).then(function (info) {
      var pages = parseSplitRange(formValues(root).splitRange, info.count);
      if (!pages.length) throw new Error('type pages like 1-3, 5 (this PDF has ' + info.count + ' pages)');
      return rebuildPages(c.bytes, pages.map(function (p) { return p - 1; }), null)
        .then(function (bytes) {
          download(bytes, 'split-pages.pdf');
          setStatus(root, 'Pages ' + pages.join(', ') + ' downloaded as split-pages.pdf.');
        });
    });
  }));
  $(root, '[data-compress]').addEventListener('click', busy(null, function () {
    var c = needCurrent();
    return compressPdf(c.bytes).then(function (bytes) {
      download(bytes, c.name.replace(/\.pdf$/i, '') + '-compressed.pdf');
      setStatus(root, 'Compressed: ' + Math.round(c.size / 1024) + ' KB to ' +
        Math.round(bytes.length / 1024) + ' KB.');
    });
  }));
  $(root, '[data-watermark]').addEventListener('click', busy(null, function () {
    var c = needCurrent(), v = formValues(root);
    return addWatermark(c.bytes, v.wmText || 'DRAFT',
      Math.min(0.8, Math.max(0.05, +$(root, '[data-wm-opacity]').value || 0.28)))
      .then(function (bytes) {
        download(bytes, c.name.replace(/\.pdf$/i, '') + '-watermarked.pdf');
        setStatus(root, 'Watermark added to every page and downloaded.');
      });
  }));
  $(root, '[data-pagenums]').addEventListener('click', busy(null, function () {
    var c = needCurrent(), v = formValues(root);
    return addPageNumbers(c.bytes, v.pnFormat, $(root, '[data-pn-pos]').value)
      .then(function (bytes) {
        download(bytes, c.name.replace(/\.pdf$/i, '') + '-numbered.pdf');
        setStatus(root, 'Page numbers added and downloaded.');
      });
  }));

  /* ---- forms ---- */
  var formFields = [];
  $(root, '[data-list-fields]').addEventListener('click', busy(null, function () {
    var c = needCurrent(), L = requirePdfLib();
    return L.PDFDocument.load(c.bytes, { ignoreEncryption: true }).then(function (doc) {
      formFields = doc.getForm().getFields();
      var box = $(root, '[data-fields]');
      if (!formFields.length) {
        box.innerHTML = '<p class="studio-note">This PDF has no fillable form fields. ' +
          'Use Edit, Add text, to write on it instead.</p>'; return;
      }
      box.innerHTML = '<div class="studio-grid2">' + formFields.map(function (f, i) {
        var type = f.constructor.name.replace(/^PDF/, '').replace(/Field$/, '');
        var val = '';
        try { val = f.getText ? (f.getText() || '') : (f.isChecked && f.isChecked() ? 'yes' : ''); } catch (e) {}
        var inner = /CheckBox/i.test(type)
          ? '<select data-field="' + i + '"><option value="">No</option><option value="yes"' +
            (val === 'yes' ? ' selected' : '') + '>Yes</option></select>'
          : textInput('field' + i, val, type);
        if (!/CheckBox/i.test(type)) inner = inner.replace('data-f=', 'data-field="' + i + '" data-f=');
        return field(f.getName() + ' (' + type + ')', inner);
      }).join('') + '</div>';
      setStatus(root, formFields.length + ' form field(s) found. Fill them and press Fill form.');
    });
  }));
  $(root, '[data-fill]').addEventListener('click', busy(null, function () {
    var c = needCurrent(), L = requirePdfLib();
    return L.PDFDocument.load(c.bytes, { ignoreEncryption: true }).then(function (doc) {
      var form = doc.getForm(), fields = form.getFields(), filled = 0;
      fields.forEach(function (f, i) {
        var input = $(root, '[data-field="' + i + '"]');
        if (!input) return;
        try {
          if (f.setText) { f.setText(input.value); filled++; }
          else if (f.check) { if (input.value === 'yes') f.check(); else f.uncheck(); filled++; }
          else if (f.select) { f.select(input.value); filled++; }
        } catch (e) {}
      });
      if (!fields.length) throw new Error('this PDF has no form fields; press List form fields to check');
      if ($(root, '[data-flatten]').checked) form.flatten();
      return doc.save().then(function (bytes) {
        download(bytes, c.name.replace(/\.pdf$/i, '') + '-filled.pdf');
        setStatus(root, filled + ' field(s) filled' +
          ($(root, '[data-flatten]').checked ? ' and flattened (locked)' : '') + ' and downloaded.');
      });
    });
  }));

  /* ---- redaction ---- */
  var redactBoxes = [], redactDrag = null;
  var redactView = makeViewer($(root, '[data-redact-stage]'), {
    onPointer: function (kind, p) {
      if (kind === 'down') redactDrag = { page: redactView.page, start: p, end: p };
      else if (kind === 'move' && redactDrag) { redactDrag.end = p; drawRedact(); }
      else if (kind === 'up' && redactDrag) {
        var a = redactDrag.start, b = redactDrag.end;
        var box = { page: redactDrag.page, fx: Math.min(a.fx, b.fx), fy: Math.min(a.fy, b.fy),
          fw: Math.abs(b.fx - a.fx), fh: Math.abs(b.fy - a.fy) };
        if (box.fw > 0.01 && box.fh > 0.008) redactBoxes.push(box);
        redactDrag = null; drawRedact();
      }
    },
    onRendered: function () { drawRedact(); if (redactView._label) redactView._label(); }
  });
  var redactLabel = wirePager(root, 'redact', redactView, drawRedact);
  function drawRedact() {
    $(root, '[data-redact-count]').textContent = redactBoxes.length
      ? redactBoxes.length + ' redaction box(es) ready across ' +
        Object.keys(redactBoxes.reduce(function (m, b) { m[b.page] = 1; return m; }, {})).length + ' page(s).'
      : 'No redaction boxes yet. Drag on the page to draw one.';
    if (!redactView.overlay) return;
    redactView.overlay.innerHTML = '';
    var W = redactView.displayW, H = redactView.displayH;
    var show = redactBoxes.filter(function (b) { return b.page === redactView.page; }).slice();
    if (redactDrag) show.push({ fx: Math.min(redactDrag.start.fx, redactDrag.end.fx),
      fy: Math.min(redactDrag.start.fy, redactDrag.end.fy),
      fw: Math.abs(redactDrag.end.fx - redactDrag.start.fx),
      fh: Math.abs(redactDrag.end.fy - redactDrag.start.fy) });
    show.forEach(function (b) {
      var el = document.createElement('div');
      el.style.cssText = 'position:absolute;background:#000;opacity:.88;left:' + b.fx * W +
        'px;top:' + b.fy * H + 'px;width:' + b.fw * W + 'px;height:' + b.fh * H + 'px';
      redactView.overlay.appendChild(el);
    });
  }
  $(root, '[data-redact-undo]').addEventListener('click', function () {
    redactBoxes.pop(); drawRedact(); });
  $(root, '[data-redact-clear]').addEventListener('click', function () {
    redactBoxes = []; drawRedact(); });
  $(root, '[data-redact-apply]').addEventListener('click', busy(null, function () {
    var c = needCurrent();
    if (!redactBoxes.length) throw new Error('drag at least one black box over private words first');
    return pdfJsDoc(c.bytes).then(function (doc) {
      if (!doc) throw new Error('PDF.js could not load (offline?), so pages cannot be rebuilt as pictures. ' +
        'Nothing was changed. A cover box alone would leave the words readable underneath, so redaction is refused rather than faked.');
      var L = requirePdfLib();
      return L.PDFDocument.load(c.bytes, { ignoreEncryption: true }).then(function (src) {
        return L.PDFDocument.create().then(function (out) {
          var affected = {};
          redactBoxes.forEach(function (b) { affected[b.page] = true; });
          var chain = Promise.resolve();
          for (var n = 1; n <= src.getPageCount(); n++) (function (pageNum) {
            chain = chain.then(function () {
              if (!affected[pageNum])
                return out.copyPages(src, [pageNum - 1]).then(function (p) { out.addPage(p[0]); });
              var size = src.getPage(pageNum - 1).getSize();
              var canvas = document.createElement('canvas');
              return renderPdfPage(doc, pageNum, canvas, 2.2).then(function () {
                var ctx = canvas.getContext('2d'); ctx.fillStyle = '#000';
                redactBoxes.filter(function (b) { return b.page === pageNum; })
                  .forEach(function (b) {
                    ctx.fillRect(b.fx * canvas.width, b.fy * canvas.height,
                      b.fw * canvas.width, b.fh * canvas.height);
                  });
                var jpg = dataUrlBytes(canvas.toDataURL('image/jpeg', 0.92));
                return out.embedJpg(jpg).then(function (img) {
                  var page = out.addPage([size.width, size.height]);
                  page.drawImage(img, { x: 0, y: 0, width: size.width, height: size.height });
                });
              });
            });
          })(n);
          return chain.then(function () { return out.save({ useObjectStreams: true }); });
        });
      });
    }).then(function (bytes) {
      download(bytes, c.name.replace(/\.pdf$/i, '') + '-redacted.pdf');
      Studio.setCurrent(bytes, c.name.replace(/\.pdf$/i, '') + '-redacted.pdf');
      redactBoxes = [];
      setStatus(root, 'Redaction applied: affected pages were rebuilt as pictures with the black boxes painted in. ' +
        'The hidden words are no longer in the file.');
    });
  }));

  /* ---- compare ---- */
  $(root, '[data-compare]').addEventListener('click', busy(null, function () {
    var fa = $(root, '[data-cmp-a]').files[0], fb = $(root, '[data-cmp-b]').files[0];
    if (!fa || !fb) throw new Error('choose both PDFs first');
    return Promise.all([readFile(fa), readFile(fb)]).then(function (pair) {
      return Promise.all([pdfInfo(pair[0]), pdfInfo(pair[1]),
        extractAllText(pair[0]), extractAllText(pair[1])]).then(function (r) {
        var lines = ['First:  ' + fa.name + ' — ' + r[0].count + ' page(s), ' +
          Math.round(fa.size / 1024) + ' KB',
          'Second: ' + fb.name + ' — ' + r[1].count + ' page(s), ' +
          Math.round(fb.size / 1024) + ' KB', ''];
        if (!r[2] || !r[3]) {
          lines.push('Word comparison needs PDF.js, which could not load (offline?). ' +
            'Only page count and size above could be compared.');
        } else {
          var changed = 0, maxPages = Math.max(r[2].length, r[3].length);
          for (var i = 0; i < maxPages; i++) {
            var a = (r[2][i] || '').replace(/\s+/g, ' ').trim();
            var b = (r[3][i] || '').replace(/\s+/g, ' ').trim();
            if (a === b) { lines.push('Page ' + (i + 1) + ': same words.'); continue; }
            changed++;
            var setA = {}, setB = {};
            a.split(' ').forEach(function (w) { setA[w] = 1; });
            b.split(' ').forEach(function (w) { setB[w] = 1; });
            var added = Object.keys(setB).filter(function (w) { return w && !setA[w]; }).slice(0, 12);
            var removed = Object.keys(setA).filter(function (w) { return w && !setB[w]; }).slice(0, 12);
            lines.push('Page ' + (i + 1) + ': different. Words only in second: ' +
              (added.join(', ') || 'none') + '. Words only in first: ' + (removed.join(', ') || 'none') + '.');
          }
          lines.push('', changed === 0 && r[0].count === r[1].count
            ? 'Verdict: the words on every page match.'
            : 'Verdict: ' + changed + ' of ' + maxPages + ' page(s) have different words.');
        }
        $(root, '[data-compare-out]').textContent = lines.join('\n');
        setStatus(root, 'Comparison finished.');
      });
    });
  }));

  /* ---- batch ---- */
  $(root, '[data-batch]').addEventListener('click', busy(null, function () {
    var files = Array.prototype.slice.call($(root, '[data-batch-files]').files);
    if (!files.length) throw new Error('choose at least one PDF');
    var job = $(root, '[data-batch-job]').value, v = formValues(root);
    return Promise.all(files.map(function (f) {
      return readFile(f).then(function (b) { return { bytes: b, name: f.name }; });
    })).then(function (list) {
      if (job === 'merge') {
        return mergePdfs(list).then(function (bytes) {
          download(bytes, 'batch-merged.pdf');
          setStatus(root, list.length + ' PDFs merged into batch-merged.pdf.');
        });
      }
      if (!global.JSZip) throw new Error('JSZip is not loaded on this page, so a ZIP cannot be made');
      var zip = new global.JSZip(), chain = Promise.resolve();
      list.forEach(function (item) {
        chain = chain.then(function () {
          var work = job === 'compress' ? compressPdf(item.bytes)
            : job === 'watermark' ? addWatermark(item.bytes, v.batchWm || 'DRAFT', 0.28)
            : addPageNumbers(item.bytes, 'Page {n} of {total}', 'center');
          return work.then(function (bytes) {
            zip.file(item.name.replace(/\.pdf$/i, '') + '-' + job + '.pdf', bytes);
          });
        });
      });
      return chain.then(function () { return zip.generateAsync({ type: 'blob' }); })
        .then(function (blob) {
          download(blob, 'dastavej-batch-' + job + '.zip', 'application/zip');
          setStatus(root, list.length + ' PDF(s) processed (' + job + ') and downloaded as a ZIP.');
        });
    });
  }));

  refreshPages();
  redactView.render().then(redactLabel);
}

/* ============================ SCANNER mount ============================ */
function buildScanner(root) {
  var pages = [], sel = 0, stream = null;
  root.innerHTML = '<div class="studio-wrap"><div class="studio-card">' +
    '<h3>Document scanner</h3><div class="studio-status"></div>' +
    '<p class="studio-note">Use the webcam or add photos of pages. Clean each page with filters and crop, ' +
    'put pages in order, then save as one PDF. Note: this scanner makes a picture PDF; it does not read ' +
    'words from the page (no OCR), so scanned text cannot be searched or copied.</p>' +
    '<video class="studio-video studio-hidden" data-video autoplay playsinline muted></video>' +
    '<div class="studio-toolbar">' +
    '<button class="studio-btn" data-cam-start>Start webcam</button>' +
    '<button class="studio-btn studio-btn-primary" data-cam-shot disabled>Capture page</button>' +
    '<button class="studio-btn" data-cam-stop disabled>Stop webcam</button>' +
    '<label class="studio-btn studio-file-label">Add page photos' +
    '<input type="file" accept="image/*" multiple class="studio-hidden" data-upload></label></div>' +
    '<div class="studio-grid2"><div><h4>Selected page</h4>' +
    '<canvas class="studio-preview-img" data-preview width="520" height="680"></canvas></div>' +
    '<div><h4>Clean this page</h4><div class="studio-toolbar" data-filters>' +
      [['colour','Colour'],['enhance','Enhance'],['grey','Grey'],['bw','Black and white']]
      .map(function (f) { return '<button class="studio-chip" data-filter="' + f[0] + '">' + f[1] + '</button>'; }).join('') +
    '</div>' +
    ['Left','Right','Top','Bottom'].map(function (side) {
      return field('Crop ' + side.toLowerCase() + ' (percent)',
        '<input type="range" min="0" max="45" value="0" data-crop="' + side.toLowerCase() + '">');
    }).join('') +
    '<div class="studio-toolbar"><button class="studio-btn" data-rotate>Rotate 90 degrees</button>' +
    '<button class="studio-btn" data-apply-all>Use this filter and crop on all pages</button></div>' +
    '<div class="studio-row">' + field('PDF page size', '<select data-scan-size>' +
      Object.keys(PAGE_SIZES).map(function (s) { return '<option' + (s === 'A4' ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
      '</select>') + '</div>' +
    '<div class="studio-toolbar"><button class="studio-btn studio-btn-primary" data-save>Save pages as PDF</button></div>' +
    '</div></div>' +
    '<h4>Scanned pages</h4><div class="studio-thumb-grid" data-scan-pages></div>' +
    '</div></div>';

  var video = $(root, '[data-video]');
  $(root, '[data-cam-start]').addEventListener('click', function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus(root, 'This browser cannot use a webcam here. Add page photos instead.', true); return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then(function (s) {
        stream = s; video.srcObject = s; video.classList.remove('studio-hidden');
        $(root, '[data-cam-shot]').disabled = false;
        $(root, '[data-cam-stop]').disabled = false;
        setStatus(root, 'Webcam on. Hold the page steady and press Capture page.');
      }).catch(function (e) {
        setStatus(root, 'Webcam could not start (' + e.message + '). ' +
          'Check camera permission, or add page photos instead.', true);
      });
  });
  $(root, '[data-cam-stop]').addEventListener('click', stopCam);
  function stopCam() {
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null; video.classList.add('studio-hidden');
    $(root, '[data-cam-shot]').disabled = true;
    $(root, '[data-cam-stop]').disabled = true;
  }
  $(root, '[data-cam-shot]').addEventListener('click', function () {
    if (!stream || !video.videoWidth) return;
    var c = document.createElement('canvas');
    c.width = video.videoWidth; c.height = video.videoHeight;
    c.getContext('2d').drawImage(video, 0, 0);
    addPage(c.toDataURL('image/jpeg', 0.92));
    setStatus(root, 'Page captured. Capture more, or clean this page below.');
  });
  $(root, '[data-upload]').addEventListener('change', function (ev) {
    var files = Array.prototype.slice.call(ev.target.files); ev.target.value = '';
    files.forEach(function (f) {
      var r = new FileReader();
      r.onload = function () { addPage(r.result); };
      r.readAsDataURL(f);
    });
    if (files.length) setStatus(root, files.length + ' photo(s) added as pages.');
  });
  function addPage(dataUrl) {
    pages.push({ dataUrl: dataUrl, filter: 'enhance', rotation: 0,
      crop: { left: 0, right: 0, top: 0, bottom: 0 } });
    sel = pages.length - 1; renderPages();
  }
  function processPage(page, maxW) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var cl = img.width * page.crop.left / 100, cr = img.width * page.crop.right / 100;
        var ct = img.height * page.crop.top / 100, cb = img.height * page.crop.bottom / 100;
        var sw = Math.max(10, img.width - cl - cr), sh = Math.max(10, img.height - ct - cb);
        var scale = maxW && sw > maxW ? maxW / sw : 1;
        var dw = Math.round(sw * scale), dh = Math.round(sh * scale);
        var rotated = page.rotation % 180 !== 0;
        var c = document.createElement('canvas');
        c.width = rotated ? dh : dw; c.height = rotated ? dw : dh;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.save();
        ctx.translate(c.width / 2, c.height / 2);
        ctx.rotate(page.rotation * Math.PI / 180);
        if (page.filter === 'enhance') ctx.filter = 'contrast(1.25) brightness(1.08) saturate(1.1)';
        else if (page.filter === 'grey' || page.filter === 'bw') ctx.filter = 'grayscale(1)';
        ctx.drawImage(img, cl, ct, sw, sh, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        if (page.filter === 'bw' || page.filter === 'grey') {
          var data = ctx.getImageData(0, 0, c.width, c.height), px = data.data;
          for (var i = 0; i < px.length; i += 4) {
            var g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
            if (page.filter === 'bw') g = g > 165 ? 255 : 0;
            else g = Math.min(255, Math.max(0, (g - 128) * 1.25 + 140));
            px[i] = px[i + 1] = px[i + 2] = g;
          }
          ctx.putImageData(data, 0, 0);
        }
        resolve(c);
      };
      img.onerror = function () { resolve(document.createElement('canvas')); };
      img.src = page.dataUrl;
    });
  }
  function renderPages() {
    var box = $(root, '[data-scan-pages]');
    if (!pages.length) {
      box.innerHTML = '<p class="studio-note">No pages yet. Start the webcam or add page photos.</p>';
      var pv = $(root, '[data-preview]'), ctx = pv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, pv.width, pv.height);
      ctx.fillStyle = '#4c6a5e'; ctx.font = '20px sans-serif';
      ctx.fillText('Your scanned page will appear here.', 40, 80);
      return;
    }
    if (sel >= pages.length) sel = pages.length - 1;
    box.innerHTML = pages.map(function (p, i) {
      return '<div class="studio-thumb"><img src="' + p.dataUrl + '" alt="Scanned page ' + (i + 1) + '">' +
        '<div><b>Page ' + (i + 1) + '</b>' + (i === sel ? ' (selected)' : '') + '</div>' +
        '<div class="studio-row"><button class="studio-btn" data-sp="select" data-i="' + i + '">Select</button>' +
        '<button class="studio-btn" data-sp="up" data-i="' + i + '">Move up</button>' +
        '<button class="studio-btn" data-sp="down" data-i="' + i + '">Move down</button>' +
        '<button class="studio-btn studio-btn-danger" data-sp="delete" data-i="' + i + '">Delete</button></div></div>';
    }).join('');
    $all(box, '[data-sp]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = +btn.getAttribute('data-i'), act = btn.getAttribute('data-sp');
        if (act === 'select') sel = i;
        else if (act === 'delete') { pages.splice(i, 1); if (sel > i) sel--; }
        else if (act === 'up' && i > 0) { pages.splice(i - 1, 0, pages.splice(i, 1)[0]); sel = i - 1; }
        else if (act === 'down' && i < pages.length - 1) {
          pages.splice(i + 1, 0, pages.splice(i, 1)[0]); sel = i + 1; }
        renderPages();
      });
    });
    syncControls();
    processPage(pages[sel], 520).then(function (c) {
      var pv = $(root, '[data-preview]');
      pv.width = c.width; pv.height = c.height;
      pv.getContext('2d').drawImage(c, 0, 0);
    });
  }
  function syncControls() {
    var p = pages[sel]; if (!p) return;
    $all(root, '[data-filter]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-filter') === p.filter); });
    $all(root, '[data-crop]').forEach(function (r) {
      r.value = p.crop[r.getAttribute('data-crop')]; });
  }
  $all(root, '[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!pages[sel]) return;
      pages[sel].filter = btn.getAttribute('data-filter'); renderPages();
    });
  });
  $all(root, '[data-crop]').forEach(function (range) {
    range.addEventListener('input', function () {
      if (!pages[sel]) return;
      pages[sel].crop[range.getAttribute('data-crop')] = +range.value;
      processPage(pages[sel], 520).then(function (c) {
        var pv = $(root, '[data-preview]');
        pv.width = c.width; pv.height = c.height;
        pv.getContext('2d').drawImage(c, 0, 0);
      });
    });
  });
  $(root, '[data-rotate]').addEventListener('click', function () {
    if (!pages[sel]) return;
    pages[sel].rotation = (pages[sel].rotation + 90) % 360; renderPages();
  });
  $(root, '[data-apply-all]').addEventListener('click', function () {
    if (!pages[sel]) return;
    var src = pages[sel];
    pages.forEach(function (p) { p.filter = src.filter;
      p.crop = { left: src.crop.left, right: src.crop.right, top: src.crop.top, bottom: src.crop.bottom }; });
    setStatus(root, 'Same filter and crop applied to all ' + pages.length + ' page(s).');
    renderPages();
  });
  $(root, '[data-save]').addEventListener('click', busy(null, function () {
    if (!pages.length) throw new Error('capture or add at least one page first');
    var L = requirePdfLib();
    var size = PAGE_SIZES[$(root, '[data-scan-size]').value] || PAGE_SIZES.A4;
    return L.PDFDocument.create().then(function (doc) {
      var chain = Promise.resolve();
      pages.forEach(function (p) {
        chain = chain.then(function () { return processPage(p, 1700); })
          .then(function (canvas) {
            return doc.embedJpg(dataUrlBytes(canvas.toDataURL('image/jpeg', 0.9)))
              .then(function (img) {
                var page = doc.addPage(size), m = 28;
                var scale = Math.min((size[0] - m * 2) / img.width, (size[1] - m * 2) / img.height);
                page.drawImage(img, { x: (size[0] - img.width * scale) / 2,
                  y: (size[1] - img.height * scale) / 2,
                  width: img.width * scale, height: img.height * scale });
              });
          });
      });
      return chain.then(function () { return doc.save(); });
    }).then(function (bytes) {
      download(bytes, 'scanned.pdf'); Studio.setCurrent(bytes, 'scanned.pdf');
      setStatus(root, pages.length + ' page(s) saved as scanned.pdf and shared with Edit, Sign, Reader and Tools.');
    });
  }));
  renderPages();
}

/* ============================ SIGN mount ============================ */
var SIG_KEY = 'dastavej-signature-v1';
function deriveKey(pin, salt) {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey'])
    .then(function (base) {
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: salt, iterations: 150000, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
}
function buildSign(root) {
  var placement = null, drawing = false, lastPt = null;
  root.innerHTML = '<div class="studio-wrap"><div class="studio-card">' +
    '<h3>Sign a PDF</h3><p class="studio-note" data-current></p><div class="studio-status"></div>' +
    '<p class="studio-note">This is an electronic signature picture placed on the page, with an audit page ' +
    'added at the end. It is not a certified digital signature (no DSC or Aadhaar eSign), so use it where an ' +
    'ordinary signed copy is accepted.</p>' +
    '<div class="studio-grid2"><div><h4>Draw your signature</h4>' +
    '<canvas class="studio-sign-pad" data-pad width="640" height="220"></canvas>' +
    '<div class="studio-toolbar"><button class="studio-btn" data-pad-clear>Clear pad</button>' +
    '<button class="studio-btn studio-btn-primary" data-pad-use>Use drawn signature</button></div>' +
    '<h4>Or type it</h4><div class="studio-row">' +
    field('Your name', textInput('sigName', '', 'Full name')) +
    field('Style', '<select data-sig-style><option value="\'Segoe Script\',\'Brush Script MT\',cursive">Script</option>' +
      '<option value="\'Comic Sans MS\',cursive">Casual</option>' +
      '<option value="Georgia,serif">Serif italic</option></select>') + '</div>' +
    '<div class="studio-toolbar"><button class="studio-btn" data-type-use>Use typed signature</button>' +
    '<label class="studio-btn studio-file-label">Upload signature image' +
    '<input type="file" accept="image/png,image/jpeg" class="studio-hidden" data-sig-upload></label></div></div>' +
    '<div><h4>Your signature</h4><div data-sig-preview><p class="studio-note">No signature yet. Draw, type or upload one.</p></div>' +
    '<div class="studio-row">' + field('Initials', textInput('sigInitials', '', 'For example ST')) +
    field('Date to stamp', '<input data-f="sigDate" type="date" value="' + today() + '">') + '</div>' +
    '<h4>Save signature safely on this PC</h4>' +
    '<p class="studio-note">Saved encrypted with your PIN (AES-GCM) in this browser only. ' +
    'Without the PIN it cannot be opened, and there is no recovery.</p>' +
    '<div class="studio-row">' + field('PIN (at least 4 characters)',
      '<input data-sig-pin type="password" autocomplete="off">') + '</div>' +
    '<div class="studio-toolbar"><button class="studio-btn" data-sig-save>Save encrypted</button>' +
    '<button class="studio-btn" data-sig-load>Load with PIN</button>' +
    '<button class="studio-btn studio-btn-danger" data-sig-forget>Forget saved signature</button></div>' +
    '</div></div>' +
    '<h4>Place it on the document</h4><div class="studio-toolbar">' + openPdfButton('Open PDF to sign') +
    '<button class="studio-btn" data-place>Place signature on this page</button>' +
    '<button class="studio-btn studio-btn-primary" data-sign-apply>Sign and download</button></div>' +
    pagerHtml('sign') +
    '<div class="studio-stage-wrap" data-sign-stage></div>' +
    '<p class="studio-note">Drag the signature to move it; pull its orange corner to resize. ' +
    'Initials and date are stamped beside it when you sign.</p>' +
    '</div></div>';
  wireOpenPdf(root, function () { view.page = 1; refresh(); });

  var pad = $(root, '[data-pad]'), pctx = pad.getContext('2d');
  pctx.lineWidth = 2.6; pctx.lineCap = 'round'; pctx.strokeStyle = '#0b3d2e';
  function padPoint(ev) {
    var r = pad.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * pad.width / r.width,
             y: (ev.clientY - r.top) * pad.height / r.height };
  }
  pad.addEventListener('pointerdown', function (ev) {
    drawing = true; lastPt = padPoint(ev); pad.setPointerCapture(ev.pointerId); });
  pad.addEventListener('pointermove', function (ev) {
    if (!drawing) return;
    var p = padPoint(ev);
    pctx.beginPath(); pctx.moveTo(lastPt.x, lastPt.y); pctx.lineTo(p.x, p.y); pctx.stroke();
    lastPt = p;
  });
  pad.addEventListener('pointerup', function () { drawing = false; });
  $(root, '[data-pad-clear]').addEventListener('click', function () {
    pctx.clearRect(0, 0, pad.width, pad.height); });
  function setSignature(dataUrl, method) {
    var v = formValues(root);
    Studio.signature = { dataUrl: dataUrl, method: method,
      name: v.sigName || '', initials: v.sigInitials || '' };
    $(root, '[data-sig-preview]').innerHTML =
      '<img class="studio-preview-img" src="' + dataUrl + '" alt="Your signature" style="max-height:140px">' +
      '<p class="studio-note">' + esc(method) + ' signature ready. Open a PDF and place it.</p>';
    setStatus(root, 'Signature ready (' + method + ').');
  }
  $(root, '[data-pad-use]').addEventListener('click', function () {
    /* trim empty margins so placement box hugs the ink */
    var data = pctx.getImageData(0, 0, pad.width, pad.height).data;
    var minX = pad.width, minY = pad.height, maxX = 0, maxY = 0, found = false;
    for (var y = 0; y < pad.height; y++) for (var x = 0; x < pad.width; x++) {
      if (data[(y * pad.width + x) * 4 + 3] > 10) {
        found = true; if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (!found) { setStatus(root, 'Draw your signature on the pad first.', true); return; }
    var c = document.createElement('canvas');
    c.width = Math.max(10, maxX - minX + 16); c.height = Math.max(10, maxY - minY + 16);
    c.getContext('2d').drawImage(pad, minX - 8, minY - 8, c.width, c.height, 0, 0, c.width, c.height);
    setSignature(c.toDataURL('image/png'), 'Drawn');
  });
  $(root, '[data-type-use]').addEventListener('click', function () {
    var name = formValues(root).sigName.trim();
    if (!name) { setStatus(root, 'Type your name first.', true); return; }
    var c = document.createElement('canvas'); c.width = 640; c.height = 160;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#0b3d2e'; ctx.textBaseline = 'middle';
    var size = 72;
    ctx.font = 'italic ' + size + 'px ' + $(root, '[data-sig-style]').value;
    while (ctx.measureText(name).width > 600 && size > 24) {
      size -= 6; ctx.font = 'italic ' + size + 'px ' + $(root, '[data-sig-style]').value;
    }
    ctx.fillText(name, 20, 84);
    setSignature(c.toDataURL('image/png'), 'Typed');
  });
  $(root, '[data-sig-upload]').addEventListener('change', function (ev) {
    var f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    var r = new FileReader();
    r.onload = function () { setSignature(r.result, 'Uploaded'); };
    r.readAsDataURL(f);
  });

  $(root, '[data-sig-save]').addEventListener('click', busy(null, function () {
    if (!Studio.signature) throw new Error('make a signature first (draw, type or upload)');
    var pin = $(root, '[data-sig-pin]').value;
    if (!pin || pin.length < 4) throw new Error('choose a PIN of at least 4 characters');
    if (!crypto.subtle) throw new Error('WebCrypto is not available in this browser context');
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return deriveKey(pin, salt).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key,
        new TextEncoder().encode(JSON.stringify(Studio.signature)));
    }).then(function (cipher) {
      localStorage.setItem(SIG_KEY, JSON.stringify({
        salt: bytesToBase64(salt), iv: bytesToBase64(iv),
        data: bytesToBase64(new Uint8Array(cipher)) }));
      $(root, '[data-sig-pin]').value = '';
      setStatus(root, 'Signature saved encrypted on this PC. Remember the PIN; it cannot be recovered.');
    });
  }));
  $(root, '[data-sig-load]').addEventListener('click', busy(null, function () {
    var raw = localStorage.getItem(SIG_KEY);
    if (!raw) throw new Error('no saved signature on this PC yet');
    var pin = $(root, '[data-sig-pin]').value;
    if (!pin) throw new Error('type your PIN first');
    var saved = JSON.parse(raw);
    return deriveKey(pin, base64ToBytes(saved.salt)).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64ToBytes(saved.iv) },
        key, base64ToBytes(saved.data));
    }).then(function (plain) {
      var sig = JSON.parse(new TextDecoder().decode(plain));
      if (sig.name) $(root, '[data-f="sigName"]').value = sig.name;
      if (sig.initials) $(root, '[data-f="sigInitials"]').value = sig.initials;
      setSignature(sig.dataUrl, sig.method || 'Saved');
      $(root, '[data-sig-pin]').value = '';
    }).catch(function () {
      throw new Error('wrong PIN, or the saved signature is damaged');
    });
  }));
  $(root, '[data-sig-forget]').addEventListener('click', function () {
    localStorage.removeItem(SIG_KEY);
    setStatus(root, 'Saved signature removed from this PC.');
  });

  var view = makeViewer($(root, '[data-sign-stage]'), {
    onRendered: function () { drawPlacement(); if (view._label) view._label(); }
  });
  var label = wirePager(root, 'sign', view, drawPlacement);
  function refresh() {
    $(root, '[data-current]').textContent = currentLabel();
    view.render().then(label);
  }
  Studio.onCurrent(refresh);
  $(root, '[data-place]').addEventListener('click', function () {
    if (!Studio.current) { setStatus(root, 'Open a PDF first.', true); return; }
    if (!Studio.signature) { setStatus(root, 'Make a signature first (draw, type or upload).', true); return; }
    placement = { page: view.page, fx: 0.55, fy: 0.78, fw: 0.34, fh: 0.09 };
    drawPlacement();
    setStatus(root, 'Signature placed on page ' + view.page + '. Drag it into position, then Sign and download.');
  });
  function drawPlacement() {
    if (!view.overlay) return;
    view.overlay.innerHTML = '';
    if (!placement || placement.page !== view.page || !Studio.signature) return;
    var W = view.displayW, H = view.displayH;
    var el = document.createElement('div');
    el.className = 'studio-op selected';
    el.style.left = placement.fx * W + 'px'; el.style.top = placement.fy * H + 'px';
    el.style.width = placement.fw * W + 'px'; el.style.height = placement.fh * H + 'px';
    var img = document.createElement('img'); img.src = Studio.signature.dataUrl;
    el.appendChild(img);
    var handle = document.createElement('div'); handle.className = 'studio-handle';
    el.appendChild(handle);
    el.addEventListener('pointerdown', function (ev) {
      ev.stopPropagation();
      var resizing = ev.target === handle;
      var sx = ev.clientX, sy = ev.clientY;
      var orig = { fx: placement.fx, fy: placement.fy, fw: placement.fw, fh: placement.fh };
      function move(e2) {
        var dx = (e2.clientX - sx) / W, dy = (e2.clientY - sy) / H;
        if (resizing) { placement.fw = Math.max(0.08, orig.fw + dx);
          placement.fh = Math.max(0.03, orig.fh + dy); }
        else { placement.fx = Math.min(0.95, Math.max(0, orig.fx + dx));
          placement.fy = Math.min(0.96, Math.max(0, orig.fy + dy)); }
        drawPlacement();
      }
      function up() { document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up); }
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    });
    view.overlay.appendChild(el);
  }
  $(root, '[data-sign-apply]').addEventListener('click', busy(null, function () {
    if (!Studio.current) throw new Error('open a PDF first');
    if (!Studio.signature) throw new Error('make a signature first');
    if (!placement) throw new Error('press "Place signature on this page" and position it first');
    var v = formValues(root), L = requirePdfLib(), original = Studio.current;
    var hashPromise = crypto.subtle
      ? crypto.subtle.digest('SHA-256', original.bytes).then(function (h) {
          return Array.prototype.map.call(new Uint8Array(h), function (b) {
            return ('0' + b.toString(16)).slice(-2); }).join('');
        }).catch(function () { return 'not available'; })
      : Promise.resolve('not available');
    return hashPromise.then(function (hash) {
      return L.PDFDocument.load(original.bytes, { ignoreEncryption: true }).then(function (doc) {
        var bytes = dataUrlBytes(Studio.signature.dataUrl);
        var embed = /^data:image\/png/i.test(Studio.signature.dataUrl)
          ? doc.embedPng(bytes) : doc.embedJpg(bytes);
        return embed.then(function (img) {
          return doc.embedFont(L.StandardFonts.Helvetica).then(function (font) {
            return doc.embedFont(L.StandardFonts.HelveticaBold).then(function (bold) {
              var page = doc.getPage(placement.page - 1), s = page.getSize();
              var x = placement.fx * s.width, w = placement.fw * s.width;
              var h = placement.fh * s.height, y = s.height - (placement.fy + placement.fh) * s.height;
              page.drawImage(img, { x: x, y: y, width: w, height: h });
              var stamp = [v.sigInitials ? 'Initials: ' + v.sigInitials : '',
                'Date: ' + (v.sigDate || today())].filter(Boolean).join('   ');
              page.drawText(stamp, { x: x, y: Math.max(24, y - 16), size: 10,
                font: font, color: L.rgb(0.07, 0.21, 0.16) });
              /* audit page (Writer constructor adds the page) */
              var aw = new Writer(doc, PAGE_SIZES.A4, false);
              return aw.fonts().then(function () {
                aw.band('SIGNATURE AUDIT', 'Dastavej QR Generator & PDF');
                aw.kv('Document', original.name);
                aw.kv('Signed by', v.sigName || Studio.signature.name || '(name not entered)');
                aw.kv('Initials', v.sigInitials || '-');
                aw.kv('Signature method', Studio.signature.method || 'Electronic');
                aw.kv('Signed on page', String(placement.page));
                aw.kv('Date', v.sigDate || today());
                aw.kv('Signed at (this PC)', new Date().toString());
                aw.text('SHA-256 of the document before signing:', { font: aw.f.sansB, color: aw.bottle });
                aw.text(hash, { size: 9 });
                aw.rule();
                aw.text('This page records an electronic signature picture placed with Dastavej. ' +
                  'It is not a certified digital signature (no DSC or Aadhaar eSign) and does not ' +
                  'by itself prove identity to a court or bank.', { size: 11 });
                return doc.save();
              });
            });
          });
        });
      });
    }).then(function (bytes) {
      var name = original.name.replace(/\.pdf$/i, '') + '-signed.pdf';
      download(bytes, name); Studio.setCurrent(bytes, name); placement = null;
      setStatus(root, 'Signed PDF downloaded as ' + name + ', with the audit page at the end.');
      refresh();
    });
  }));
  refresh();
}

/* ============================ READER mount ============================ */
function buildReader(root) {
  var mode = 'single', zoom = 1, page = 1, count = 0, sizes = [], texts = null;
  root.innerHTML = '<div class="studio-wrap"><div class="studio-card">' +
    '<h3>Read PDF</h3><p class="studio-note" data-current></p><div class="studio-status"></div>' +
    '<div class="studio-toolbar">' + openPdfButton('Open PDF') +
    '<button class="studio-chip active" data-mode="single">One page</button>' +
    '<button class="studio-chip" data-mode="continuous">All pages scrolling</button>' +
    '<button class="studio-chip" data-prev>Previous page</button>' +
    '<span class="studio-note" data-page-label style="align-self:center">Page - of -</span>' +
    '<button class="studio-chip" data-next>Next page</button>' +
    '<button class="studio-chip" data-zout>Zoom out</button>' +
    '<button class="studio-chip" data-zin>Zoom in</button></div>' +
    '<div class="studio-toolbar"><span class="studio-note" style="align-self:center">Reading comfort:</span>' +
    [['none','Normal'],['night','Night'],['sepia','Sepia'],['contrast','High contrast']]
    .map(function (f) { return '<button class="studio-chip' + (f[0] === 'none' ? ' active' : '') +
      '" data-filter="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
    '<div class="studio-row">' + field('Search words in this PDF',
      textInput('searchText', '', 'Type a word or phrase')) +
    '<button class="studio-btn" data-search>Search</button>' +
    '<button class="studio-btn" data-bookmark>Add bookmark on this page</button></div>' +
    '<div class="studio-list" data-search-out></div>' +
    '<h4>Listen</h4><p class="studio-note">Reads the words aloud with this PC voice. ' +
    'Needs PDF.js text; scanned picture PDFs have no words to read.</p>' +
    '<div class="studio-row">' +
    field('Read', '<select data-read-scope><option value="page">This page</option>' +
      '<option value="all">Whole document</option></select>') +
    field('Speed', '<input data-read-rate type="range" min="0.5" max="2" step="0.1" value="1">') + '</div>' +
    '<div class="studio-toolbar"><button class="studio-btn studio-btn-primary" data-speak>Play</button>' +
    '<button class="studio-btn" data-speak-pause>Pause</button>' +
    '<button class="studio-btn" data-speak-resume>Resume</button>' +
    '<button class="studio-btn" data-speak-stop>Stop</button></div>' +
    '<h4>Bookmarks</h4><div class="studio-list" data-bookmarks></div>' +
    '<div class="studio-stage-wrap" data-reader-stage><div class="studio-reader-pages" data-pages></div></div>' +
    '</div></div>';
  wireOpenPdf(root, function () { openCurrent(true); });

  function storageKey() {
    return Studio.current ? 'dastavej-reader:' + Studio.current.name + ':' + Studio.current.size : null;
  }
  function savedState() {
    try { return JSON.parse(localStorage.getItem(storageKey()) || '{}'); }
    catch (e) { return {}; }
  }
  function saveState(patch) {
    if (!storageKey()) return;
    var s = savedState();
    Object.keys(patch).forEach(function (k) { s[k] = patch[k]; });
    try { localStorage.setItem(storageKey(), JSON.stringify(s)); } catch (e) {}
  }
  function label() {
    $(root, '[data-page-label]').textContent =
      'Page ' + page + ' of ' + (count || '-') + '  ·  zoom ' + Math.round(zoom * 100) + '%';
    $(root, '[data-current]').textContent = currentLabel();
  }
  function render() {
    label(); renderBookmarks();
    var box = $(root, '[data-pages]');
    if (!Studio.current) {
      box.innerHTML = '<p class="studio-note">Open a PDF to read it here.</p>'; return Promise.resolve();
    }
    saveState({ lastPage: page });
    return pdfJsDoc(Studio.current.bytes).then(function (doc) {
      box.innerHTML = '';
      if (!doc) {
        /* offline fallback: browser viewer, one page, filters still apply */
        var url = URL.createObjectURL(new Blob([Studio.current.bytes], { type: 'application/pdf' }));
        var size = sizes[page - 1] || PAGE_SIZES.A4;
        var w = Math.round(760 * zoom);
        var frame = document.createElement('iframe');
        frame.src = url + '#page=' + page;
        frame.style.width = w + 'px';
        frame.style.height = Math.round(w * size[1] / size[0]) + 'px';
        frame.style.border = '0'; frame.title = 'PDF reader';
        box.appendChild(frame);
        setStatus(root, 'PDF.js could not load (offline?), so the built-in viewer is used. ' +
          'Search and read-aloud need PDF.js and are unavailable until it loads.');
        return;
      }
      var pagesToShow = mode === 'continuous'
        ? sizes.map(function (_, i) { return i + 1; }) : [page];
      var chain = Promise.resolve();
      pagesToShow.forEach(function (n) {
        chain = chain.then(function () {
          var size = sizes[n - 1] || PAGE_SIZES.A4;
          var canvas = document.createElement('canvas');
          canvas.style.width = Math.round(760 * zoom) + 'px';
          canvas.title = 'Page ' + n;
          box.appendChild(canvas);
          return renderPdfPage(doc, n, canvas, 760 * zoom / size[0] * 1.5);
        });
      });
      return chain;
    });
  }
  function openCurrent(restore) {
    texts = null;
    if (!Studio.current) { count = 0; render(); return; }
    pdfInfo(Studio.current.bytes).then(function (info) {
      count = info.count; sizes = info.sizes;
      var last = restore ? (savedState().lastPage || 1) : 1;
      page = Math.min(count, Math.max(1, last));
      if (restore && last > 1)
        setStatus(root, 'Welcome back. Returned to page ' + page + ', where you left this document.');
      render();
    }).catch(function (e) { setStatus(root, 'Could not open: ' + e.message, true); });
  }
  Studio.onCurrent(function () { openCurrent(true); });

  $all(root, '[data-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      mode = btn.getAttribute('data-mode');
      $all(root, '[data-mode]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      render();
    });
  });
  $(root, '[data-prev]').addEventListener('click', function () {
    if (page > 1) { page--; mode = 'single'; syncMode(); render(); } });
  $(root, '[data-next]').addEventListener('click', function () {
    if (page < count) { page++; mode = 'single'; syncMode(); render(); } });
  function syncMode() {
    $all(root, '[data-mode]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-mode') === mode); });
  }
  $(root, '[data-zin]').addEventListener('click', function () {
    zoom = Math.min(3, zoom * 1.2); render(); });
  $(root, '[data-zout]').addEventListener('click', function () {
    zoom = Math.max(0.4, zoom / 1.2); render(); });
  $all(root, '[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      $all(root, '[data-filter]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      var stage = $(root, '[data-reader-stage]');
      stage.classList.remove('studio-filter-night', 'studio-filter-sepia', 'studio-filter-contrast');
      var f = btn.getAttribute('data-filter');
      if (f !== 'none') stage.classList.add('studio-filter-' + f);
    });
  });

  function ensureTexts() {
    if (texts) return Promise.resolve(texts);
    if (!Studio.current) return Promise.resolve(null);
    return extractAllText(Studio.current.bytes).then(function (t) { texts = t; return t; });
  }
  $(root, '[data-search]').addEventListener('click', busy(null, function () {
    var q = formValues(root).searchText.trim().toLowerCase();
    if (!q) throw new Error('type a word to search for');
    if (!Studio.current) throw new Error('open a PDF first');
    return ensureTexts().then(function (all) {
      var box = $(root, '[data-search-out]');
      if (!all) {
        box.innerHTML = '<p class="studio-note">Search needs PDF.js text, which could not load (offline?).</p>';
        return;
      }
      var hits = [];
      all.forEach(function (text, i) {
        var lower = (text || '').toLowerCase(), idx = lower.indexOf(q), n = 0;
        while (idx !== -1) { n++; idx = lower.indexOf(q, idx + q.length); }
        if (n) hits.push({ page: i + 1, n: n,
          snippet: text.slice(Math.max(0, lower.indexOf(q) - 40), lower.indexOf(q) + q.length + 60) });
      });
      if (!hits.length) {
        box.innerHTML = '<p class="studio-note">No matches for "' + esc(q) + '" in this PDF.</p>';
        return;
      }
      box.innerHTML = hits.map(function (h) {
        return '<div class="studio-list-item"><span class="studio-grow"><b>Page ' + h.page +
          '</b> — ' + h.n + ' match(es): ...' + esc(h.snippet) + '...</span>' +
          '<button class="studio-chip" data-goto="' + h.page + '">Go to page</button></div>';
      }).join('');
      $all(box, '[data-goto]').forEach(function (b) {
        b.addEventListener('click', function () {
          page = +b.getAttribute('data-goto'); mode = 'single'; syncMode(); render();
        });
      });
      setStatus(root, hits.length + ' page(s) contain "' + q + '".');
    });
  }));

  $(root, '[data-bookmark]').addEventListener('click', function () {
    if (!Studio.current) { setStatus(root, 'Open a PDF first.', true); return; }
    var s = savedState(), marks = s.bookmarks || [];
    if (marks.indexOf(page) === -1) marks.push(page);
    marks.sort(function (a, b) { return a - b; });
    saveState({ bookmarks: marks }); renderBookmarks();
    setStatus(root, 'Bookmark added on page ' + page + ' for this document.');
  });
  function renderBookmarks() {
    var box = $(root, '[data-bookmarks]');
    if (!Studio.current) { box.innerHTML = '<p class="studio-note">Bookmarks are kept per document on this PC.</p>'; return; }
    var marks = savedState().bookmarks || [];
    if (!marks.length) { box.innerHTML = '<p class="studio-note">No bookmarks in this document yet.</p>'; return; }
    box.innerHTML = marks.map(function (p) {
      return '<div class="studio-list-item"><span class="studio-grow">Bookmark: page ' + p + '</span>' +
        '<button class="studio-chip" data-bm-go="' + p + '">Go</button>' +
        '<button class="studio-chip" data-bm-del="' + p + '">Remove</button></div>';
    }).join('');
    $all(box, '[data-bm-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        page = +b.getAttribute('data-bm-go'); mode = 'single'; syncMode(); render(); });
    });
    $all(box, '[data-bm-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = +b.getAttribute('data-bm-del');
        saveState({ bookmarks: (savedState().bookmarks || []).filter(function (x) { return x !== p; }) });
        renderBookmarks();
      });
    });
  }

  $(root, '[data-speak]').addEventListener('click', busy(null, function () {
    if (!Studio.current) throw new Error('open a PDF first');
    if (!global.speechSynthesis) throw new Error('this browser has no read-aloud voice');
    return ensureTexts().then(function (all) {
      if (!all) throw new Error('read-aloud needs PDF.js text, which could not load (offline?)');
      var scope = $(root, '[data-read-scope]').value;
      var text = scope === 'all' ? all.join('. ') : (all[page - 1] || '');
      text = text.replace(/\s+/g, ' ').trim();
      if (!text) throw new Error('no readable words found (this may be a scanned picture PDF)');
      speechSynthesis.cancel();
      /* chunk so long documents do not stall some voices */
      var chunks = text.match(/[^.!?]+[.!?]+|\S.{0,180}(?=\s|$)/g) || [text];
      chunks.forEach(function (chunk) {
        var u = new SpeechSynthesisUtterance(chunk.trim());
        u.rate = +$(root, '[data-read-rate]').value || 1;
        speechSynthesis.speak(u);
      });
      setStatus(root, 'Reading ' + (scope === 'all' ? 'the whole document' : 'page ' + page) +
        ' aloud. Pause, Resume and Stop are beside Play.');
    });
  }));
  $(root, '[data-speak-pause]').addEventListener('click', function () {
    if (global.speechSynthesis) speechSynthesis.pause(); });
  $(root, '[data-speak-resume]').addEventListener('click', function () {
    if (global.speechSynthesis) speechSynthesis.resume(); });
  $(root, '[data-speak-stop]').addEventListener('click', function () {
    if (global.speechSynthesis) speechSynthesis.cancel();
    setStatus(root, 'Reading stopped.'); });

  openCurrent(true);
}

/* ============================ boot ============================ */
var BUILDERS = { create: buildCreate, edit: buildEdit, scanner: buildScanner,
  sign: buildSign, reader: buildReader, tools: buildTools };
function boot() {
  $all(document, '.studio-mount[data-studio]').forEach(function (mount) {
    var kind = mount.getAttribute('data-studio');
    if (mount.getAttribute('data-studio-built')) return;
    if (BUILDERS[kind]) {
      mount.setAttribute('data-studio-built', '1');
      try { BUILDERS[kind](mount); }
      catch (e) {
        mount.innerHTML = '<div class="studio-card"><h3>PDF studio</h3>' +
          '<p class="studio-note">This section could not start: ' + esc(e.message) + '</p></div>';
      }
    }
  });
}
Studio.boot = boot;
/* Programmatic API for the parent app and tests. */
Studio.buildTemplate = buildTemplate;
Studio.applyOps = applyOps;
Studio.addWatermark = addWatermark;
Studio.addPageNumbers = addPageNumbers;
Studio.compressPdf = compressPdf;
Studio.mergePdfs = mergePdfs;
Studio.rebuildPages = rebuildPages;
Studio.loadPdfJs = loadPdfJs;
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', boot);
else boot();
})(typeof window !== 'undefined' ? window : this);
