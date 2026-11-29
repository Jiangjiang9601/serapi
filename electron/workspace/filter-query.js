/* Pure stacked segment filter used by the workspace. */
(function () {
  if (window.SerapiFilter) return;
  const FIELDS = ['source', 'target', 'full', 'tag', 'speaker'];
  const OPS = ['contains', 'notContains', 'regex'];
  const FIELD_LABELS = { source: '原文', target: '译文', full: '全文', tag: 'Tag', speaker: '角色' };
  const OP_LABELS = { contains: '包含', notContains: '不包含', regex: '匹配' };

  function tagLabels(seg, side) {
    const key = side === 'src' ? 'srcTags' : 'tgtTags';
    return (Array.isArray(seg[key]) ? seg[key] : []).map((tag) => String((tag && (tag.label || tag.name)) || ''));
  }

  function fieldText(seg, field) {
    if (!seg) return '';
    if (field === 'source') return [seg.src, ...(seg.srcLines || []), ...tagLabels(seg, 'src')].join('\n');
    if (field === 'target') return [seg.tgt, ...(seg.tgtLines || []), ...tagLabels(seg, 'tgt')].join('\n');
    if (field === 'tag') return [...tagLabels(seg, 'src'), ...tagLabels(seg, 'tgt')].join('\n');
    if (field === 'speaker') return String(seg.speaker || '');
    return [
      seg.src, seg.tgt, seg.speaker,
      ...(seg.srcLines || []), ...(seg.tgtLines || []),
      ...tagLabels(seg, 'src'), ...tagLabels(seg, 'tgt'),
    ].join('\n');
  }

  function normalizeCondition(raw) {
    const c = raw && typeof raw === 'object' ? raw : {};
    return {
      field: FIELDS.includes(c.field) ? c.field : 'source',
      op: OPS.includes(c.op) ? c.op : 'contains',
      value: String(c.value == null ? '' : c.value).trim(),
    };
  }

  function testCondition(seg, raw) {
    const c = normalizeCondition(raw);
    if (!c.value) return true;
    const hay = fieldText(seg, c.field);
    if (c.op === 'regex') {
      try { return new RegExp(c.value, 'i').test(hay); } catch (_) { return false; }
    }
    const hit = hay.toLowerCase().indexOf(c.value.toLowerCase()) >= 0;
    return c.op === 'notContains' ? !hit : hit;
  }

  function matches(seg, conditions, quickText) {
    if (quickText && String(quickText).trim()) {
      const q = String(quickText).trim().toLowerCase();
      if (fieldText(seg, 'full').toLowerCase().indexOf(q) < 0) return false;
    }
    return (conditions || []).every((condition) => testCondition(seg, condition));
  }

  window.SerapiFilter = {
    FIELDS, OPS, FIELD_LABELS, OP_LABELS,
    fieldText, normalizeCondition, testCondition, matches,
  };
})();
