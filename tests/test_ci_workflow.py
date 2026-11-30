# -*- coding: utf-8 -*-
"""PR CI 守卫：每个 PR 至少要有 Windows/macOS 离线检查。"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = ROOT / ".github" / "workflows" / "ci.yml"

text = WORKFLOW.read_text(encoding="utf-8")

assert "pull_request:" in text, "ci.yml 必须由 pull_request 触发"
assert "workflow_dispatch:" in text, "ci.yml 应支持手动触发"
assert "windows-latest" in text, "缺少 Windows 离线 job"
assert "macos-13" in text, "缺少 macOS 离线 job（GitHub-hosted x64）"
assert "python tests/run_all.py --full" in text, "CI 必须跑全量离线测试"
assert "npm test" in text, "CI 必须跑 Electron host tests"
assert "npm ci" in text, "CI 必须按 lockfile 安装 Electron 依赖"
assert "contents: read" in text, "PR CI 不应申请写权限"

print("CI_WORKFLOW_TEST: PASS")
