/* Dastavej Google Drive solo storage - pure logic, mirrors Android
 * DriveSync.java. Every user stores encrypted PDFs in THEIR OWN Google
 * Drive appDataFolder (scope drive.appdata only). No central server.
 * Encrypted format: [ivLength][iv][AES-256-GCM ciphertext+tag]. */
(function (root) {
  'use strict';
  var SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
  var API = 'https://www.googleapis.com/drive/v3';
  var UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
  var RESUMABLE_THRESHOLD = 5 * 1024 * 1024;

  function b64urlEncode(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(text) {
    var s = text.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function keyToText(keyBytes) { return 'DASTAVEJ-KEY1.' + b64urlEncode(keyBytes); }
  function keyFromText(text) {
    if (!text) return null;
    var s = String(text).trim();
    if (s.indexOf('DASTAVEJ-KEY1.') !== 0) return null;
    try {
      var k = b64urlDecode(s.slice(14));
      return k.length === 32 ? k : null;
    } catch (e) { return null; }
  }
  function remoteName(localName) {
    return 'dastavej-' + b64urlEncode(new TextEncoder().encode(localName)) + '.enc';
  }
  function localName(remote) {
    if (!remote || remote.indexOf('dastavej-') !== 0
        || remote.slice(-4) !== '.enc') return null;
    try {
      return new TextDecoder().decode(b64urlDecode(remote.slice(9, -4)));
    } catch (e) { return null; }
  }
  function decide(localMod, remoteMod, lastSyncMod, online) {
    if (!online) return 'WAITING';
    if (localMod > 0 && !remoteMod) return 'UPLOAD';
    if (!localMod && remoteMod > 0) return 'DOWNLOAD';
    if (!localMod && !remoteMod) return 'IN_SYNC';
    var localChanged = localMod > lastSyncMod + 1000;
    var remoteChanged = remoteMod > lastSyncMod + 1000;
    if (localChanged && remoteChanged
        && Math.abs(localMod - remoteMod) > 1000) return 'KEEP_BOTH';
    if (localChanged) return 'UPLOAD';
    if (remoteChanged) return 'DOWNLOAD';
    return 'IN_SYNC';
  }
  function conflictCopyName(name) {
    return /\.pdf$/i.test(name)
      ? name.slice(0, -4) + ' (Drive copy).pdf'
      : name + ' (Drive copy)';
  }
  function metadata(localName, localMod, create) {
    var m = { name: remoteName(localName),
      appProperties: { originalName: localName,
        modifiedEpoch: String(localMod), app: 'dastavej' } };
    if (create) m.parents = ['appDataFolder'];
    return m;
  }
  function listUrl() {
    return API + '/files?spaces=appDataFolder&pageSize=1000'
      + '&fields=files(id,name,modifiedTime,size,appProperties)';
  }
  function aboutUrl() {
    return API + '/about?fields=user(emailAddress,displayName),'
      + 'storageQuota(limit,usage,usageInDrive)';
  }
  function useResumable(size) { return size > RESUMABLE_THRESHOLD; }

  /* storageQuota.usage is the WHOLE Google account (Gmail + Photos +
     Drive together), never Dastavej alone. Wording must say so, and
     sizes use GB above 1 GB (15 GB, never 15360.00 MB). Mirrors
     DriveSync.java. */
  function trim1(v) {
    var s = v.toFixed(1);
    return s.slice(-2) === '.0' ? s.slice(0, -2) : s;
  }
  function humanSize(bytes) {
    bytes = Number(bytes || 0);
    if (bytes < 1024) return bytes + ' B';
    var kb = bytes / 1024;
    if (kb < 1024) return trim1(kb) + ' KB';
    var mb = kb / 1024;
    if (mb < 1024) return (mb >= 100 ? String(Math.round(mb)) : trim1(mb)) + ' MB';
    var gb = mb / 1024;
    if (gb < 1024) return trim1(gb) + ' GB';
    return trim1(gb / 1024) + ' TB';
  }
  function accountTotalLine(used, quota) {
    var base = 'Your Google account total used (Gmail, Photos and '
      + 'Drive together): ' + humanSize(used);
    return quota > 0 ? base + ' of ' + humanSize(quota) : base;
  }
  function dastavejFilesLine(count, bytes) {
    if (count === null || count === undefined || count < 0)
      return 'Dastavej files in this Drive: tap Sync Now to count them';
    return 'Dastavej files in this Drive: ' + count
      + (count === 1 ? ' file, ' : ' files, ') + humanSize(bytes);
  }

  /* AES-GCM with the shared iv-prefixed format (WebCrypto). */
  function importKey(keyBytes) {
    return crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false,
      ['encrypt', 'decrypt']);
  }
  function encrypt(dataBytes, keyBytes) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return importKey(keyBytes).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, dataBytes);
    }).then(function (enc) {
      var encBytes = new Uint8Array(enc);
      var out = new Uint8Array(1 + iv.length + encBytes.length);
      out[0] = iv.length; out.set(iv, 1); out.set(encBytes, 1 + iv.length);
      return out;
    });
  }
  function decrypt(dataBytes, keyBytes) {
    var ivLen = dataBytes[0];
    var iv = dataBytes.slice(1, 1 + ivLen);
    var enc = dataBytes.slice(1 + ivLen);
    return importKey(keyBytes).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, enc);
    }).then(function (plain) { return new Uint8Array(plain); });
  }

  var api = { SCOPE: SCOPE, API: API, UPLOAD_API: UPLOAD_API,
    b64urlEncode: b64urlEncode, b64urlDecode: b64urlDecode,
    keyToText: keyToText, keyFromText: keyFromText,
    remoteName: remoteName, localName: localName, decide: decide,
    conflictCopyName: conflictCopyName, metadata: metadata,
    listUrl: listUrl, aboutUrl: aboutUrl, useResumable: useResumable,
    humanSize: humanSize, accountTotalLine: accountTotalLine,
    dastavejFilesLine: dastavejFilesLine,
    encrypt: encrypt, decrypt: decrypt };
  root.DastavejDrive = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
