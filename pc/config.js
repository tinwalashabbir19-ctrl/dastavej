/* Google Drive solo storage: one-time developer registration.
 * Paste the WEB OAuth client ID here after creating it in the free Google
 * Cloud project (see ../GOOGLE-DRIVE-SETUP.md). The Android client ID goes
 * in MainActivity.GOOGLE_ANDROID_CLIENT_ID. These IDs are app identity
 * only; they hold NO user files. Every user stores in their OWN Drive.
 * Registered 29 Dec 2026 (project dastavej-519213, Testing mode: only
 * test-user emails connect until consent is published). Authorized
 * JavaScript origin currently http://localhost only, so PC Drive connect
 * works from localhost / a future hosted https origin added in console,
 * not from the installed local-file app. Phone connect works regardless. */
window.DASTAVEJ_GOOGLE_WEB_CLIENT_ID =
  '1023829393397-ca8jvgbpmciebai3uu3vhtefa5rfh8cq.apps.googleusercontent.com';
window.DASTAVEJ_APP_VERSION = '1.0.12';
