# -*- coding: utf-8 -*-
"""发布流水线守卫：macOS 产物不许悄悄消失。

背景：2.0.0/2.0.1 的 release 只有 Windows exe，macOS 完全没有产物——「合并了就能
下载」在 Mac 上从来就不成立。修法是给 release.yml 加 build-mac；这个测试守住三件
容易在后续改版里丢掉的事：

1. build-mac 存在、跑在 macOS runner 上、且排在 build 之后（release 已存在）；
2. dmg/zip 会被挂到 release 上；
3. 没有签名 secrets 时仍然出**未签名**包（账号没到位不该等于没有 Mac 下载）。

不依赖 PyYAML：按行匹配，和仓库里其它守卫一样零依赖。
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = ROOT / ".github" / "workflows" / "release.yml"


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

    if "runs-on: macos-" not in body:
        problems.append("build-mac 不在 macOS runner 上")
    if "needs: build" not in body:
        problems.append("build-mac 必须先跑 build，否则两个 job 抢着建 release")
    if "*-arm64-mac.dmg" not in body or "*-arm64-mac.zip" not in body:
        problems.append("build-mac 没有把 dmg/zip 挂到 release")
    if "signed != 'true'" not in body:
        problems.append("没有签名 secrets 的分支不见了：没账号就又没有 Mac 包了")
    if "--mac dmg zip" not in body:
        problems.append("build-mac 没有构建 dmg+zip")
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
