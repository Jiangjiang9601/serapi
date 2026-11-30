# -*- coding: utf-8 -*-
"""Release readiness for the Serapi 2.0 Electron app.

Offline only: version single-source, Electron packaging/installer config,
optional dictionaries, data migration, release workflow and release notes.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(rel):
    with open(os.path.join(ROOT, rel), "r", encoding="utf-8") as f:
        return f.read()


def read_json(rel):
    return json.loads(read(rel))


# 1) Version is single-source and the compatibility shim points at it.
version_py = read(os.path.join("serapi_shared", "version.py"))
match = re.search(r'APP_VERSION\s*=\s*"([^"]+)"', version_py)
assert match, "serapi_shared/version.py missing APP_VERSION"
version = match.group(1)
assert re.fullmatch(r"\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?", version), version
assert "tag" in version_py.lower(), "version file must document tag/APP_VERSION"
assert "serapi_shared.version" in read(os.path.join("app", "version.py"))

# 2) Electron package: release scripts, icon, resources and NSIS settings.
pkg = read_json(os.path.join("electron", "package.json"))
assert pkg["version"] == version, (pkg["version"], version)
scripts = pkg["scripts"]
for name in ("build:sidecar", "dist", "dist:installer"):
    assert name in scripts, f"electron package missing script {name}"
build = pkg["build"]
assert build["win"]["icon"].endswith("app.ico")
assert any(item.get("from") == "../bridge" for item in build["extraResources"])
assert any(item.get("from") == "vendor/serapi-sidecar" for item in build["extraResources"])
assert any(item.get("to") == "sidecar/dictionaries" for item in build["extraResources"]), \
    "bundled dictionaries must ship with portable and installer builds"
assert any("workspace/**" == item for item in build["files"])
nsis = build["nsis"]
assert nsis["include"] == "installer/electron.nsh"
assert nsis["allowToChangeInstallationDirectory"] is True
assert nsis["installerIcon"].endswith("app.ico")
assert nsis["installerHeader"].endswith(".bmp") and nsis["installerSidebar"].endswith(".bmp")
assert "Setup" in nsis["artifactName"]

# 3) PyInstaller sidecar build and optional dictionary staging.
sidecar_build = read(os.path.join("electron", "scripts", "build-sidecar.cjs"))
for token in ["PyInstaller", "--onedir", "--hidden-import", "serapi_shared.assets", "sidecar.py"]:
    assert token in sidecar_build, f"build-sidecar.cjs missing {token!r}"
prep = read(os.path.join("electron", "scripts", "prepare-installer-dictionaries.cjs"))
assert "dictionaries" in prep and "cpSync" in prep

# 4) NSIS custom page installs dictionaries only when needed and detects existing files.
nsh = read(os.path.join("electron", "installer", "electron.nsh"))
for token in ["SerapiDictionariesPresent", "customPageAfterChangeDir",
              "customInstall", "File /r", "dictionaries", "SerapiDictPageCreate"]:
    assert token in nsh, f"electron.nsh missing {token!r}"
assert "ja-ja.ifo" in nsh, "installer must detect existing dictionary files"

# 5) User data: new .serapi path + one-time legacy migration.
userdata = read(os.path.join("serapi_shared", "userdata.py"))
for token in [".serapi", ".memodesk", "migrate_legacy_data", "MIGRATION_MARKER"]:
    assert token in userdata, f"userdata.py missing {token!r}"
assert "data_dir" in read(os.path.join("serapi_shared", "assets.py"))
assert ".serapi" in read(os.path.join("electron", "main.js"))
assert "serapi_shared.userdata" in read(os.path.join("electron", "sidecar.py"))

# 6) CI tag release builds Electron artifacts and attaches them.
workflow = read(os.path.join(".github", "workflows", "release.yml"))
version_match = re.search(r'APP_VERSION\s*=\s*"([^"]+)"', read(os.path.join("serapi_shared", "version.py")))
assert version_match, "APP_VERSION missing"
current_version = version_match.group(1)
# Artifact names must come from APP_VERSION, not from a literal version: the
# hardcoded form broke the release step on the next tag. The current version is
# still read here so a typo in version.py is caught by section 6 as well.
assert current_version, "APP_VERSION missing"
for token in ['"v*"', "APP_VERSION", "serapi_shared\\version.py", "npm run build:sidecar", "npm run dist",
              "npm run dist:installer", "softprops/action-gh-release",
              "electron/dist/Serapi ${{ env.APP_VERSION }}.exe",
              "electron/dist/Serapi-Setup-${{ env.APP_VERSION }}.exe"]:
    assert token in workflow, f"release.yml missing {token!r}"
assert re.search(r"\$wanted\s*-ne\s*\$env:APP_VERSION", workflow), \
    "CI must compare the tag (without v) with APP_VERSION"
assert f"Serapi {current_version}.exe" not in workflow, \
    "artifact names must not be hardcoded to the current version"
assert "tests\\test_*.py" in workflow and "tests\\test_*.js" in workflow, \
    "CI should discover all offline tests"

# 7) Release notes mention changes, contributors and the WebTrans delete limit.
notes = read(os.path.join("docs", "RELEASE_2.0.0.md"))
for token in ["更新内容", "贡献者", "Mameko230", "Guan Wei", "HTTP 405", "WebTrans"]:
    assert token in notes, f"release notes missing {token!r}"
assert "Serapi-Setup-2.0.0.exe" in notes

# 8) Legacy updater still uses the single version source.
assert "APP_VERSION" in read(os.path.join("app", "updater.py"))
assert "APP_VERSION" in read(os.path.join("app", "overlays.py"))

print("RELEASE_READY_TEST: PASS (offline only)")
