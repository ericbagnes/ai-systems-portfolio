import importlib.util
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import engine
import import_scan


def scope():
    result=json.loads((ROOT/'fixtures/scope.json').read_text())
    result['assets']=['https://client.example.test/']
    return result


def test_nuclei_import_omits_raw_requests_cookies_and_query_secrets():
    raw=json.dumps({'template-id':'fixture-header','matched-at':'https://client.example.test/?token=PRIVATE_QUERY',
                    'info':{'name':'Header observation','severity':'low'},'request':'PRIVATE_REQUEST','response':'PRIVATE_RESPONSE'})
    bundle=import_scan.normalize(raw,'nuclei',scope())
    report=engine.assess(scope(),bundle)
    assert report['findings'][0]['validation']=='imported_scanner_alert_not_reproduced'
    serialized=json.dumps(bundle)+json.dumps(report)
    assert all(value not in serialized for value in ('PRIVATE_QUERY','PRIVATE_REQUEST','PRIVATE_RESPONSE'))


def test_zap_import_preserves_vendor_risk_label_without_claiming_reproduction():
    raw=json.dumps({'site':[{'alerts':[{'pluginid':'10020','name':'Frame header missing','riskcode':'1',
                'instances':[{'uri':'https://client.example.test/'}]}]}]})
    report=engine.assess(scope(),import_scan.normalize(raw,'zap',scope()))
    assert report['findings'][0]['severity']=='low'
    assert report['findings'][0]['review_status']=='analyst_review_required'


def test_exports_cannot_cross_engagement_scope():
    raw=json.dumps({'template-id':'fixture','matched-at':'https://another-client.example.test/',
                    'info':{'name':'Fixture','severity':'high'}})
    with pytest.raises(ValueError,match='out-of-scope'):
        import_scan.normalize(raw,'nuclei',scope())


def test_empty_report_is_not_treated_as_a_clean_scan():
    with pytest.raises(ValueError,match='empty export'):
        import_scan.normalize('{"site":[]}','zap',scope())


def test_import_does_not_upgrade_missing_alerts_to_resolved():
    raw=json.dumps({'template-id':'fixture','matched-at':'https://client.example.test/',
                    'info':{'name':'Fixture','severity':'high'}})
    before=engine.assess(scope(),import_scan.normalize(raw,'nuclei',scope()))
    after={**before,'findings':[],'coverage':[]}
    result=engine.compare(before,after)
    assert result['resolved_in_supplied_evidence']==[]
    assert len(result['not_retested'])==1
