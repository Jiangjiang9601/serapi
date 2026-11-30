import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "electron"))

import sidecar  # noqa: E402

raw = {
    "status": "done",
    "tm": [{
        "srcDisp": "synthetic source",
        "tgtDecorated": "synthetic target",
        "srcPlain": "synthetic source",
        "tgtPlain": "synthetic target",
        "srcTokens": [{"t": "text", "v": "synthetic source"}],
        "tgtTokens": [
            {"t": "text", "v": "synthetic "},
            {"t": "tag", "name": "mq:ch", "display": "br",
             "attrs": {"name": "mq:ch", "displayText": "br"}},
            {"t": "text", "v": "target"},
        ],
        "tagDefs": [{"id": "1", "name": "mq:ch"}],
        "strictTags": True,
        "tagPlanOk": True,
    }],
}
result = sidecar._workspace_normalize_hits({"raw": raw})
assert result.get("ok"), result
hit = result["hits"][0]
assert len(hit["tgtTokens"]) == 3, hit
assert hit["tgtTokens"][1]["name"] == "mq:ch"
assert hit["tagDefs"] == [{"id": "1", "name": "mq:ch"}]
assert hit["strictTags"] is True
assert hit["tagPlanOk"] is True
print("SIDECAR_HIT_TOKENS_TEST: PASS")
