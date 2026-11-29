import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "electron"))

import sidecar  # noqa: E402

old_path = sidecar._config_path
with tempfile.TemporaryDirectory() as tmp:
    target = Path(tmp) / "app.json"
    sidecar._config_path = lambda: target
    try:
        assert sidecar._config_get({}).get("hit_order") == "tm"
        result = sidecar._config_update({"hit_order": "tb"})
        assert result.get("ok"), result
        assert result["config"].get("hit_order") == "tb"
        assert sidecar._config_get({}).get("hit_order") == "tb"
        bad = sidecar._config_update({"hit_order": "other"})
        assert not bad.get("ok")
        assert bad.get("error") == "bad-hit-order"
    finally:
        sidecar._config_path = old_path

print("HIT_ORDER_CONFIG_TEST: PASS")
