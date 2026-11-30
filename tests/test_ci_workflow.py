# -*- coding: utf-8 -*-
"""PR CI 守卫：PR 只依赖 Windows 离线检查；macOS 由贡献者本地验证。"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = ROOT / ".github" / "workflows" / "ci.yml"

text = WORKFLOW.read_text(encoding="utf-8")

assert "pull_request:" in text, "ci.yml 必须由 pull_request 触发"
assert "workflow_dispatch:" in text, "ci.yml 应支持手动触发"
assert "windows-latest" in text, "缺少 Windows 离线 job"
assert "offline-windows:" in text, "缺少 Windows 离线 job"
assert "offline-macos:" not in text, "macOS 不应再占用本仓库的 PR CI runner"
assert "python tests/run_all.py --full" in text, "CI 必须跑全量离线测试"
assert "npm test" in text, "CI 必须跑 Electron host tests"
assert "npm ci" in text, "CI 必须按 lockfile 安装 Electron 依赖"
assert "contents: read" in text, "PR CI 不应申请写权限"

print("CI_WORKFLOW_TEST: PASS")
