# -*- coding: utf-8 -*-
"""Serapi user-data directory and one-time migration from the legacy MemoDesk path."""

from __future__ import annotations

import json
import os
import shutil
from pathlib import Path

DATA_DIR_NAME = ".serapi"
LEGACY_DIR_NAME = ".memodesk"
MIGRATION_MARKER = ".migrated-from-memodesk"

# Only real user data. Never copy Chromium/Qt caches or crash logs.
MIGRATE_FILES = (
    "app.json",
    "drafts.json",
    "ui.json",
    "ui_state.json",
    "tag_rules.json",
    "qa_rules.json",
    "bg.png",
    "bg.jpg",
    "bg.jpeg",
    "update.json",
)
MIGRATE_DIRS = ("assets",)


def data_dir() -> Path:
    override = os.environ.get("SERAPI_DATA_DIR")
    if override:
        return Path(override).expanduser()
    return Path.home() / DATA_DIR_NAME


def legacy_dir() -> Path:
    return Path.home() / LEGACY_DIR_NAME


def migrate_legacy_data(target: Path | None = None, legacy: Path | None = None) -> dict:
    target = Path(target) if target is not None else data_dir()
    legacy = Path(legacy) if legacy is not None else legacy_dir()
    report = {"ok": True, "target": str(target), "legacy": str(legacy), "copied": []}
    target.mkdir(parents=True, exist_ok=True)
    if not legacy.exists() or legacy.resolve() == target.resolve():
        return report
    marker = target / MIGRATION_MARKER
    if marker.exists():
        report["skipped"] = True
        return report
    try:
        for name in MIGRATE_FILES:
            src = legacy / name
            if not src.is_file():
                continue
            dst = target / name
            if dst.exists():
                continue
            shutil.copy2(src, dst)
            report["copied"].append(name)
        for name in MIGRATE_DIRS:
            src = legacy / name
            if not src.is_dir():
                continue
            dst = target / name
            if dst.exists():
                continue
            shutil.copytree(src, dst)
            report["copied"].append(name + "/")
        marker.write_text(
            json.dumps({"from": str(legacy), "copied": report["copied"]}, ensure_ascii=False, indent=1),
            encoding="utf-8",
        )
    except Exception as exc:  # migration must never block startup
        report["ok"] = False
        report["error"] = str(exc)
    return report
