# -*- coding: utf-8 -*-
"""跨平台守卫自检 + 契约门禁自检（离线、零依赖）。

为什么需要这个（源自 PR #1 审查，见 docs/REVIEW_PR-1.md）：

- 贡献者用 macOS 开发，维护者唯一的验证机是 Windows。
- 一旦「守卫本身」只在某一个平台成立，L0 就会变成与平台相关的东西：
  要么维护者机器必红（例如 `fs.statSync(...).mode & 0o111` 在 Windows 恒为 0），
  要么 mac 行为永远没有守卫（因为守卫只在 mac 上跑得过）。
- 所以：**平台分支必须可离线判定** —— 能写成纯函数（输入参数、输出值）的，
  抽到可 `node` 直跑的模块里；只有真正依赖 OS/Electron 的行为才留给真机冒烟。

本测试做两件事：

1. 平台守卫：扫描 electron/ 下的 JS，禁止「未加 platform 门控」的
   POSIX-only / macOS-only / Windows-only 写法。已知欠账登记在
   tests/platform_guard_allowlist.json（按最大出现次数，只减不增）。
2. 契约门禁：electron/tests/*-contract.js 必须全部被 `npm test` 列出、
   按固定顺序执行，并输出 `<NAME>_CONTRACT: PASS`；不允许再出现
   `*.test.js` 这种不一致的命名。
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ELECTRON = ROOT / "electron"
CONTRACT_DIR = ELECTRON / "tests"
ALLOWLIST = ROOT / "tests" / "platform_guard_allowlist.json"

# 打包产物、依赖目录不扫；.sidecar-test-* 是运行期临时目录。
SKIP_PARTS = {"node_modules", "dist", "vendor", "build", "__pycache__"}

# 平台门控的判定窗口：命中行前后 25 行内出现 process.platform 即认为已门控。
GATE_WINDOW = 25
GATE_TOKEN = "process.platform"

RULES = {
    "POSIX_ONLY_MODE": {
        "pattern": re.compile(r"\.mode\s*&\s*0o[0-7]+"),
        "why": "Windows 上 fs.statSync().mode 恒为 0o100666，执行位断言只会得到 0",
        "fix": "用 process.platform !== 'win32' 门控；Windows 侧改断言 shebang 或文件存在",
    },
    "EXECPATH_DERIVED_DIR": {
        "pattern": re.compile(r"path\.dirname\(\s*process\.execPath\s*\)"),
        "why": "打包后 macOS 的 process.execPath 在 .app 内部，往该目录写会破坏签名、升级即丢",
        "fix": "把目录判定抽成可 node 直跑的纯函数（platform-paths 思路），darwin 走 userData",
    },
    "WINDOWS_PIPE_PATH": {
        "literal": r"\\\\.\\pipe\\",
        "why": "\\\\.\\pipe\\ 是 Windows 语法；POSIX 下会被当普通路径，污染 cwd 或 bind 失败后静默放弃",
        "fix": "按平台取路径：win32 用命名管道，其它平台用 os.tmpdir() 下的 socket",
    },
}

# 契约执行顺序：先宿主、再平台、再协议、再界面、最后打包。
CONTRACT_ORDER = ["host", "platform", "sidecar", "workspace", "packaging"]


def iter_sources():
    """产出 (路径, 仓库相对路径)，跳过产物与依赖目录。"""
    for path in sorted(ELECTRON.rglob("*")):
        if not path.is_file() or path.suffix not in {".js", ".cjs"}:
            continue
        rel = path.relative_to(ELECTRON)
        if any(part in SKIP_PARTS or part.startswith(".sidecar-test-") for part in rel.parts[:-1]):
            continue
        yield path, "electron/" + rel.as_posix()


def gated(lines, index):
    """命中行附近是否出现平台门控。"""
    low = max(0, index - GATE_WINDOW)
    high = min(len(lines), index + GATE_WINDOW + 1)
    return any(GATE_TOKEN in lines[i] for i in range(low, high))


def scan_platform_rules():
    """返回 {(相对路径, 规则名): [(行号, 行内容), ...]} 以及扫描文件数。"""
    hits = {}
    files = 0
    for path, rel in iter_sources():
        files += 1
        lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
        for rule, spec in RULES.items():
            for index, line in enumerate(lines):
                matched = (spec["literal"] in line) if "literal" in spec else bool(spec["pattern"].search(line))
                if matched and not gated(lines, index):
                    hits.setdefault((rel, rule), []).append((index + 1, line.strip()))
    return hits, files


def load_allowlist():
    """{ (相对路径, 规则名): max }；文件缺失视为空。"""
    if not ALLOWLIST.exists():
        return {}
    data = json.loads(ALLOWLIST.read_text(encoding="utf-8"))
    allowed = {}
    for entry in data.get("entries", []):
        allowed[(entry["file"], entry["rule"])] = int(entry.get("max", 0))
    return allowed


def platform_problems():
    problems = []
    hits, files = scan_platform_rules()
    allowed = load_allowlist()
    debts = 0
    for (rel, rule), found in sorted(hits.items()):
        cap = allowed.get((rel, rule), 0)
        if cap:
            debts += min(cap, len(found))
        if len(found) <= cap:
            continue
        spec = RULES[rule]
        extra = found[cap:]
        where = "、".join(f"第 {line_no} 行" for line_no, _ in extra)
        problems.append(
            f"{rel} 的 {rule} 未加平台门控（{where}）。\n"
            f"    问题：{spec['why']}\n"
            f"    修法：{spec['fix']}\n"
            f"    确属无法现在修的存量欠账，才允许登记到 tests/platform_guard_allowlist.json"
        )
    return problems, files, debts


def contract_problems():
    problems = []
    tests_dir = CONTRACT_DIR
    if not tests_dir.exists():
        return ["electron/tests 目录不存在"], []

    contracts = sorted(p.name for p in tests_dir.glob("*-contract.js"))
    if not contracts:
        problems.append("electron/tests 下没有任何 *-contract.js 契约测试")

    stray = sorted(p.name for p in tests_dir.glob("*.test.js"))
    if stray:
        problems.append(
            "契约测试命名必须统一为 *-contract.js，且输出 <NAME>_CONTRACT: PASS："
            + "、".join(stray)
            + "（改名后同步 electron/package.json 的 test 脚本）"
        )

    package_json = ELECTRON / "package.json"
    if not package_json.exists():
        return problems + ["electron/package.json 不存在"], contracts
    scripts = json.loads(package_json.read_text(encoding="utf-8")).get("scripts", {})
    script = scripts.get("test", "")
    listed = re.findall(r"node\s+tests/([A-Za-z0-9._-]+\.js)", script)

    missing = [name for name in contracts if name not in listed]
    if missing:
        problems.append(
            "electron/package.json 的 test 脚本没有列出全部契约（门禁会静默少跑）："
            + "、".join(missing)
        )
    unknown = [name for name in listed if name not in contracts]
    if unknown:
        problems.append("electron/package.json 的 test 脚本引用了不存在的契约：" + "、".join(unknown))
    duplicates = sorted({name for name in listed if listed.count(name) > 1})
    if duplicates:
        problems.append("electron/package.json 的 test 脚本重复列出契约：" + "、".join(duplicates))

    order = [
        CONTRACT_ORDER.index(name[: -len("-contract.js")])
        if name[: -len("-contract.js")] in CONTRACT_ORDER
        else len(CONTRACT_ORDER)
        for name in listed
        if name in contracts
    ]
    if order != sorted(order):
        problems.append(
            "契约执行顺序应保持 "
            + " → ".join(CONTRACT_ORDER)
            + "，当前为 " + " → ".join(listed)
        )

    for name in contracts:
        token = name[: -len(".js")].replace("-", "_").upper()
        text = (tests_dir / name).read_text(encoding="utf-8", errors="replace")
        if f"{token}: PASS" not in text:
            problems.append(f"{name} 缺少统一输出：console.log('{token}: PASS')")

    return problems, contracts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    platform_issues, files, debts = platform_problems()
    contract_issues, contracts = contract_problems()
    problems = platform_issues + contract_issues
    if problems:
        print("PLATFORM_GUARDS: FAIL")
        for item in problems:
            print(" -", item)
        return 1

    print(
        f"PLATFORM_GUARDS: PASS ({files} 个源文件，{len(contracts)} 个契约，"
        f"{debts} 处已登记欠账)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
