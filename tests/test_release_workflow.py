# -*- coding: utf-8 -*-
"""发布流水线守卫：macOS 产物不许悄悄消失，PR 必须真的跑过门禁。

背景：2.0.0/2.0.1 的 release 只有 Windows exe，macOS 完全没有产物——「合并了就能
下载」在 Mac 上从来就不成立。修法是给 release.yml 加 build-mac；这个测试守住三件
容易在后续改版里丢掉的事：

1. build-mac 存在、跑在 macOS runner 上、且排在 build 之后（release 已存在）；
2. dmg/zip 会被挂到 release 上；
3. 没有签名 secrets 时仍然出**未签名**包（账号没到位不该等于没有 Mac 下载）。

不依赖 PyYAML：按行匹配，和仓库里其它守卫一样零依赖。
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = ROOT / ".github" / "workflows" / "release.yml"
CI_WORKFLOW = ROOT / ".github" / "workflows" / "ci.yml"


def check(text):
    problems = []
    if "build-mac:" not in text:
        problems.append("release.yml 没有 build-mac job：macOS 产物又没了")
        return problems
    # Slice the build-mac block: from its key to the next 2-space key at job level.
    lines = text.splitlines()
    start = next(i for i, line in enumerate(lines) if line.strip() == "build-mac:")
    block = []
    for line in lines[start + 1:]:
        if line and not line.startswith("    ") and not line.startswith("  #"):
            break
        block.append(line)
    body = "\n".join(block)

    # Two architectures: arm64 and Intel. The labels must stay explicit; a bare
    # "macos-latest" alone silently drops Intel support.
    for label in ("macos-latest", "macos-13"):
        if label not in body:
            problems.append(f"build-mac 缺少 {label} runner")
    if "uname -m" not in body:
        problems.append("build-mac 没有校验 runner 架构：标签解析变了会产出错架构的包")
    if "needs: build" not in body:
        problems.append("build-mac 必须先跑 build，否则两个 job 抢着建 release")
    for pattern in ("*-arm64-mac.dmg", "*-arm64-mac.zip", "*-x64-mac.dmg", "*-x64-mac.zip"):
        if pattern not in body:
            problems.append(f"build-mac 没有把 {pattern} 挂到 release")
    if "signed != 'true'" not in body:
        problems.append("没有签名 secrets 的分支不见了：没账号就又没有 Mac 包了")
    if "--mac dmg zip" not in body:
        problems.append("build-mac 没有构建 dmg+zip")
    # macos-13 capacity is scarce (60+ min queues seen). The Intel leg is
    # best-effort: its failure must not redden a release that has arm64 assets.
    if "continue-on-error: ${{ matrix.arch == 'x64' }}" not in body:
        problems.append("x64 leg 必须 continue-on-error：macos-13 排队/失败不该拖红 release")

    # Windows job: artifact names and release-note path come from APP_VERSION.
    # A literal "Serapi 2.0.1.exe" is how the previous release step died on the
    # next version, so treat any versioned literal in a path as a failure.
    literal = re.compile(r"(Serapi(?:-Setup)?[ -]\d+\.\d+|RELEASE_\d+\.\d+)")
    for match in literal.finditer(text):
        line_no = text[: match.start()].count("\n") + 1
        problems.append(f"release.yml 第 {line_no} 行把版本号写死在路径里：{match.group(0)}")
    if "electron/dist/Serapi ${{ env.APP_VERSION }}.exe" not in text:
        problems.append("Windows job 的可执行文件名没有从 APP_VERSION 取")
    if "RELEASE_$ver.md" not in text:
        problems.append("发布说明路径没有从 APP_VERSION 取")

    # PR-level gate: release.yml only runs on tags, so without ci.yml a PR can
    # merge with none of the offline suites executed.
    if not CI_WORKFLOW.exists():
        problems.append("缺少 .github/workflows/ci.yml：PR 没有任何 CI 门禁")
    else:
        ci = CI_WORKFLOW.read_text(encoding="utf-8")
        if "pull_request" not in ci:
            problems.append("ci.yml 没有在 pull_request 上触发")
        if "npm test" not in ci:
            problems.append("ci.yml 没有跑 Electron 契约")
        if "run_all.py --full" not in ci:
            problems.append("ci.yml 没有跑完整离线套件")
    return problems


def main():
    text = WORKFLOW.read_text(encoding="utf-8")
    problems = check(text)
    if problems:
        for problem in problems:
            print("RELEASE_WORKFLOW: FAIL -", problem)
        return 1
    print("RELEASE_WORKFLOW: PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
