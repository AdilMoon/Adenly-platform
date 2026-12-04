"""Small integrity checks for money, metrics and evidence semantics."""
import json,math
from pathlib import Path
from datetime import datetime,timezone
from project_metrics import metrics
root=Path(__file__).resolve().parents[1]
read=lambda n:json.loads((root/'data'/n).read_text(encoding='utf-8'))
f=read('finance.json')
assert f['initial']==sum(f['capex'].values())
assert f['tco_3y']==f['initial']+3*sum(f['annual_opex'].values())
assert abs(f['year_1_expense']-sum(x['expense'] for x in f['monthly_budget']))<.01
assert f['break_even_mau_operating']==163
start=datetime(2026,12,1,tzinfo=timezone.utc);end=datetime(2026,12,8,tzinfo=timezone.utc)
assert metrics([],[],[],start,end)['change_failure_rate'] is None
sample=metrics([{'started_at':'2026-12-01T00:00:00Z','done_at':'2026-12-03T00:00:00Z'}],[{'environment':'production','status':'success','deployed_at':'2026-12-04T00:00:00Z','committed_at':'2026-12-03T00:00:00Z','caused_incident':True}],[{'started_at':'2026-12-04T00:00:00Z','restored_at':'2026-12-04T02:00:00Z'}],start,end)
assert sample['throughput']==1 and sample['cycle_mean_days']==2
assert sample['lead_time_median_hours']==24 and sample['change_failure_rate']==1
assert sample['failed_deployment_recovery_median_hours']==2
assert read('eval_baseline_results.json')['correct']==24
assert read('pm_report.json')['mode']=='template'
assert len(read('backlog.json'))==20 and len(read('risks.json'))==22
for p in (root/'notebooks').glob('*.ipynb'):
 for c in json.loads(p.read_text(encoding='utf-8'))['cells']:
  if c['cell_type']=='code':compile(''.join(c['source']),str(p),'exec')
assert sum(p.stat().st_size for p in (root/'dist').iterdir() if p.is_file())<250000
print('PASS: finance, missing-data semantics, metric fixture, evaluation, notebooks, static size')
