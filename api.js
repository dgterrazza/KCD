/**
 * Drop-in replacement for google.script.run when the page is hosted on GitHub Pages.
 * Your existing code like google.script.run.withSuccessHandler(...).getOrders() keeps working.
 */
(function () {
  const API = 'https://script.google.com/macros/s/AKfycbwfAB3FkFsQuMfuHw-s2tJRpOU3VoJwW6pM1563S0gFmiOcZ7Kc89MAyICevUPrFoP2/exec';

  async function call(fn, args) {
    const res = await fetch(API, {
      method: 'POST',
      // text/plain avoids a CORS preflight, which Apps Script cannot answer
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Server error');
    return data.result;
  }

  function runner(onOk, onFail) {
    return new Proxy({}, {
      get(_, name) {
        if (name === 'withSuccessHandler') return f => runner(f, onFail);
        if (name === 'withFailureHandler') return f => runner(onOk, f);
        return function () {
          const args = Array.prototype.slice.call(arguments);
          call(String(name), args)
            .then(r => { if (onOk) onOk(r); })
            .catch(e => { if (onFail) onFail(e); else console.error(e); });
        };
      }
    });
  }

  window.google = { script: { run: runner() } };
})();
