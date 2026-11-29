# -*- coding: utf-8 -*-
"""User data path migration: legacy .memodesk -> .serapi."""
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from serapi_shared.userdata import MIGRATION_MARKER, migrate_legacy_data


def main():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        legacy = root / ".memodesk"
        target = root / ".serapi"
        (legacy / "assets").mkdir(parents=True)
        (legacy / "webengine" / "Cache").mkdir(parents=True)
        (legacy / "app.json").write_text('{"memoq_url":"demo"}', encoding="utf-8")
        (legacy / "drafts.json").write_text("[]", encoding="utf-8")
        (legacy / "assets" / "personal.json").write_text("[]", encoding="utf-8")
        (legacy / "webengine" / "Cache" / "x").write_text("cache", encoding="utf-8")

        first = migrate_legacy_data(target=target, legacy=legacy)
        assert first["ok"], first
        assert (target / "app.json").exists()
        assert (target / "drafts.json").exists()
        assert (target / "assets" / "personal.json").exists()
        assert not (target / "webengine").exists(), "Chromium cache must not migrate"
        assert (target / MIGRATION_MARKER).exists()

        (target / "app.json").write_text('{"memoq_url":"new"}', encoding="utf-8")
        second = migrate_legacy_data(target=target, legacy=legacy)
        assert second.get("skipped") is True
        assert "new" in (target / "app.json").read_text(encoding="utf-8")

    print("USERDATA_MIGRATION_TEST: PASS")


if __name__ == "__main__":
    main()
