import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))

import json

import architecture_check as ac


def _tools(tmp_path, files):
    d = tmp_path / "tools"
    d.mkdir()
    for name, body in files.items():
        (d / name).write_text(body)
    return d


def test_new_file_with_direct_env_is_a_regression(tmp_path):
    d = _tools(tmp_path, {"new_tool.py": "import os\nx = os.environ['K']\n"})
    cur = ac.scan(d)
    assert ac.regressions(cur, {}) == [
        "new_tool.py: env count 1 exceeds baseline 0 (use tools/config.py)"
    ]


def test_existing_file_at_baseline_passes_and_above_fails(tmp_path):
    d = _tools(tmp_path, {"old.py": "import requests\nrequests.get('u')\nrequests.post('u')\n"})
    cur = ac.scan(d)
    assert ac.regressions(cur, {"old.py": {"http": 2}}) == []
    assert len(ac.regressions(cur, {"old.py": {"http": 1}})) == 1


def test_shared_modules_are_exempt(tmp_path):
    d = _tools(tmp_path, {"config.py": "import os\nos.environ\n", "reliability.py": "requests.get(1)\n"})
    assert ac.scan(d) == {}


def test_getenv_and_other_http_verbs_are_caught(tmp_path):
    d = _tools(tmp_path, {"t.py": "os.getenv('A')\nrequests.delete(u)\nrequests.request('GET', u)\n"})
    assert ac.scan(d)["t.py"] == {"env": 1, "http": 2}


def test_update_never_raises_a_baseline(tmp_path):
    cur = {"a.py": {"env": 5}}
    assert ac.lowered(cur, {"a.py": {"env": 3}}) == {"a.py": {"env": 3}}
    assert ac.lowered(cur, {}) == {}  # a new file cannot be grandfathered by --update
    assert ac.lowered({"a.py": {"env": 1}}, {"a.py": {"env": 3}}) == {"a.py": {"env": 1}}


def test_skill_present_in_only_one_harness_fails(tmp_path):
    for root, name in ((".claude", "only-claude"), (".agents", "both"), (".claude", "both")):
        p = tmp_path / root / "skills" / name
        p.mkdir(parents=True)
        (p / "SKILL.md").write_text("x")
    assert ac.skill_drift(tmp_path) == ["skill only-claude exists only in .claude/skills"]


def test_committed_baseline_matches_the_repo():
    assert ac.regressions(ac.scan(), ac.load_baseline()) == []
    json.dumps(ac.load_baseline())


def test_foundation_importing_a_job_at_module_level_is_a_violation(tmp_path):
    d = _tools(tmp_path, {"config.py": "import daily_brief\n", "daily_brief.py": "x = 1\n"})
    assert ac.layer_violations(d) == ["config.py: foundation module imports upward at module level: daily_brief"]


def test_client_importing_a_job_is_a_violation_but_client_to_client_is_fine(tmp_path):
    d = _tools(tmp_path, {
        "x_client.py": "from y_oauth import t\nimport weekly_report\n",
        "y_oauth.py": "x = 1\n",
        "weekly_report.py": "x = 1\n",
    })
    assert ac.layer_violations(d) == ["x_client.py: client module imports upward at module level: weekly_report"]


def test_deferred_imports_inside_functions_are_not_counted(tmp_path):
    d = _tools(tmp_path, {"log.py": "def smoke():\n    import daily_brief\n", "daily_brief.py": "x = 1\n"})
    assert ac.layer_violations(d) == []


def test_import_inside_module_level_try_is_still_counted(tmp_path):
    d = _tools(tmp_path, {"log.py": "try:\n    import daily_brief\nexcept ImportError:\n    pass\n", "daily_brief.py": ""})
    assert len(ac.layer_violations(d)) == 1


def test_real_repo_has_no_layer_violations():
    assert ac.layer_violations() == []


def test_broad_except_forms_are_counted(tmp_path):
    body = (
        "try:\n    a()\nexcept Exception:\n    pass\n"
        "try:\n    a()\nexcept Exception as exc:\n    pass\n"
        "try:\n    a()\nexcept (ValueError, Exception):\n    pass\n"
        "try:\n    a()\nexcept BaseException:\n    pass\n"
        "try:\n    a()\nexcept:\n    pass\n"
    )
    d = _tools(tmp_path, {"t.py": body})
    assert ac.scan(d)["t.py"] == {"except": 5}


def test_specific_excepts_and_comments_are_not_counted(tmp_path):
    body = (
        "try:\n    a()\nexcept ValueError:\n    pass\n"
        "try:\n    a()\nexcept (OSError, KeyError) as exc:\n    pass\n"
        "# except Exception: is discussed here\n"
        "x = 'except Exception:'\n"
    )
    assert ac.scan(_tools(tmp_path, {"t.py": body})) == {}


def test_new_broad_except_in_a_clean_file_is_a_regression(tmp_path):
    d = _tools(tmp_path, {"t.py": "try:\n    a()\nexcept Exception:\n    pass\n"})
    assert ac.regressions(ac.scan(d), {}) == [
        "t.py: except count 1 exceeds baseline 0 (catch the specific exception you can handle)"
    ]


def test_stderr_print_is_a_regression_but_a_stdout_result_print_is_not(tmp_path):
    d = _tools(tmp_path, {
        "a.py": "import sys\nprint('result')\nprint('done', file=sys.stdout)\n",
        "b.py": "import sys\nprint(f'oops {exc}', file=sys.stderr)\nprint('x', file = sys.stderr)\n",
    })
    cur = ac.scan(d)
    assert "a.py" not in cur
    assert cur["b.py"] == {"stderr": 2}
    assert ac.regressions(cur, {}) == [
        "b.py: stderr count 2 exceeds baseline 0 (log through tools/log.py, which redacts secrets)"
    ]
