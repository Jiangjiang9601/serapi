# -*- coding: utf-8 -*-
"""PyQt6 compatibility shim: canonical implementation lives in serapi_shared.assets."""
from serapi_shared.assets import *  # noqa: F401,F403
from serapi_shared import assets as _shared

for _name, _value in vars(_shared).items():
    if not _name.startswith("__"):
        globals()[_name] = _value
