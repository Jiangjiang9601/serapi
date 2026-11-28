/* Japanese TM variable replacement helpers (pure functions, no network). */
(function () {
  if (window.SerapiAutoreplace) return;

  const ERA_NAMES = ["明治", "大正", "昭和", "平成", "令和"];

  function normalizeDigits(value) {
    return String(value == null ? "" : value).replace(/[\uFF10-\uFF19]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
  }

  function numberValue(value) {
    const normalized = normalizeDigits(value).replace(/[^0-9]/g, "");
    if (!normalized) return 0;
    return parseInt(normalized, 10);
  }

  function dateData(match, style) {
    return {
      kind: "date", value: match[0], style,
      sep: match.groups && match.groups.sep ? match.groups.sep : "",
      y: match.groups && match.groups.y ? match.groups.y : "",
      m: match.groups && match.groups.m ? match.groups.m : "",
      d: match.groups && match.groups.d ? match.groups.d : "",
    };
  }

  function timeData(match, style) {
    return {
      kind: "time", value: match[0], style,
      period: (match.groups && match.groups.period) || "",
      h: (match.groups && match.groups.h) || "",
      m: (match.groups && match.groups.m) || "",
      s: match.groups && match.groups.s,
    };
  }

  const RULES = [
    { re: /(?<y>\d{4})年(?<m>\d{1,2})月(?<d>\d{1,2})日/g, make: (m) => dateData(m, "jp") },
    { re: /(?<y>\d{4})(?<sep>[-/.])(?<m>\d{1,2})\k<sep>(?<d>\d{1,2})/g, make: (m) => dateData(m, "sep") },
    { re: /(?<m>\d{1,2})月(?<d>\d{1,2})日/g, make: (m) => dateData(m, "jp") },
    { re: /(?<m>\d{1,2})(?<sep>[/-])(?<d>\d{1,2})/g, make: (m) => dateData(m, "sep") },
    { re: /(?<period>午前|午後|上午|下午)(?<h>\d{1,2})時(?:(?<m>\d{1,2})分)?/g, make: (m) => timeData(m, "period") },
    { re: /(?<h>\d{1,2})時(?:(?<m>\d{1,2})分)?/g, make: (m) => timeData(m, "jp") },
    { re: /(?<h>\d{1,2}):(?<m>\d{1,2})(?::(?<s>\d{1,2}))?/g, make: (m) => timeData(m, "clock") },
  ];

  // Version / code / number carry-over. These are deliberately last: the
  // date/time matchers above must win when they overlap a numeric token.
  RULES.push(
    { re: /(?<![A-Za-z0-9_])[Vv][Ee][Rr]\.?\s*\d+(?:\.\d+)+(?![A-Za-z0-9_])/g,
      make: (m) => ({ kind: "version", value: m[0] }) },
    { re: /(?<![A-Za-z0-9_])[A-Za-z]+[-_]?\d[A-Za-z0-9_-]*(?![A-Za-z0-9_])/g,
      make: (m) => ({ kind: "code", value: m[0] }) },
    { re: /(?<![A-Za-z0-9_])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(?![A-Za-z0-9_])/g,
      make: (m) => ({ kind: "number", value: m[0] }) },
  );

  function findVariables(text) {
    const source = String(text || "");
    const spans = [];
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      let match;
      while ((match = rule.re.exec(source))) {
        if (!match[0]) { rule.re.lastIndex += 1; continue; }
        const start = match.index;
        const end = start + match[0].length;
        if (spans.some((span) => start < span.end && end > span.start)) continue;
        const data = rule.make(match);
        data.start = start;
        data.end = end;
        spans.push(data);
      }
    }
    spans.sort((a, b) => a.start - b.start);
    return spans;
  }

  function skeleton(text, variables) {
    let out = "";
    let last = 0;
    for (const variable of variables) {
      out += String(text || "").slice(last, variable.start) + "␟" + variable.kind + "␟";
      last = variable.end;
    }
    out += String(text || "").slice(last);
    return out.replace(/\s+/g, "");
  }

  function compatible(oldVariable, currentVariable) {
    if (!oldVariable || !currentVariable || oldVariable.kind !== currentVariable.kind) return false;
    return true;
  }

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function renderDate(current, oldTarget) {
    const style = oldTarget.style || "jp";
    const y = numberValue(current.y);
    const m = numberValue(current.m);
    const d = numberValue(current.d);
    if (style === "sep") {
      const sep = oldTarget.sep || "/";
      const raw = oldTarget.value || "";
      const parts = raw.split(/[-/.]/);
      if (y && parts.length >= 3) return [y, m, d].map((v, i) => (parts[i] && parts[i].length === 1 ? String(v) : String(v).padStart(parts[i].length, "0"))).join(sep);
      return [y, m, d].join(sep);
    }
    const raw = oldTarget.value || "";
    if (/年/.test(raw)) return (y || 0) + "年" + (m || 0) + "月" + (d || 0) + "日";
    return (m || 0) + "月" + (d || 0) + "日";
  }

  function renderTime(current, oldTarget) {
    const style = oldTarget.style || "jp";
    const h = numberValue(current.h);
    const m = numberValue(current.m);
    if (style === "clock") {
      const base = h + ":" + pad2(m);
      return current.s !== undefined && current.s !== "" && oldTarget.s !== undefined
        ? base + ":" + pad2(numberValue(current.s))
        : base;
    }
    if (style === "period") {
      const label = oldTarget.period || "";
      return label + h + "時" + (oldTarget.m || oldTarget.value.indexOf("分") >= 0 ? pad2(m) + "分" : "");
    }
    return h + "時" + (oldTarget.value.indexOf("分") >= 0 ? pad2(m) + "分" : "");
  }

  function renderVariable(current, oldTarget) {
    if (current.kind === "date") return renderDate(current, oldTarget);
    if (current.kind === "time") return renderTime(current, oldTarget);
    return current.value;
  }

  function buildCandidate(currentText, oldSourceText, oldTargetText) {
    const currentTextValue = String(currentText || "");
    const oldSourceValue = String(oldSourceText || "");
    const oldTargetValue = String(oldTargetText || "");
    for (const era of ERA_NAMES) {
      if (currentTextValue.indexOf(era) >= 0 || oldSourceValue.indexOf(era) >= 0) return null;
    }
    if (!currentTextValue || !oldSourceValue || !oldTargetValue) return null;
    if (/[[\]{}<>]/.test(currentTextValue) || /[[\]{}<>]/.test(oldTargetValue)) return null;
    const currentVars = findVariables(currentTextValue);
    const oldSourceVars = findVariables(oldSourceValue);
    const oldTargetVars = findVariables(oldTargetValue);
    if (!currentVars.length || currentVars.length !== oldSourceVars.length) return null;
    if (oldTargetVars.length !== oldSourceVars.length) return null;
    if (skeleton(currentTextValue, currentVars) !== skeleton(oldSourceValue, oldSourceVars)) return null;
    if (currentVars.every((variable, index) => variable.value === oldSourceVars[index].value)) return null;
    for (let i = 0; i < currentVars.length; i += 1) {
      if (!compatible(oldSourceVars[i], currentVars[i])) return null;
    }
    const changes = [];
    let target = "";
    let last = 0;
    for (let i = 0; i < oldTargetVars.length; i += 1) {
      const oldTargetVar = oldTargetVars[i];
      const rendered = renderVariable(currentVars[i], oldTargetVar);
      target += oldTargetValue.slice(last, oldTargetVar.start) + rendered;
      last = oldTargetVar.end;
      changes.push({ from: oldTargetVar.value, to: rendered, kind: currentVars[i].kind });
    }
    target += oldTargetValue.slice(last);
    if (!target || target === oldTargetValue) return null;
    return { target, changes };
  }

  window.SerapiAutoreplace = { findVariables, buildCandidate };
})();
