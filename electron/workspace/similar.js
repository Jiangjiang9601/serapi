/* Local document-internal similar-sentence finder.
 * Pure functions only: the workspace owns insertion/status safety.
 * The corpus is whatever rows are already loaded or previously seen; this
 * module never talks to memoQ.
 */
(function () {
  if (window.SerapiSimilar) return;

  const PUNCT_RE = /[\s\u3000、。，．！？!?.,;:：；「」『』（）()［］\[\]｛｝{}…—\-~〜・]/g;

  function normalize(text) {
    return String(text == null ? "" : text)
      .normalize("NFKC")
      .toLowerCase()
      .replace(PUNCT_RE, "");
  }

  function bigrams(text) {
    const s = normalize(text);
    if (!s) return [];
    if (s.length < 2) return [s];
    const out = [];
    for (let i = 0; i < s.length - 1; i += 1) out.push(s.slice(i, i + 2));
    return out;
  }

  function lcsLength(a, b) {
    const n = a.length;
    const m = b.length;
    if (!n || !m) return 0;
    let prev = new Uint16Array(m + 1);
    let next = new Uint16Array(m + 1);
    for (let i = 1; i <= n; i += 1) {
      for (let j = 1; j <= m; j += 1) {
        next[j] = a[i - 1] === b[j - 1]
          ? prev[j - 1] + 1
          : Math.max(prev[j], next[j - 1]);
      }
      const swap = prev; prev = next; next = swap;
      next.fill(0);
    }
    return prev[m];
  }

  function similarity(a, b) {
    const left = normalize(a);
    const right = normalize(b);
    if (!left || !right) return 0;
    if (left === right) return 1;
    const bgA = bigrams(left);
    const bgB = bigrams(right);
    const counts = new Map();
    for (const g of bgA) counts.set(g, (counts.get(g) || 0) + 1);
    let overlap = 0;
    for (const g of bgB) {
      const count = counts.get(g) || 0;
      if (count > 0) { overlap += 1; counts.set(g, count - 1); }
    }
    const dice = (2 * overlap) / (bgA.length + bgB.length || 1);
    const lcs = lcsLength(left, right) / Math.max(left.length, right.length);
    return Math.max(0, Math.min(1, dice * 0.6 + lcs * 0.4));
  }

  function diffOps(a, b) {
    const left = Array.from(String(a || ""));
    const right = Array.from(String(b || ""));
    const n = Math.min(left.length, 300);
    const m = Math.min(right.length, 300);
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        dp[i][j] = left[i] === right[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const ops = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (left[i] === right[j]) { ops.push({ t: "equal", v: left[i] }); i += 1; j += 1; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push({ t: "remove", v: left[i] }); i += 1; }
      else { ops.push({ t: "add", v: right[j] }); j += 1; }
    }
    while (i < n) { ops.push({ t: "remove", v: left[i] }); i += 1; }
    while (j < m) { ops.push({ t: "add", v: right[j] }); j += 1; }
    // Coalesce adjacent operations for compact UI rendering.
    const merged = [];
    for (const op of ops) {
      const last = merged[merged.length - 1];
      if (last && last.t === op.t) last.v += op.v;
      else merged.push({ t: op.t, v: op.v });
    }
    return merged;
  }

  function splitClauses(text) {
    const value = String(text == null ? "" : text);
    const parts = value.match(/[^、。，．！？!?；;]+[、。，．！？!?；;]?/g) || [];
    return parts.map((part) => part.trim()).filter(Boolean);
  }

  function clauseTemplate(currentSrc, currentTgt, candidateSrc, candidateTgt) {
    if (Array.isArray(currentTgt) ? currentTgt.length : false) return null;
    const srcClauses = splitClauses(currentSrc);
    const candSrcClauses = splitClauses(candidateSrc);
    const tgtClauses = splitClauses(candidateTgt);
    if (!srcClauses.length || srcClauses.length !== candSrcClauses.length
        || tgtClauses.length !== candSrcClauses.length || srcClauses.length > 8) {
      return null;
    }
    let equal = 0;
    const out = [];
    for (let i = 0; i < srcClauses.length; i += 1) {
      const same = similarity(srcClauses[i], candSrcClauses[i]) >= 0.8;
      if (same) { equal += 1; out.push(tgtClauses[i]); }
      else out.push("〔" + tgtClauses[i] + "〕");
    }
    if (!equal) return null;
    return { text: out.join(""), equal, changed: srcClauses.length - equal };
  }

  function windowSource(list, start, length) {
    const out = [];
    for (let i = 0; i < length; i += 1) {
      const seg = list[start + i];
      if (!seg || !String(seg.src || "").trim()) return null;
      out.push(seg);
    }
    return out;
  }

  function buildCandidates(segments, currentNo, options) {
    const opts = options || {};
    const limit = Math.max(1, Number(opts.limit) || 6);
    const list = Array.from(segments || []).filter((seg) => seg && String(seg.src || "").trim());
    list.sort((a, b) => Number(a.no) - Number(b.no));
    const currentIndex = list.findIndex((seg) => Number(seg.no) === Number(currentNo));
    if (currentIndex < 0) return [];
    const byKey = new Map();
    const maxLength = Math.min(3, Math.max(1, Number(opts.maxLength) || 3));
    for (let length = 1; length <= maxLength; length += 1) {
      for (let offset = 0; offset < length; offset += 1) {
        const currentStart = currentIndex - offset;
        const currentWindow = windowSource(list, currentStart, length);
        if (!currentWindow) continue;
        const currentSeg = currentWindow[offset];
        for (let start = 0; start + length <= list.length; start += 1) {
          // Do not compare a window with itself or an overlapping window: it is
          // the same context, not a reusable earlier pattern.
          if (start < currentStart + length && start + length > currentStart) continue;
          const candidateWindow = windowSource(list, start, length);
          if (!candidateWindow) continue;
          const candidateSeg = candidateWindow[offset];
          if (!candidateSeg || !String(candidateSeg.tgt || "").trim()) continue;
          if (Number(candidateSeg.no) === Number(currentNo)) continue;
          let sum = 0;
          let min = 1;
          for (let i = 0; i < length; i += 1) {
            const score = similarity(currentWindow[i].src, candidateWindow[i].src);
            sum += score;
            if (score < min) min = score;
          }
          const avg = sum / length;
          const score = avg * 0.65 + min * 0.35 + (length > 1 ? 0.015 * (length - 1) : 0);
          const threshold = length === 1 ? 0.18 : 0.20;
          if (score < threshold) continue;
          const key = String(candidateSeg.no) + ":" + length;
          const previous = byKey.get(key);
          if (previous && previous.score >= score) continue;
          byKey.set(key, {
            id: key,
            currentNo: Number(currentNo),
            candidateNo: Number(candidateSeg.no),
            score: Math.min(1, score),
            length,
            offset,
            startNo: Number(candidateWindow[0].no),
            endNo: Number(candidateWindow[length - 1].no),
            group: candidateWindow.map((seg) => ({
              no: Number(seg.no),
              src: String(seg.src || ""),
              tgt: String(seg.tgt || ""),
              position: candidateWindow.indexOf(seg),
            })),
            candidateSeg,
            currentSeg,
          });
        }
      }
    }
    return Array.from(byKey.values())
      .sort((a, b) => (b.score - a.score) || (a.candidateNo - b.candidateNo))
      .slice(0, limit);
  }

  window.SerapiSimilar = {
    normalize, similarity, diffOps, splitClauses, clauseTemplate, buildCandidates,
  };
})();
