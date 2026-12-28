/* A very small test tool. test('name', async () => { equal(got, wanted); ok(value); }) */
(() => {
  const tests = [];
  const show = v => typeof v === 'string' ? v : JSON.stringify(v);
  window.test = (name, run) => tests.push({name, run});
  window.ok = (value, why = 'expected something true') => { if (!value) throw Error(why); };
  window.equal = (got, wanted, why = '') => {
    if (show(got) !== show(wanted)) throw Error(`${why} got ${show(got)}, wanted ${show(wanted)}`);
  };
  window.fails = async (run, part) => {
    let error = null;
    try { await run(); } catch (e) { error = e; }
    ok(error, 'expected an error');
    if (part) ok(error.message.includes(part), `the error says "${error.message}", not "${part}"`);
  };
  window.runTests = async () => {
    const results = [];
    for (const t of tests) {
      let error = '';
      try { await t.run(); } catch (e) { error = e.message || String(e); }
      results.push({name: t.name, error});
      const line = document.createElement('p');
      line.textContent = error ? `FAILED ${t.name}: ${error}` : `ok ${t.name}`;
      line.style.color = error ? '#b00020' : '#0d6b52';
      document.body.append(line);
    }
    return window.results = results;
  };
})();
