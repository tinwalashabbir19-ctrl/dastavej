/* Dastavej QR Generator & PDF - shared QR core (PC).
 * Mirrors Android QrGen.java exactly: same 14 kinds, same field order,
 * same payload strings, same history serialization, so phone and PC
 * stay one product. Pure JS, no DOM: unit-testable in Node.
 * See PROVISIONS.md for the shared-format contract. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DastavejCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TYPES = ['contact','text','link','whatsapp','phone','sms','email',
    'wifi','location','route','event','upi','social','barcode'];
  var TYPE_LABELS = ['Phone Contact','Text','Website Link','WhatsApp',
    'Phone Call','SMS Message','Email','Wi-Fi','Location / Map','Route Map',
    'Calendar Event','UPI Payment','Social Profile','Barcode'];
  var TYPE_DESCS = [
    'Scanning saves your name, number and details in their phone',
    'Scanning shows your written message',
    'Scanning opens your website or page',
    'Scanning opens WhatsApp chat with your number',
    'Scanning offers to call your number',
    'Scanning opens a ready SMS to your number',
    'Scanning opens a ready email to you',
    'Scanning joins the Wi-Fi without typing the password',
    'Scanning opens the place in Maps',
    'Scanning opens the full route, up to 20 places, in Maps',
    'Scanning adds the event to their calendar',
    'Scanning opens UPI payment to you',
    'Scanning opens your social profile',
    'A barcode for products, labels and stock'];
  var MAX_CONTENT = 2100;
  var ROUTE_MAX_PLACES = 20, ROUTE_MAX_STOPS = 18;
  var DASTAVEJ_ROUTE_BASE =
    'https://tinwalashabbir19-ctrl.github.io/dastavej/pc/#route=';

  /* Field specs per kind, in the SAME positional order as Android.
   * kind: text|tel|email|url|textarea|select|checkbox|date|time|photo */
  var FIELDS = {
    contact: [
      ['Full name *','text','e.g. Your full name'],
      ['Mobile number','tel','e.g. 91 xxxxx xxxxx'],
      ['Second phone','tel','Optional'],
      ['Email','email','e.g. name@example.com'],
      ['Company','text','Optional'],
      ['Job title','text','Optional'],
      ['Address','textarea','House, street, area'],
      ['City','text','e.g. Mumbai'],
      ['PIN code','text','e.g. 400001'],
      ['Website','url','e.g. example.com'],
      ['Note','textarea','Optional'],
      ['Photo (optional)','photo','Small photo inside the contact']],
    text: [['Title','text','Optional heading'],
           ['Message *','textarea','Type your message']],
    link: [['Website address *','url','e.g. example.com'],
           ['Title','text','Label only, optional']],
    whatsapp: [['WhatsApp number *','tel','e.g. 91 xxxxx xxxxx'],
               ['Ready message','textarea','Optional first message']],
    phone: [['Phone number *','tel','e.g. 91 xxxxx xxxxx'],
            ['Name','text','Label only, optional']],
    sms: [['Mobile number *','tel','e.g. 91 xxxxx xxxxx'],
          ['Message','textarea','Ready SMS text']],
    email: [['Email address *','email','e.g. name@example.com'],
            ['Subject','text','Optional'],
            ['Message','textarea','Optional']],
    wifi: [['Wi-Fi name *','text','Network name (SSID)'],
           ['Password','text','Wi-Fi password'],
           ['Password type','select','WPA|WEP|nopass'],
           ['Hidden network','checkbox','']],
    location: [['Place name','text','e.g. Gateway of India'],
               ['Address','textarea','Street, area, city'],
               ['Latitude','text','Optional, e.g. 19.0760'],
               ['Longitude','text','Optional, e.g. 72.8777'],
               ['Note','text','Optional']],
    route: [['Travel mode','select','driving|walking|two-wheeler|transit|bicycling'],
            ['Start place *','text','e.g. Bandra Station, Mumbai'],
            ['Stop 1','text','Optional'],['Stop 2','text','Optional'],['Stop 3','text','Optional'],
            ['Stop 4','text','Optional'],['Stop 5','text','Optional'],['Stop 6','text','Optional'],
            ['Stop 7','text','Optional'],['Stop 8','text','Optional'],['Stop 9','text','Optional'],
            ['Stop 10','text','Optional'],['Stop 11','text','Optional'],['Stop 12','text','Optional'],
            ['Stop 13','text','Optional'],['Stop 14','text','Optional'],['Stop 15','text','Optional'],
            ['Stop 16','text','Optional'],['Stop 17','text','Optional'],['Stop 18','text','Optional'],
            ['Final place *','text','e.g. Gateway of India, Mumbai']],
    event: [['Event name *','text','e.g. Family function'],
            ['Date *','date',''],
            ['Start time *','time',''],
            ['End time','time',''],
            ['Place','text','Optional'],
            ['Details','textarea','Optional']],
    upi: [['UPI ID *','text','e.g. name@okhdfcbank'],
          ['Payee name *','text','Name that receives money'],
          ['Amount (Rs)','text','Optional, e.g. 250'],
          ['Note','text','Optional']],
    social: [['Platform','select','Instagram|Facebook|YouTube|X|LinkedIn'],
             ['Username or profile link *','text','e.g. your.name']],
    barcode: [['Code text or number *','text','e.g. JSPPMM-MER-0002'],
              ['Barcode format','select','CODE-128|EAN-13|EAN-8|UPC-A|CODE-39|ITF']]
  };

  function v(values, i) {
    return values && i < values.length && values[i] != null
      ? String(values[i]).trim() : '';
  }
  function digits(s) { return String(s).replace(/[^0-9]/g, ''); }
  function enc(s) { return encodeURIComponent(s); }
  function dec(s) { try { return decodeURIComponent(String(s).replace(/\+/g, '%20')); } catch (e) { return s; } }
  function emailOk(a) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a); }
  function phoneClean(raw) { return (raw.trim().startsWith('+') ? '+' : '') + digits(raw); }
  function ok(c) { return { ok: true, content: c, error: null }; }
  function err(e) { return { ok: false, content: null, error: e }; }
  function wifiEsc(s) { return s.replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/:/g,'\\:').replace(/"/g,'\\"'); }
  function vcardEsc(s) { return s.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;'); }
  function vcardUnesc(s) { return s.replace(/\\n/g,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\'); }
  function fold(line) {
    if (line.length <= 75) return line;
    var sb = line.substring(0, 75), i = 75;
    while (i < line.length) {
      var end = Math.min(line.length, i + 74);
      sb += '\n ' + line.substring(i, end); i = end;
    }
    return sb;
  }
  function timeDigits(s) {
    if (!s || !s.trim()) return null;
    var t = s.trim().toUpperCase();
    var pm = t.endsWith('PM'), am = t.endsWith('AM');
    t = t.replace('AM','').replace('PM','').trim();
    var p = t.split(':'), h, m;
    if (p.length === 2) { h = parseInt(p[0],10); m = parseInt(p[1],10); }
    else if (t.length === 4 && digits(t) === t) {
      h = parseInt(t.substring(0,2),10); m = parseInt(t.substring(2),10);
    } else return null;
    if (isNaN(h) || isNaN(m)) return null;
    if (pm && h < 12) h += 12;
    if (am && h === 12) h = 0;
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return (h < 10 ? '0' : '') + h + (m < 10 ? '0' : '') + m;
  }

  function routePlaceError(place) {
    var p = String(place).split(',');
    if (p.length === 2) {
      if (/^-?\d+(\.\d+)?$/.test(p[0].trim())
          && /^-?\d+(\.\d+)?$/.test(p[1].trim())) {
        var la = parseFloat(p[0].trim()), lo = parseFloat(p[1].trim());
        if (la < -90 || la > 90 || lo < -180 || lo > 180)
          return 'Those map numbers look wrong. Latitude is -90 to 90, '
            + 'longitude is -180 to 180. Example: 19.0760,72.8777';
      }
    }
    return null;
  }
  function routeModeLabel(mode) {
    var map = { walking:'Walking', 'two-wheeler':'Two-wheeler',
      transit:'Bus / Train', bicycling:'Bicycling' };
    return map[String(mode || '').toLowerCase()] || 'Driving';
  }


  function routeMode(mode) {
    var m = String(mode || '').trim().toLowerCase();
    return ['driving','walking','two-wheeler','transit','bicycling']
      .indexOf(m) >= 0 ? m : 'driving';
  }
  function normalizeRouteValues(values) {
    var out = [], i;
    for (i = 0; i < 21; i++) out[i] = '';
    if (!values) return out;
    if (values.length <= 12) {
      out[0] = v(values,0); out[1] = v(values,1);
      for (i = 2; i <= 10; i++) out[i] = v(values,i);
      out[20] = v(values,11);
    } else {
      for (i = 0; i < Math.min(21, values.length); i++) out[i] = v(values,i);
    }
    return out;
  }
  function routePlacesFromValues(values) {
    var vals = normalizeRouteValues(values), places = [], i;
    if (vals[1]) places.push(vals[1]);
    for (i = 2; i <= 19; i++) if (vals[i]) places.push(vals[i]);
    if (vals[20]) places.push(vals[20]);
    return places;
  }
  function googleRouteUrl(places, mode) {
    if (!places || places.length < 2) return '';
    var url = 'https://www.google.com/maps/dir/?api=1&origin='
      + enc(places[0]) + '&destination=' + enc(places[places.length - 1]);
    if (places.length > 2)
      url += '&waypoints=' + places.slice(1, -1).map(enc).join('|');
    return url + '&travelmode=' + routeMode(mode);
  }
  function dastavejRouteUrl(places, mode) {
    return DASTAVEJ_ROUTE_BASE + enc(routeMode(mode)) + '/'
      + places.map(enc).join('/');
  }
  function routeLegUrls(places, mode) {
    var legs = [], start = 0, end;
    if (!places || places.length < 2) return legs;
    while (true) {
      end = Math.min(places.length, start + 11);
      legs.push(googleRouteUrl(places.slice(start, end), mode));
      if (end >= places.length) break;
      start = end - 1;
    }
    return legs;
  }
  function routePlaces(scan) {
    var places = [];
    if (!scan) return places;
    if (scan.routeStart) places.push(scan.routeStart);
    (scan.routeStops || []).forEach(function (st) { places.push(st); });
    if (scan.routeFinal) places.push(scan.routeFinal);
    return places;
  }
  function fillRouteDetails(s) {
    var places = routePlaces(s);
    if (s.routeStart) s.details['Start'] = s.routeStart;
    s.routeStops.forEach(function (st, i) {
      s.details['Stop ' + (i + 1)] = st;
    });
    if (s.routeFinal) s.details['Final place'] = s.routeFinal;
    s.details['Places'] = places.length + ' places in this route';
    s.details['Travel mode'] = routeModeLabel(s.routeMode);
    s.routeLegs = routeLegUrls(places, s.routeMode);
    if (s.routeLegs.length > 1)
      s.details['Navigation'] = 'Open Leg 1, then Leg 2. The joining '
        + 'place repeats, so no place is dropped.';
    s.geoQuery = s.routeFinal;
  }

  /* Build the exact QR content for a kind, or a plain-words error.
   * Identical rules to Android QrGen.build. */
  function build(type, values) {
    switch (type) {
      case 'contact': {
        var name=v(values,0), mobile=v(values,1), second=v(values,2),
            email=v(values,3), org=v(values,4), title=v(values,5),
            address=v(values,6), city=v(values,7), pin=v(values,8),
            website=v(values,9), note=v(values,10), photo=v(values,11);
        if (!name) return err('Type the full name first. It is needed.');
        if (!mobile && !second && !email)
          return err('Add a mobile number or an email, so the contact is useful.');
        if (mobile && digits(mobile).length < 5)
          return err('That mobile number looks wrong. Check the digits.');
        if (second && digits(second).length < 5)
          return err('That second number looks wrong. Check the digits.');
        if (email && !emailOk(email))
          return err('That email address looks wrong. Example: name@example.com');
        if (website && !/^https?:\/\//i.test(website)) website = 'https://' + website;
        var sb = 'BEGIN:VCARD\nVERSION:3.0\n';
        sb += 'FN:' + vcardEsc(name) + '\n';
        var parts = name.split(/\s+/);
        var family = parts[parts.length - 1];
        var given = parts.length > 1
          ? name.substring(0, name.length - family.length).trim() : '';
        sb += 'N:' + vcardEsc(family) + ';' + vcardEsc(given) + ';;;\n';
        if (org) sb += 'ORG:' + vcardEsc(org) + '\n';
        if (title) sb += 'TITLE:' + vcardEsc(title) + '\n';
        if (mobile) sb += 'TEL;TYPE=CELL:' + phoneClean(mobile) + '\n';
        if (second) sb += 'TEL;TYPE=WORK:' + phoneClean(second) + '\n';
        if (email) sb += 'EMAIL;TYPE=INTERNET:' + email + '\n';
        if (address || city || pin)
          sb += 'ADR;TYPE=HOME:;;' + vcardEsc(address) + ';' + vcardEsc(city)
              + ';;' + vcardEsc(pin) + ';\n';
        if (website) sb += 'URL:' + website + '\n';
        if (note) sb += 'NOTE:' + vcardEsc(note) + '\n';
        if (photo) sb += fold('PHOTO;ENCODING=b;TYPE=JPEG:' + photo) + '\n';
        sb += 'END:VCARD';
        if (sb.length > MAX_CONTENT)
          return err(photo
            ? 'The photo makes this QR too dense to scan reliably. Remove the photo, or shorten the details, and it will work.'
            : 'These details are too long for one QR code. Please shorten them.');
        return ok(sb);
      }
      case 'text': {
        var t=v(values,0), msg=v(values,1);
        if (!msg && !t) return err('Type your message first. It is needed.');
        if (!t) return ok(msg);
        if (!msg) return ok(t);
        return ok(t + '\n\n' + msg);
      }
      case 'link': {
        var url=v(values,0);
        if (!url) return err('Type the website address first. It is needed.');
        if (url.indexOf(' ') >= 0)
          return err('Website address cannot have spaces. Check it and try again.');
        if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
        var host = url.replace(/^https?:\/\//i,'').split(/[/?#]/)[0];
        if (host.indexOf('.') < 0 || host.startsWith('.') || host.endsWith('.'))
          return err('That website address looks incomplete. Example: example.com');
        return ok(url);
      }
      case 'whatsapp': {
        var num=digits(v(values,0));
        if (!num) return err('Type the WhatsApp number first. It is needed.');
        if (num.length < 7 || num.length > 15)
          return err('That number looks wrong. Type the full number with country code, like 91 xxxxx xxxxx.');
        var wmsg=v(values,1);
        return ok('https://wa.me/' + num + (wmsg ? '?text=' + enc(wmsg) : ''));
      }
      case 'phone': {
        var raw=v(values,0), pnum=digits(raw);
        if (!pnum) return err('Type the phone number first. It is needed.');
        if (pnum.length < 5 || pnum.length > 15)
          return err('That phone number looks wrong. Check the digits and try again.');
        return ok('tel:' + (raw.startsWith('+') ? '+' : '') + pnum);
      }
      case 'sms': {
        var sraw=v(values,0), smsg=v(values,1), snum=digits(sraw);
        if (!snum) return err('Type the mobile number first. It is needed.');
        if (snum.length < 5 || snum.length > 15)
          return err('That mobile number looks wrong. Check the digits.');
        return ok('SMSTO:' + (sraw.startsWith('+') ? '+' : '') + snum
          + (smsg ? ':' + smsg : ''));
      }
      case 'email': {
        var addr=v(values,0);
        if (!addr) return err('Type the email address first. It is needed.');
        if (!emailOk(addr))
          return err('That email address looks wrong. Example: name@example.com');
        var subject=v(values,1), body=v(values,2), q=[];
        if (subject) q.push('subject=' + enc(subject));
        if (body) q.push('body=' + enc(body));
        return ok('mailto:' + addr + (q.length ? '?' + q.join('&') : ''));
      }
      case 'wifi': {
        var ssid=v(values,0), pass=v(values,1), sec=v(values,2), hidden=v(values,3);
        if (!ssid) return err('Type the Wi-Fi name first. It is needed.');
        if (!sec) sec = 'WPA';
        if (['WPA','WEP','nopass'].indexOf(sec) < 0) sec = 'WPA';
        if (sec !== 'nopass' && !pass)
          return err('Type the Wi-Fi password, or choose No password.');
        return ok('WIFI:T:' + sec + ';S:' + wifiEsc(ssid) + ';'
          + (sec === 'nopass' ? '' : 'P:' + wifiEsc(pass) + ';')
          + (hidden === '1' ? 'H:true;' : '') + ';');
      }
      case 'location': {
        var place=v(values,0), addr2=v(values,1), lat=v(values,2),
            lng=v(values,3), lnote=v(values,4);
        if (!place && !addr2 && !lat)
          return err('Type the place name or address first. It is needed.');
        if (lat || lng) {
          var la=parseFloat(lat), lo=parseFloat(lng);
          if (isNaN(la) || isNaN(lo))
            return err('Latitude and longitude should be numbers, like 19.0760 and 72.8777. Or leave both empty and use the address.');
          if (la < -90 || la > 90 || lo < -180 || lo > 180)
            return err('Those map numbers look wrong. Latitude is -90 to 90, longitude is -180 to 180.');
          var qq = place || addr2;
          return ok('geo:' + lat + ',' + lng
            + (qq ? '?q=' + enc(qq + (lnote ? ' (' + lnote + ')' : '')) : ''));
        }
        var query = (place + ' ' + addr2).trim();
        return ok('https://maps.google.com/?q='
          + enc(query + (lnote ? ' (' + lnote + ')' : '')));
      }
      case 'route': {
        var rmode = routeMode(v(values,0));
        var rvals = normalizeRouteValues(values);
        if (!rvals[1]) return err('Type the start place first. It is needed.');
        if (!rvals[20]) return err('Type the final place. It is needed.');
        var rplaces = routePlacesFromValues(rvals);
        if (rplaces.length > ROUTE_MAX_PLACES)
          return err('Route Map holds up to 20 places in one QR code.');
        var rbad = null;
        rplaces.forEach(function (pl) {
          if (!rbad) rbad = routePlaceError(pl);
        });
        if (rbad) return err(rbad);
        var rurl = rplaces.length <= 11
          ? googleRouteUrl(rplaces, rmode)
          : dastavejRouteUrl(rplaces, rmode);
        if (rurl.length > MAX_CONTENT)
          return err('These places are too long for one QR code. Please shorten the addresses.');
        return ok(rurl);
      }
      case 'event': {
        var etitle=v(values,0), date=v(values,1), start=v(values,2),
            end=v(values,3), eplace=v(values,4), desc=v(values,5);
        if (!etitle) return err('Type the event name first. It is needed.');
        var d = date.replace(/[^0-9]/g,'');
        if (d.length !== 8) return err('Type the date like 2027-01-15 (year-month-day).');
        var mo=parseInt(d.substring(4,6),10), dy=parseInt(d.substring(6,8),10);
        if (mo < 1 || mo > 12 || dy < 1 || dy > 31)
          return err('That date looks wrong. Type it like 2027-01-15.');
        var st=timeDigits(start), en=timeDigits(end);
        if (!st) return err('Type the start time like 10:00 or 18:30 (24-hour).');
        if (end && !en) return err('Type the end time like 12:00 or 20:30 (24-hour).');
        var hash = 0, hs = etitle + eplace;
        for (var i=0;i<hs.length;i++) hash = (hash*31 + hs.charCodeAt(i)) | 0;
        var esb = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Dastavej//QR//EN\nBEGIN:VEVENT\n';
        esb += 'UID:' + d + st + '-' + Math.abs(hash) + '@dastavej\n';
        esb += 'DTSTAMP:' + d + 'T' + st + '00\n';
        esb += 'SUMMARY:' + vcardEsc(etitle) + '\n';
        esb += 'DTSTART:' + d + 'T' + st + '00\n';
        if (en) esb += 'DTEND:' + d + 'T' + en + '00\n';
        if (eplace) esb += 'LOCATION:' + vcardEsc(eplace) + '\n';
        if (desc) esb += 'DESCRIPTION:' + vcardEsc(desc) + '\n';
        esb += 'END:VEVENT\nEND:VCALENDAR';
        return ok(esb);
      }
      case 'upi': {
        var pa=v(values,0), pname=v(values,1), amount=v(values,2), unote=v(values,3);
        if (!pa) return err('Type the UPI ID first. Example: name@okhdfcbank');
        if (!/^[A-Za-z0-9._-]{2,}@[A-Za-z][A-Za-z0-9._-]*$/.test(pa))
          return err('That UPI ID looks wrong. Example: name@okhdfcbank');
        if (!pname) return err('Type the name that should receive the money. It is needed.');
        var usb = 'upi://pay?pa=' + enc(pa).replace('%40','@') + '&pn=' + enc(pname);
        if (amount) {
          var amt = parseFloat(amount.replace(/,/g,''));
          if (isNaN(amt)) return err('Amount should be numbers only, like 250 or 250.50');
          if (amt <= 0) return err('Amount should be more than zero.');
          usb += '&am=' + amt.toFixed(2);
        }
        usb += '&cu=INR';
        if (unote) usb += '&tn=' + enc(unote);
        return ok(usb);
      }
      case 'social': {
        var platform=v(values,0) || 'Instagram', user=v(values,1);
        if (!user) return err('Type your username or profile link first. It is needed.');
        if (/^https?:\/\//i.test(user)) return ok(user);
        var handle = user.replace(/^@/,'').trim();
        if (handle.indexOf(' ') >= 0 || handle.indexOf('/') >= 0)
          return err('Type only the username, without spaces. Example: your.name');
        var bases = { Facebook:'https://www.facebook.com/',
          YouTube:'https://www.youtube.com/@', X:'https://x.com/',
          LinkedIn:'https://www.linkedin.com/in/' };
        return ok((bases[platform] || 'https://www.instagram.com/') + handle);
      }
      case 'barcode': {
        var text=v(values,0), format=v(values,1) || 'CODE-128';
        if (!text) return err('Type the product code or number first. It is needed.');
        if (format === 'EAN-13' && (digits(text) !== text || text.length !== 13))
          return err('EAN-13 needs exactly 13 digits.');
        if (format === 'EAN-8' && (digits(text) !== text || text.length !== 8))
          return err('EAN-8 needs exactly 8 digits.');
        if (format === 'UPC-A' && (digits(text) !== text || text.length !== 12))
          return err('UPC-A needs exactly 12 digits.');
        if (format === 'ITF' && (digits(text) !== text || text.length % 2 !== 0))
          return err('ITF needs an even number of digits, like 123456.');
        if (format === 'CODE-39' && !/^[A-Z0-9 .$\/+%-]+$/.test(text))
          return err('CODE-39 allows capital letters, numbers and - . $ / + % space.');
        return ok(text);
      }
      default: return err('Choose what kind of QR code to make.');
    }
  }

  function label(type, content) {
    var name = type, i;
    for (i = 0; i < TYPES.length; i++)
      if (TYPES[i] === type) name = TYPE_LABELS[i];
    var first = content ? content.split('\n')[0] : '';
    if (type === 'contact') {
      content.split('\n').forEach(function (line) {
        if (line.startsWith('FN:')) first = line.substring(3);
      });
    } else if (type === 'route') {
      var rinfo = parseScan('QR_CODE', content || '');
      if (rinfo.routeStart && rinfo.routeFinal)
        first = rinfo.routeStart + ' \u2192 ' + rinfo.routeFinal;
    } else if (type === 'event') {
      content.split('\n').forEach(function (line) {
        if (line.startsWith('SUMMARY:')) first = line.substring(8);
      });
    }
    if (first.length > 42) first = first.substring(0, 42) + '…';
    return name + ' • ' + first;
  }

  function formatName(format) {
    var map = { QR_CODE:'QR Code', CODE_128:'Code 128 barcode',
      CODE_39:'Code 39 barcode', EAN_13:'EAN-13 barcode',
      EAN_8:'EAN-8 barcode', UPC_A:'UPC-A barcode', UPC_E:'UPC-E barcode',
      ITF:'ITF barcode', DATA_MATRIX:'Data Matrix code',
      PDF_417:'PDF417 code', AZTEC:'Aztec code' };
    if (!format) return 'Code';
    return map[format] || format.replace(/_/g,' ') + ' code';
  }

  function queryParams(url) {
    var out = {}, qi = url.indexOf('?');
    if (qi < 0) return out;
    url.substring(qi + 1).split('&').forEach(function (pair) {
      var eq = pair.indexOf('=');
      if (eq > 0) out[pair.substring(0, eq)] = dec(pair.substring(eq + 1));
    });
    return out;
  }
  function wifiFields(s) {
    var out = {}, cur = '', parts = [], i, c;
    for (i = 0; i < s.length; i++) {
      c = s[i];
      if (c === '\\' && i + 1 < s.length) cur += s[++i];
      else if (c === ';') { parts.push(cur); cur = ''; }
      else cur += c;
    }
    if (cur) parts.push(cur);
    parts.forEach(function (p) {
      var colon = p.indexOf(':');
      if (colon > 0) out[p.substring(0, colon)] = p.substring(colon + 1);
    });
    return out;
  }
  function prettyDateTime(val) {
    var d = String(val).replace(/[^0-9]/g,'');
    if (d.length < 8) return val;
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var mo = parseInt(d.substring(4,6),10);
    var out = parseInt(d.substring(6,8),10) + ' '
      + (mo >= 1 && mo <= 12 ? months[mo-1] : '') + ' ' + d.substring(0,4);
    if (d.length >= 12) out += ', ' + d.substring(8,10) + ':' + d.substring(10,12);
    return out;
  }

  /* Parse scanned content into plain details + action targets.
   * Same kinds/headings as Android QrGen.parseScan. */
  function parseScan(format, text) {
    var s = { kind:'text', heading:'', details:{}, phone:'', email:'',
      url:'', geoQuery:'', whatsapp:'', smsNumber:'', smsBody:'',
      name:'', secondPhone:'', company:'', jobTitle:'', address:'',
      website:'', note:'', photoB64:'', subject:'', body:'',
      wifiSsid:'', wifiPassword:'', wifiSec:'', coords:'',
      eventTitle:'', eventPlace:'', eventDesc:'', eventStartRaw:'',
      eventEndRaw:'', upiId:'', rawText:'', routeStart:'', routeFinal:'',
      routeMode:'', routeStops:[], routeLegs:[], format: format || '' };
    var t = text == null ? '' : String(text).trim();
    s.rawText = t;
    var low = t.toLowerCase();
    if (low.startsWith('begin:vcard')) {
      s.kind = 'contact'; s.heading = 'Phone Contact';
      t.replace(/\r?\n[ \t]/g,'').split(/\r?\n/).forEach(function (line) {
        var colon = line.indexOf(':'); if (colon < 0) return;
        var key = line.substring(0, colon).toUpperCase();
        var val = vcardUnesc(line.substring(colon + 1).trim());
        if (key.startsWith('FN')) { s.details['Name'] = val; s.name = val; }
        else if (key.startsWith('ORG')) { s.details['Company'] = val; s.company = val; }
        else if (key.startsWith('TITLE')) { s.details['Job title'] = val; s.jobTitle = val; }
        else if (key.startsWith('TEL')) {
          if (!s.phone) { s.details['Mobile'] = val; s.phone = val; }
          else if (!s.secondPhone) { s.details['Second phone'] = val; s.secondPhone = val; }
        }
        else if (key.startsWith('EMAIL')) { s.details['Email'] = val; s.email = val; }
        else if (key.startsWith('ADR')) {
          var p = val.split(';'), parts = [];
          for (var i = 2; i < p.length; i++)
            if (p[i].trim()) parts.push(p[i].trim());
          if (parts.length) { s.address = parts.join(', '); s.details['Address'] = s.address; }
        }
        else if (key.startsWith('URL')) { s.details['Website'] = val; s.url = val; s.website = val; }
        else if (key.startsWith('NOTE')) { s.details['Note'] = val; s.note = val; }
        else if (key.startsWith('PHOTO')) {
          s.photoB64 = val.replace(/\s/g,'');
          s.details['Photo'] = 'Photo included in the contact';
        }
      });
      return s;
    }
    if (low.startsWith('mecard:')) {
      s.kind = 'contact'; s.heading = 'Phone Contact';
      t.substring(7).split(';').forEach(function (part) {
        var colon = part.indexOf(':'); if (colon < 0) return;
        var key = part.substring(0, colon).trim().toUpperCase();
        var val = part.substring(colon + 1).trim();
        if (key === 'N') { s.name = val.replace(/,/g,' ').trim(); s.details['Name'] = s.name; }
        else if (key === 'TEL') {
          if (!s.phone) { s.phone = val; s.details['Mobile'] = val; }
          else if (!s.secondPhone) { s.secondPhone = val; s.details['Second phone'] = val; }
        }
        else if (key === 'EMAIL') { s.email = val; s.details['Email'] = val; }
        else if (key === 'ORG') { s.company = val; s.details['Company'] = val; }
        else if (key === 'ADR') { s.address = val.replace(/,/g,', '); s.details['Address'] = s.address; }
        else if (key === 'URL') { s.website = val; s.url = val; s.details['Website'] = val; }
        else if (key === 'NOTE') { s.note = val; s.details['Note'] = val; }
      });
      return s;
    }
    if (low.startsWith('wifi:')) {
      s.kind = 'wifi'; s.heading = 'Wi-Fi Network';
      var f = wifiFields(t.substring(5));
      if (f.S) { s.wifiSsid = f.S; s.details['Wi-Fi name'] = f.S; }
      if (f.T) { s.wifiSec = f.T;
        s.details['Password type'] = f.T === 'nopass' ? 'No password' : f.T; }
      if (f.P) { s.wifiPassword = f.P; s.details['Password'] = f.P; }
      if ((f.H || '').toLowerCase() === 'true') s.details['Hidden network'] = 'Yes';
      return s;
    }
    if (low.startsWith('geo:')) {
      s.kind = 'location'; s.heading = 'Location / Map';
      var rest = t.substring(4);
      s.coords = rest.split('?')[0];
      s.details['Map position'] = s.coords;
      var qi = rest.indexOf('q=');
      if (qi >= 0) {
        var q = dec(rest.substring(qi + 2).split('&')[0]);
        s.details['Place'] = q; s.geoQuery = q;
      } else s.geoQuery = s.coords;
      return s;
    }
    if (low.indexOf('begin:vevent') >= 0) {
      s.kind = 'event'; s.heading = 'Calendar Event';
      t.split(/\r?\n/).forEach(function (line) {
        var colon = line.indexOf(':'); if (colon < 0) return;
        var key = line.substring(0, colon).toUpperCase();
        var val = vcardUnesc(line.substring(colon + 1).trim());
        if (key.startsWith('SUMMARY')) { s.eventTitle = val; s.details['Event'] = val; }
        else if (key.startsWith('DTSTART')) { s.eventStartRaw = val; s.details['Starts'] = prettyDateTime(val); }
        else if (key.startsWith('DTEND')) { s.eventEndRaw = val; s.details['Ends'] = prettyDateTime(val); }
        else if (key.startsWith('LOCATION')) { s.eventPlace = val; s.details['Place'] = val; s.geoQuery = val; }
        else if (key.startsWith('DESCRIPTION')) { s.eventDesc = val; s.details['Details'] = val; }
      });
      return s;
    }
    if (low.startsWith('upi://pay')) {
      s.kind = 'upi'; s.heading = 'UPI Payment';
      var uq = queryParams(t);
      if (uq.pn) s.details['Pay to'] = uq.pn;
      if (uq.pa) { s.upiId = uq.pa; s.details['UPI ID'] = uq.pa; }
      if (uq.am) s.details['Amount'] = 'Rs ' + uq.am;
      if (uq.tn) s.details['Note'] = uq.tn;
      s.url = t;
      return s;
    }
    if (low.startsWith('mailto:')) {
      s.kind = 'email'; s.heading = 'Email';
      s.email = dec(t.substring(7).split('?')[0]);
      s.details['Email'] = s.email;
      var eq2 = queryParams(t);
      if (eq2.subject) { s.subject = eq2.subject; s.details['Subject'] = eq2.subject; }
      if (eq2.body) { s.body = eq2.body; s.details['Message'] = eq2.body; }
      return s;
    }
    if (low.startsWith('tel:')) {
      s.kind = 'phone'; s.heading = 'Phone Number';
      s.phone = t.substring(4); s.details['Number'] = s.phone;
      return s;
    }
    if (low.startsWith('smsto:') || low.startsWith('sms:')) {
      s.kind = 'sms'; s.heading = 'SMS Message';
      var srest = t.substring(t.indexOf(':') + 1);
      var scolon = srest.indexOf(':');
      s.smsNumber = scolon >= 0 ? srest.substring(0, scolon) : srest;
      s.smsBody = scolon >= 0 ? srest.substring(scolon + 1) : '';
      var sq = queryParams(t);
      if (sq.body) s.smsBody = sq.body;
      s.details['Number'] = s.smsNumber;
      if (s.smsBody) s.details['Message'] = s.smsBody;
      s.phone = s.smsNumber;
      return s;
    }
    if (low.indexOf('wa.me/') >= 0 || low.indexOf('api.whatsapp.com') >= 0) {
      s.kind = 'whatsapp'; s.heading = 'WhatsApp'; s.url = t;
      var num = t.replace(/.*wa\.me\//i,'').split(/[?/]/)[0];
      s.whatsapp = digits(num);
      if (s.whatsapp) s.details['WhatsApp number'] = s.whatsapp;
      var wq = queryParams(t);
      if (wq.text) s.details['Message'] = wq.text;
      return s;
    }
    if (low.startsWith('http://') || low.startsWith('https://')) {
      s.kind = 'link'; s.heading = 'Website Link'; s.url = t;
      s.details['Link'] = t;
      if (/instagram\.com|facebook\.com|youtube\.com|youtu\.be|x\.com\/|twitter\.com|linkedin\.com/.test(low)) {
        s.kind = 'social'; s.heading = 'Social Profile';
      }
      if (low.indexOf('tinwalashabbir19-ctrl.github.io/dastavej/pc/#route=') >= 0
          || low.indexOf('/dastavej/pc/#route=') >= 0) {
        s.kind = 'route'; s.heading = 'Route Map'; s.details = {};
        var payload = t.substring(t.indexOf('#route=') + 7);
        var parts = payload.split('/');
        var dplaces = [];
        if (parts.length >= 3) {
          s.routeMode = routeMode(dec(parts[0]));
          parts.slice(1).forEach(function (part) {
            var place = dec(part).trim();
            if (place) dplaces.push(place);
          });
        }
        if (dplaces.length > ROUTE_MAX_PLACES)
          dplaces = dplaces.slice(0, ROUTE_MAX_PLACES);
        if (dplaces.length >= 2) {
          s.routeStart = dplaces[0];
          s.routeFinal = dplaces[dplaces.length - 1];
          s.routeStops = dplaces.slice(1, -1);
        } else s.routeMode = 'driving';
        fillRouteDetails(s);
        return s;
      }
      if (low.indexOf('google.com/maps/dir') >= 0
          || low.indexOf('maps.google.com/maps/dir') >= 0) {
        var dq = queryParams(t);
        s.kind = 'route'; s.heading = 'Route Map'; s.details = {};
        s.routeStart = dq.origin || '';
        s.routeFinal = dq.destination || '';
        s.routeMode = dq.travelmode || 'driving';
        if (dq.waypoints)
          dq.waypoints.split('|').forEach(function (st) {
            if (st.trim()) s.routeStops.push(st.trim());
          });
        if (!s.routeStart && !s.routeFinal) {
          var di = low.indexOf('/maps/dir/');
          if (di >= 0) {
            var places = [];
            t.substring(di + 10).split(/[?#]/)[0].split('/')
              .forEach(function (seg) {
                if (seg.trim()) places.push(dec(seg.replace(/\+/g,' ')));
              });
            if (places.length >= 2) {
              s.routeStart = places[0];
              s.routeFinal = places[places.length - 1];
              s.routeStops = places.slice(1, -1);
            }
          }
        }
        fillRouteDetails(s);
        return s;
      }
      if (/maps\.google|google\.com\/maps|maps\.app\.goo/.test(low)) {
        s.kind = 'location'; s.heading = 'Location / Map';
        var mq = queryParams(t);
        s.geoQuery = mq.q || t;
        s.details = { 'Place': s.geoQuery };
      }
      return s;
    }
    if (format && format !== 'QR_CODE') {
      s.kind = 'barcode'; s.heading = formatName(format);
      s.details['Code'] = t;
      return s;
    }
    s.kind = 'text'; s.heading = 'Text Message';
    s.details['Text'] = t;
    return s;
  }

  /* Relevant action tabs for a scan result, primary first.
   * Each: {id, label}. PC app wires ids to browser actions. */
  function scanActions(s) {
    var a = [];
    function add(id, label2) { a.push({ id: id, label: label2 }); }
    switch (s.kind) {
      case 'contact':
        add('addContact', 'Add to Contacts');
        if (s.phone) { add('call', 'Call'); add('whatsappNum', 'WhatsApp'); }
        if (s.email) add('sendEmail', 'Send Email');
        if (s.website) add('openLink', 'Open Website');
        break;
      case 'link': case 'social':
        add('openLink', 'Open Link'); add('copy', 'Copy Link'); add('share', 'Share');
        break;
      case 'whatsapp':
        add('openLink', 'Open WhatsApp Chat');
        if (s.whatsapp) { add('callWhats', 'Call'); add('copyNum', 'Copy Number'); }
        break;
      case 'phone':
        add('call', 'Call Now'); add('addContact', 'Add to Contacts');
        add('sendSms', 'Send SMS'); add('copyNum', 'Copy Number');
        break;
      case 'sms':
        add('sendSms', 'Send SMS'); add('call', 'Call'); add('copy', 'Copy');
        break;
      case 'email':
        add('sendEmail', 'Send Email'); add('copyEmail', 'Copy Address');
        break;
      case 'wifi':
        if (s.wifiPassword) add('copyPassword', 'Copy Password');
        add('share', 'Share Details'); add('copy', 'Copy');
        break;
      case 'location':
        add('openMaps', 'Open in Maps'); add('copyGeo', 'Copy Place');
        add('share', 'Share');
        break;
      case 'route': {
        var rcount = routePlaces(s).length;
        if (rcount > 11 && s.routeLegs && s.routeLegs.length > 1) {
          var legStart = 1;
          s.routeLegs.forEach(function (leg, i) {
            var legEnd = Math.min(rcount, legStart + 10);
            add('openRouteLeg' + (i + 1), 'Open Leg ' + (i + 1)
              + ' in Maps (Places ' + legStart + '-' + legEnd + ')');
            legStart = legEnd;
          });
        } else add('openRoute', 'Open Route in Maps');
        add('copy', 'Copy Route Link'); add('share', 'Share');
        break;
      }
      case 'event':
        add('addCalendar', 'Add to Calendar');
        if (s.eventPlace) add('openMaps', 'Open Place in Maps');
        add('copy', 'Copy Details');
        break;
      case 'upi':
        add('copyUpi', 'Copy UPI ID'); add('share', 'Share');
        break;
      case 'barcode':
        add('copy', 'Copy Code'); add('searchWeb', 'Search Web for Code');
        break;
      default:
        add('copy', 'Copy'); add('share', 'Share');
    }
    return a;
  }

  /* ---- history: SAME serialization as Android QrGen ----
   * one entry per line: type|color|logo|when|base64(content)|base64(values \u0001-joined) */
  function b64encode(str) {
    if (typeof Buffer !== 'undefined')
      return Buffer.from(str, 'utf8').toString('base64');
    return btoa(unescape(encodeURIComponent(str)));
  }
  function b64decode(b64) {
    if (typeof Buffer !== 'undefined')
      return Buffer.from(b64, 'base64').toString('utf8');
    return decodeURIComponent(escape(atob(b64)));
  }
  function serializeHistory(entries) {
    return entries.map(function (e) {
      return [e.type, e.color, e.logo ? 1 : 0, e.when,
        b64encode(e.content),
        b64encode((e.values || []).join('\u0001'))].join('|');
    }).join('\n');
  }
  function parseHistory(stored) {
    var out = [];
    if (!stored) return out;
    stored.split('\n').forEach(function (line) {
      var p = line.split('|');
      if (p.length < 5) return;
      try {
        out.push({ type: p[0], color: parseInt(p[1],10),
          logo: p[2] === '1', when: parseInt(p[3],10),
          content: b64decode(p[4]),
          values: p.length > 5 && p[5] ? b64decode(p[5]).split('\u0001') : null });
      } catch (e) { /* skip bad line, same as Android */ }
    });
    return out;
  }
  function addHistory(entries, e, cap) {
    var out = [e];
    entries.forEach(function (old) {
      if (old.content !== e.content && out.length < cap) out.push(old);
    });
    return out;
  }

  /* Shared backup data file (inside the encrypted .dastavej zip):
   * dastavej-data.json - see PROVISIONS.md. */
  var BACKUP_DATA_NAME = 'dastavej-data.json';
  function makeBackupData(historySerialized, settings, appVersion) {
    return JSON.stringify({ format: 'dastavej-backup-data', version: 1,
      app: 'Dastavej QR Generator & PDF', appVersion: appVersion || '',
      exportedAt: new Date().toISOString(),
      qrGenHistory: historySerialized || '',
      settings: settings || {} }, null, 2);
  }
  function parseBackupData(json) {
    try {
      var o = JSON.parse(json);
      if (!o || o.format !== 'dastavej-backup-data') return null;
      return o;
    } catch (e) { return null; }
  }



  /* Route markers: S green, stops 1..18 own colours, F red. Same order
   * and colours as Android. Maps pins themselves are Google's. */
  var ROUTE_PIN_COLORS = ['#1B8A4B','#1565C0','#6A1B9A','#EF6C00',
    '#00838F','#AD1457','#4527A0','#2E7D32','#C62828','#283593',
    '#00695C','#8E24AA','#F4511E','#039BE5','#7CB342','#5E35B1',
    '#00ACC1','#D81B60','#3949AB','#D32F2F'];
  var ROUTE_PINS_NOTE = 'Markers S, 1, 2 ... F show the exact order. '
    + 'Inside Google Maps the pins are Google\'s own; follow S to F '
    + 'in this order.';
  function routeMarkers(places) {
    var total = places.length;
    return places.map(function (place, i) {
      var label = i === 0 ? 'S' : (i === total - 1 ? 'F' : String(i));
      var role = i === 0 ? 'Start'
        : (i === total - 1 ? 'Final place' : 'Stop ' + i);
      var color = i === 0 ? ROUTE_PIN_COLORS[0]
        : (i === total - 1 ? ROUTE_PIN_COLORS[19]
          : ROUTE_PIN_COLORS[Math.min(18, i)]);
      return { label: label, role: role, color: color, place: place };
    });
  }

  /* Gallery-image decode ladder (same class fix as Android GalleryDecode):
   * raw RGBA transforms, pure and node-testable. decodeFn(data,w,h)
   * returns payload string or null (jsQR in browser/tests). */
  function imgScale(img, maxDim) {
    var w = img.width, h = img.height, m = Math.max(w, h);
    if (m <= maxDim) return img;
    var s = maxDim / m, nw = Math.max(1, Math.round(w * s)),
        nh = Math.max(1, Math.round(h * s));
    var out = new Uint8ClampedArray(nw * nh * 4);
    for (var y = 0; y < nh; y++) for (var x = 0; x < nw; x++) {
      var sx = Math.min(w - 1, Math.floor((x + 0.5) / s));
      var sy = Math.min(h - 1, Math.floor((y + 0.5) / s));
      var si = (sy * w + sx) * 4, di = (y * nw + x) * 4;
      out[di] = img.data[si]; out[di+1] = img.data[si+1];
      out[di+2] = img.data[si+2]; out[di+3] = 255;
    }
    return { data: out, width: nw, height: nh };
  }
  function imgRotate(img, deg) {
    var w = img.width, h = img.height;
    var nw = deg === 180 ? w : h, nh = deg === 180 ? h : w;
    var out = new Uint8ClampedArray(nw * nh * 4);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var dx, dy;
      if (deg === 90) { dx = h - 1 - y; dy = x; }
      else if (deg === 270) { dx = y; dy = w - 1 - x; }
      else { dx = w - 1 - x; dy = h - 1 - y; }
      var si = (y * w + x) * 4, di = (dy * nw + dx) * 4;
      out[di] = img.data[si]; out[di+1] = img.data[si+1];
      out[di+2] = img.data[si+2]; out[di+3] = 255;
    }
    return { data: out, width: nw, height: nh };
  }
  function imgCrop(img, fx, fy, fw, fh) {
    var w = img.width, h = img.height;
    var x0 = Math.floor(w * fx), y0 = Math.floor(h * fy);
    var cw = Math.max(1, Math.min(w - x0, Math.round(w * fw)));
    var ch = Math.max(1, Math.min(h - y0, Math.round(h * fh)));
    var out = new Uint8ClampedArray(cw * ch * 4);
    for (var y = 0; y < ch; y++) {
      var si = ((y0 + y) * w + x0) * 4;
      out.set(img.data.subarray(si, si + cw * 4), y * cw * 4);
    }
    return { data: out, width: cw, height: ch };
  }
  function imgContrast(img) {
    var d = img.data, lo = 255, hi = 0, i, l;
    var lum = new Float32Array(img.width * img.height);
    for (i = 0; i < lum.length; i++) {
      l = d[i*4] * 0.299 + d[i*4+1] * 0.587 + d[i*4+2] * 0.114;
      lum[i] = l; if (l < lo) lo = l; if (l > hi) hi = l;
    }
    var range = Math.max(1, hi - lo);
    var out = new Uint8ClampedArray(d.length);
    for (i = 0; i < lum.length; i++) {
      var v = Math.max(0, Math.min(255, (lum[i] - lo) * 255 / range));
      out[i*4] = v; out[i*4+1] = v; out[i*4+2] = v; out[i*4+3] = 255;
    }
    return { data: out, width: img.width, height: img.height };
  }
  function galleryDecode(img, decodeFn) {
    if (!img || img.width < 40 || img.height < 40) return null;
    function attempt(im) {
      if (im.width < 40 || im.height < 40) return null;
      try { return decodeFn(im.data, im.width, im.height) || null; }
      catch (e) { return null; }
    }
    var caps = [2400, 1600, 1024, 640], scaled = [], i, hit;
    for (i = 0; i < caps.length; i++) {
      scaled.push(imgScale(img, caps[i]));
      hit = attempt(scaled[i]); if (hit) return hit;
    }
    var base = scaled[1], small = scaled[2];
    var degs = [90, 270, 180];
    for (i = 0; i < degs.length; i++) {
      hit = attempt(imgRotate(base, degs[i])); if (hit) return hit;
    }
    hit = attempt(imgContrast(base)); if (hit) return hit;
    hit = attempt(imgContrast(small)); if (hit) return hit;
    var crops = [[0.125,0.125,0.75,0.75],[0.225,0.225,0.55,0.55],
      [0.325,0.325,0.35,0.35],[0,0,0.62,0.62],[0.38,0,0.62,0.62],
      [0,0.38,0.62,0.62],[0.38,0.38,0.62,0.62],[0.19,0,0.62,1],[0,0.19,1,0.62]];
    for (i = 0; i < crops.length; i++) {
      var c = crops[i];
      hit = attempt(imgCrop(base, c[0], c[1], c[2], c[3])); if (hit) return hit;
    }
    var cc = imgCrop(base, 0.125, 0.125, 0.75, 0.75);
    hit = attempt(imgRotate(cc, 90)); if (hit) return hit;
    hit = attempt(imgRotate(cc, 270)); if (hit) return hit;
    return null;
  }

  return { TYPES: TYPES, TYPE_LABELS: TYPE_LABELS, TYPE_DESCS: TYPE_DESCS,
    FIELDS: FIELDS, MAX_CONTENT: MAX_CONTENT, build: build, label: label,
    formatName: formatName, parseScan: parseScan, scanActions: scanActions,
    serializeHistory: serializeHistory, parseHistory: parseHistory,
    addHistory: addHistory, BACKUP_DATA_NAME: BACKUP_DATA_NAME,
    makeBackupData: makeBackupData, parseBackupData: parseBackupData, routeModeLabel: routeModeLabel,
    digits: digits, galleryDecode: galleryDecode,
    imgScale: imgScale, imgRotate: imgRotate, imgCrop: imgCrop,
    imgContrast: imgContrast, routeMarkers: routeMarkers,
    routePlacesFromValues: routePlacesFromValues,
    normalizeRouteValues: normalizeRouteValues,
    googleRouteUrl: googleRouteUrl, dastavejRouteUrl: dastavejRouteUrl,
    routeLegUrls: routeLegUrls, routePlaces: routePlaces,
    ROUTE_MAX_PLACES: ROUTE_MAX_PLACES,
    ROUTE_PINS_NOTE: ROUTE_PINS_NOTE };
});
