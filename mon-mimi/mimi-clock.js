const MimiClock = (() => {
  let anchor = null;
  let flight = null;
  function estimate() {
    if (!anchor) return null;
    const elapsed = performance.now() - anchor.tick;
    if (elapsed < 0 || elapsed > 180000) return null;
    return anchor.epoch + elapsed;
  }
  async function refresh() {
    if (flight) return flight;
    flight = (async () => {
      const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2,'0')).join('');
      const url = new URL('/api/prayer-times', document.baseURI);
      url.search = new URLSearchParams({clock:'1', nonce});
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        const response = await fetch(url.href, {cache:'no-store', credentials:'same-origin', signal:controller.signal});
        if (!response.ok) throw Error('Horloge indisponible');
        const reply = await response.json();
        if (reply.nonce !== nonce || !Number.isSafeInteger(reply.now) || reply.now <= 0) throw Error('Horloge indisponible');
        anchor = {epoch:reply.now, tick:performance.now()};
        return anchor.epoch;
      } finally { clearTimeout(timer); }
    })();
    try { return await flight; } finally { flight = null; }
  }
  return {estimate, refresh};
})();
