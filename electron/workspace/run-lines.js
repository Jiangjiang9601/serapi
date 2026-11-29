// Pure normalization for Engine/list row data: some paths return a flat run
// array for one-line rows, while the editor always consumes per-line arrays.
(function () {
  if (window.SerapiRuns) return;
  function toLines(runs) {
    if (!Array.isArray(runs) || !runs.length) return [[]];
    if (Array.isArray(runs[0])) return runs;
    const lines = [[]];
    for (const run of runs) {
      if (!run || typeof run !== 'object') continue;
      if (run.t === 'newline') { lines.push([]); continue; }
      lines[lines.length - 1].push(run);
    }
    return lines.length ? lines : [[]];
  }
  window.SerapiRuns = { toLines };
})();
