# -*- coding: utf-8 -*-
"""发布流水线守卫：Windows-only Prerelease + 贡献者 macOS 回执。

策略：tag 触发的 release 只构建 Windows 产物，并标记为 Prerelease。
macOS 不在本仓库的 GitHub runner 上跑；由贡献者本地构建/验证，维护者确认后
promote 同一个 Release 为 latest。
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = ROOT / ".github" / "workflows" / "release.yml"
CI_WORKFLOW = ROOT / ".github" / "workflows" / "ci.yml"


def check(text):
    problems = []
    if "build-mac:" in text:
        problems.append("release.yml 仍包含 build-mac：不应在本仓库跑 macOS 产物")
    if "runs-on: macos" in text or "runs-on: macos-latest" in text:
        problems.append("release.yml 仍使用 macOS runner：本轮 macOS 包不打")
    policy = ROOT / "docs" / "RELEASE_WINDOWS_PRERELEASE.md"
    if not policy.exists():
        problems.append("缺少 Windows Prerelease 规则文档")
    else:
        policy_text = policy.read_text(encoding="utf-8")
        if "Windows 包必须构建" not in policy_text:
            problems.append("规则文档没有明确 Windows 包必须构建")
        if "macOS 包本轮不打" not in policy_text:
            problems.append("规则文档没有明确本轮 macOS 包不打")
    if "prerelease: true" not in text:
        problems.append("tag release 必须默认标记为 prerelease；本轮不等待 macOS 包")
    if "electron/dist/Serapi ${{ env.APP_VERSION }}.exe" not in text:
        problems.append("Windows portable 附件名必须从 APP_VERSION 取")
    if "electron/dist/Serapi-Setup-${{ env.APP_VERSION }}.exe" not in text:
        problems.append("Windows installer 附件名必须从 APP_VERSION 取")
    if "RELEASE_$ver.md" not in text:
        problems.append("发布说明路径必须从 APP_VERSION 取")
    if not re.search(r"\$wanted\s*-ne\s*\$env:APP_VERSION", text):
        problems.append("必须校验 tag 与 APP_VERSION 一致")
    if "npm test" not in text:
        problems.append("release offline gate must run all Electron contracts")

    if "python tests/run_all.py --full" not in text:
        problems.append("release offline gate must run the full test suite")
    if "app\\*.py" in text:
        problems.append("release offline gate still compiles removed PyQt app")

    if not CI_WORKFLOW.exists():
        problems.append("缺少 ci.yml：PR 没有 Windows CI 门禁")
    else:
        ci = CI_WORKFLOW.read_text(encoding="utf-8")
        if "pull_request" not in ci:
            problems.append("ci.yml 没有在 pull_request 上触发")
        if "offline-macos:" in ci:
            problems.append("ci.yml 仍包含 offline-macos：会一直排队且消耗 runner")
        if "npm test" not in ci:
            problems.append("ci.yml 没有跑 Electron 契约")
    return problems


def main():
    text = WORKFLOW.read_text(encoding="utf-8")
    problems = check(text)
    if problems:
        for p in problems:
            print("RELEASE_WORKFLOW: FAIL -", p)
        return 1
    print("RELEASE_WORKFLOW: PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
