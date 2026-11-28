/* Error log: sends JavaScript errors to the app_errors table so we hear about problems fast.
   Short text only (message, file, line, browser), never form data. At most 5 per page visit. */
(function () {
  var sent = 0, seen = {};
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  function report(msg, src, line) {
    var c = window.CPLUS_CONFIG; if (!c || !c.url || !c.key || sent >= 5) return;
    msg = String(msg || 'error').replace(/[?#].*$/, '').slice(0, 300); var k = msg + line;
    if (seen[k]) return; seen[k] = 1; sent++;
    try {
      fetch(c.url + '/rest/v1/app_errors', { method: 'POST', keepalive: true,
        headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ page: page.slice(0, 60), msg: msg, src: String(src || '').replace(/[?#].*$/, '').slice(0, 200) || null, line: line || null, ua: navigator.userAgent.slice(0, 160) }) }).catch(function () {});
    } catch (_) {}
  }
  window.addEventListener('error', function (e) { if (e && e.message) report(e.message, e.filename, e.lineno); });
  window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; report('Promise: ' + (r && r.message || r), '', 0); });
  window.reportError2 = report;
})();
