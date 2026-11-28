# -*- coding: utf-8 -*-
"""流程守卫：真机 bug 必须留账本（AGENTS.md 规则 4 的自动化版本）。

规则原文：「每个真机 bug 必须留下守卫：离线回归测试或 docs/SMOKE.md 冒烟步骤，
并登记 docs/BUGS.md」。但这条规则此前没有任何自动校验，所以 PR #1 修了一个
真机 bug（macOS 关窗后重开、窗口不回来）却没有动 docs/BUGS.md。

判定逻辑是一个纯函数 ledger_violation()，用 --selftest 可以在没有 git 的机器上
直接自证（本仓库的 Windows 验证机就没有 git）：

    修复词 + 改到宿主/桥接代码 + 没同时改 docs/BUGS.md  ->  违规

退出码：
    0  通过，或环境不具备（无 git / 无提交）时 SKIP（打印 PASS，不阻塞 L0）
    1  违规
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEDGER = "docs/BUGS.md"

# 修复词：ASCII 部分用词边界，避免 "prefix" 命中 "fix"。
ASCII_FIX = re.compile(r"\b(fix(es|ed)?|hotfix|bugfix|bug|regression)\b", re.IGNORECASE)
CN_FIX = ("修复", "回归", "缺陷")

# 「改到这些文件 = 可能改了运行行为」：宿主接线、sidecar 协议、Python 桥接。
GUARDED_FILES = (
    "electron/main.js",
    "electron/sidecar.py",
    "electron/workspace/app.js",
    "electron/preload.js",
)
GUARDED_DIRS = ("app/",)


def is_guarded(path):
    if path in GUARDED_FILES:
        return True
    return path.startswith(GUARDED_DIRS) and path.endswith(".py")


def is_fix_message(message):
    text = message or ""
    return bool(ASCII_FIX.search(text)) or any(word in text for word in CN_FIX)


def ledger_violation(message, changed_files):
    """返回 True 表示「修了 bug 却没登记账本」。changed_files 是仓库相对路径。"""
    changed = {str(p).replace("\\", "/") for p in changed_files}
    if LEDGER in changed:
        return False
    if not is_fix_message(message):
        return False
    return any(is_guarded(path) for path in changed)


CASES = [
    ("修复：macOS 关窗后重开，窗口不回来", ["electron/main.js"], True),
    ("修复：macOS 关窗后重开，窗口不回来", ["electron/main.js", "docs/BUGS.md"], False),
    ("fix: restore hidden window on macOS reopen", ["electron/main.js"], True),
    ("fix: restore hidden window", ["electron/main.js", "docs/SMOKE.md"], True),
    ("feat: macOS arm64 packaging", ["electron/main.js"], False),
    ("refactor: prefix helper for tags", ["electron/main.js"], False),
    ("fix: typo in README", ["electron/README.md"], False),
    ("fix: window reopen", ["electron/main.js", "tests/test_process_guards.py"], True),
    ("docs: 更新说明", ["docs/BUGS.md"], False),
]


def run_selftest():
    failed = []
    for message, files, expected in CASES:
        actual = ledger_violation(message, files)
        if actual != expected:
            failed.append(f"{message!r} + {files} -> {actual}，期望 {expected}")
    if failed:
        print("PROCESS_GUARD: FAIL (selftest)")
        for item in failed:
            print(" -", item)
        return 1
    print(f"PROCESS_GUARD: PASS (selftest, {len(CASES)} cases)")
    return 0


def git(*args):
    return subprocess.run(
        ["git", *args],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    if "--selftest" in sys.argv:
        return run_selftest()

    if shutil.which("git") is None:
        print("PROCESS_GUARD: PASS (skipped: 本机没有 git；此守卫在有 git 的环境生效)")
        return 0

    head = git("log", "-1", "--format=%s")
    if head.returncode != 0:
        print("PROCESS_GUARD: PASS (skipped: 不是 git 仓库或还没有提交)")
        return 0
    message = head.stdout.strip()

    changed = git("show", "--name-only", "--pretty=format:", "HEAD")
    if changed.returncode != 0:
        print("PROCESS_GUARD: PASS (skipped: 读不到 HEAD 的改动列表)")
        return 0
    files = [line.strip() for line in changed.stdout.splitlines() if line.strip()]

    if not ledger_violation(message, files):
        print(f"PROCESS_GUARD: PASS (HEAD 提交：{message[:60]})")
        return 0

    print("PROCESS_GUARD: FAIL")
    print(f" - 提交信息「{message[:80]}」是修复，且改到了宿主/桥接代码，但没有同时改 {LEDGER}")
    print("   规则：每个真机 bug 必须留守卫（离线测试或 docs/SMOKE.md 冒烟编号）并登记账本。")
    print("   做法：在 docs/BUGS.md 补一行「bug 现象 → 根因类别 → 守卫位置」，再提交。")
    return 1


if __name__ == "__main__":
    sys.exit(main())
