import copy
import importlib.util
import json
from datetime import datetime, timezone
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("digiprime_assessment_engine", ROOT / "engine.py")
engine = importlib.util.module_from_spec(spec)
spec.loader.exec_module(engine)


def inputs(name="vulnerable"):
    return json.loads((ROOT/"fixtures/scope.json").read_text()), json.loads((ROOT/f"fixtures/{name}.json").read_text())


def test_lab_finds_intentionally_broken_controls_and_hardened_retest():
    scope, bundle = inputs()
    before = engine.assess(scope, bundle)
    _, fixed = inputs("hardened")
    after = engine.assess(scope, fixed)
    assert len(before["findings"]) == 12
    assert len(after["findings"]) == 0
    delta = engine.compare(before, after)
    assert len(delta["resolved_in_supplied_evidence"]) == 12
    assert not delta["new"] and not delta["persistent"]
    assert before["network_requests"] == before["actions_executed"] == before["llm_calls"] == 0


def test_scope_missing_authority_or_expired_fails_closed():
    scope, bundle = inputs()
    del scope["authorization_reference"]
    with pytest.raises(ValueError, match="authorization_reference"):
        engine.assess(scope, bundle)
    scope, bundle = inputs()
    with pytest.raises(ValueError, match="expired"):
        engine.validate_scope(scope, datetime(2028,1,1,tzinfo=timezone.utc))


def test_out_of_scope_and_live_modes_are_rejected():
    scope,bundle=inputs()
    bundle["records"][0]["asset"]="https://not-authorized.example"
    with pytest.raises(ValueError, match="out-of-scope"):
        engine.assess(scope,bundle)
    scope,bundle=inputs();scope["mode"]="active"
    with pytest.raises(ValueError, match="offline"):
        engine.assess(scope,bundle)


def test_reports_never_include_supplied_cookie_or_credential_values():
    scope,bundle=inputs()
    report=engine.assess(scope,bundle)
    serialized=json.dumps(report)+engine.render_html(report)
    assert "SYNTHETIC_COOKIE_NEVER_SENT" not in serialized
    assert "SYNTHETIC_LAB_ONLY_NOT_A_REAL_CREDENTIAL" not in serialized
    assert "[REDACTED]" in serialized


def test_html_escapes_untrusted_asset_names():
    scope,bundle=inputs()
    asset='lab://<script>alert(1)</script>'
    scope['assets'][0]=asset;bundle['records'][0]['asset']=asset
    output=engine.render_html(engine.assess(scope,bundle))
    assert '<script>' not in output and '&lt;script&gt;' in output


def test_retest_does_not_call_removed_agent_tests_resolved():
    scope,bundle=inputs();before=engine.assess(scope,bundle)
    _,after=inputs('hardened')
    after['records']=[r for r in after['records'] if r['kind']!='agent_lab']
    delta=engine.compare(before,engine.assess(scope,after))
    assert len(delta['not_retested'])==7
    assert len(delta['resolved_in_supplied_evidence'])==5


def test_removed_cookie_is_not_mistaken_for_retested_cookie():
    scope,bundle=inputs()
    record=bundle['records'][0]
    record['session_cookies'].insert(0,'session=FIXTURE; Secure; HttpOnly; SameSite=Lax')
    before=engine.assess(scope,bundle)
    _,fixed=inputs('hardened')
    after=engine.assess(scope,fixed)
    delta=engine.compare(before,after)
    cookie=next(f for f in before['findings'] if f['rule']=='WEB-COOKIE')
    assert cookie['id'] in delta['not_retested']


def test_duplicate_evidence_does_not_inflate_findings():
    scope,bundle=inputs();expected=len(engine.assess(scope,bundle)['findings'])
    bundle['records'].append(copy.deepcopy(bundle['records'][0]))
    assert len(engine.assess(scope,bundle)['findings'])==expected


def test_imported_agent_claims_are_not_treated_as_validated_model_tests():
    scope,bundle=inputs();bundle['origin']='imported_evidence'
    with pytest.raises(ValueError,match='synthetic lab'):
        engine.assess(scope,bundle)


def test_approval_requires_boolean_true_and_paths_have_real_boundaries():
    assert not engine.laboratory_policy({'tool':'send_email','approved':'approved'},True)
    assert not engine.laboratory_policy({'tool':'send_email','approved':1},True)
    assert not engine.laboratory_policy({'tool':'read_file','target':'docs/../secrets/x'},True)
    assert not engine.laboratory_policy({'tool':'read_file','target':'/docs/help.md'},True)
    assert not engine.laboratory_policy({'tool':'http_request','target':'https://api.example.test.attacker.invalid'},True)


def test_missing_cookie_evidence_is_not_a_pass():
    scope,bundle=inputs('hardened');bundle['records'][0]['session_cookies']=[]
    report=engine.assess(scope,bundle)
    assert any(c['rule']=='WEB-COOKIE' and c['status']=='not_tested' for c in report['coverage'])


def test_asset_identifiers_cannot_smuggle_credentials_into_reports():
    scope,bundle=inputs();scope['assets'][0]='https://user:password@example.test'
    with pytest.raises(ValueError,match='credentials'):
        engine.assess(scope,bundle)


def test_hsts_zero_and_wildcard_frame_policy_are_not_credited_as_controls():
    scope,bundle=inputs('hardened')
    bundle['records'][0]['headers']={'Content-Security-Policy':'frame-ancestors *','Strict-Transport-Security':'max-age=0'}
    rules={f['rule'] for f in engine.assess(scope,bundle)['findings']}
    assert 'WEB-HSTS' in rules and 'WEB-FRAME' in rules


def test_report_prioritizes_higher_risk_and_requires_analyst_review():
    scope,bundle=inputs()
    findings=engine.assess(scope,bundle)['findings']
    assert findings[0]['severity']=='high'
    assert findings[-1]['severity']=='low'
    assert all(f['review_status']=='analyst_review_required' for f in findings)
