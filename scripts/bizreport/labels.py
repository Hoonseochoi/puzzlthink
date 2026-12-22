"""Korean names, taken from scripts/report/make_report.py so there is one list to keep up to date."""
import ast
import os

_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "report", "make_report.py"), encoding="utf-8").read()
_tables = {n.targets[0].id: ast.literal_eval(n.value) for n in ast.parse(_src).body
           if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name) and n.targets[0].id in ("GAME_KO", "UNIT_KO", "COUNTRY_KO", "CH_KO")}
GAME_KO = {**_tables["GAME_KO"], "missing_study": "퍼즐 크라임", "region_war": "지역대전"}
UNIT_KO = _tables["UNIT_KO"]
COUNTRY_KO = _tables["COUNTRY_KO"]
