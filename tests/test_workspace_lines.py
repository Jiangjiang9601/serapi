import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "electron"))

import sidecar  # noqa: E402

rows = [{
    "rowNo": 1,
    "rowId": "0",
    "src": "source",
    "tgt": "AB",
    "srcRuns": [{"t": "text", "v": "source"}],
    "tgtRuns": [
        {"t": "text", "v": "A"},
        {"t": "newline"},
        {"t": "text", "v": "B"},
    ],
    "status": "edited",
}]
result = sidecar._workspace_normalize({"rows": rows})
assert result.get("segments"), result
seg = result["segments"][0]
assert seg["tgtLines"] == ["A", "B"], seg["tgtLines"]
assert seg["srcLines"] == ["source"], seg["srcLines"]
assert any(run.get("t") == "newline" for run in seg["tgtRuns"]), seg["tgtRuns"]
print("WORKSPACE_LINE_PROJECTION_TEST: PASS")
