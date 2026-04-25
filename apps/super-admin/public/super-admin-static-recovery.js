(function () {
  var reloadKey = 'super-admin-static-reload-at';
  function isNextStaticAsset(url) {
    return typeof url === 'string' && url.indexOf('/_next/static/') !== -1;
  }
  function reloadOnce() {
    try {
      var lastReload = Number(sessionStorage.getItem(reloadKey) || '0');
      if (Date.now() - lastReload < 10000) return;
      sessionStorage.setItem(reloadKey, String(Date.now()));
    } catch {
      // Storage can be unavailable in private browsing; still try to recover.
    }
    window.location.reload();
  }
  function messageLooksLikeChunkFailure(message) {
    return (
      typeof message === 'string' &&
      (message.indexOf('ChunkLoadError') !== -1 ||
        message.indexOf('Loading chunk') !== -1 ||
        message.indexOf('Failed to fetch dynamically imported module') !== -1 ||
        message.indexOf('/_next/static/') !== -1)
    );
  }
  window.addEventListener(
    'error',
    function (event) {
      var target = event.target;
      var assetUrl = target && (target.src || target.href);
      if (isNextStaticAsset(assetUrl) || messageLooksLikeChunkFailure(event.message)) {
        reloadOnce();
      }
    },
    true
  );
  window.addEventListener('unhandledrejection', function (event) {
    var reason = event.reason;
    var message = reason && (reason.message || String(reason));
    if (messageLooksLikeChunkFailure(message)) reloadOnce();
  });
})();
