from dulwich import porcelain
from dulwich.repo import Repo

r = Repo(r'C:\Users\Admin\Documents\GitHub\serapi')
porcelain.add(r, ['.'])
print(porcelain.commit(
    r,
    b'refactor: move the page bridge out of the PyQt6 app tree\n\n'
    b'- canonical page JS/page_rules/lint now live in bridge/\n'
    b'- Electron APP_DIR and packaged extraResources point at bridge/\n'
    b'- PyQt6 bridge.py and legacy Serapi.spec read bridge/ too\n'
    b'- sidecar split already removed app/ from its PyInstaller bundle\n'
    b'- packaged smoke confirms bridge injection with resources/bridge and no\n'
    b'  resources/app; 78/78 tests pass\n'
    b'- docs updated; remaining retirement task is deleting PyQt6 UI and tests\n',
    author=b'Mameko230 <1615458392@qq.com>',
    committer=b'Mameko230 <1615458392@qq.com>',
))
