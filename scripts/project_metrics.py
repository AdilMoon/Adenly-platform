"""Real tracker/GitHub metrics. Missing evidence remains null, never zero."""
import argparse, json, os, statistics, urllib.request
from pathlib import Path
from datetime import datetime
def percentile(values,p):
    if not values:return None
    x=sorted(values);i=(len(x)-1)*p;lo=int(i);return x[lo]+(x[min(lo+1,len(x)-1)]-x[lo])*(i-lo)
def stamp(v):return datetime.fromisoformat(v.replace('Z','+00:00'))
def metrics(items,deployments,incidents,start,end):
    done=[i for i in items if i.get('done_at') and start<=stamp(i['done_at'])<end]
    cycles=[(stamp(i['done_at'])-stamp(i['started_at'])).total_seconds()/86400 for i in done if i.get('started_at')]
    deploy=[d for d in deployments if d.get('environment')=='production' and d.get('status')=='success' and start<=stamp(d['deployed_at'])<end]
    failed=[d for d in deploy if d.get('caused_incident') is True]
    lead=[(stamp(d['deployed_at'])-stamp(d['committed_at'])).total_seconds()/3600 for d in deploy if d.get('committed_at')]
    restores=[(stamp(i['restored_at'])-stamp(i['started_at'])).total_seconds()/3600 for i in incidents if i.get('restored_at') and start<=stamp(i['started_at'])<end]
    classification_available=bool(deploy) and all('caused_incident' in d for d in deploy)
    return {'throughput':len(done) if items else None,'cycle_mean_days':statistics.mean(cycles) if cycles else None,'cycle_p85_days':percentile(cycles,.85),'deployment_frequency_per_day':len(deploy)/((end-start).total_seconds()/86400) if deployments else None,'lead_time_median_hours':statistics.median(lead) if lead else None,'change_failure_rate':len(failed)/len(deploy) if classification_available else None,'failed_deployment_recovery_median_hours':statistics.median(restores) if restores else None,'sample_sizes':{'done':len(done),'cycle':len(cycles),'production_deployments':len(deploy),'lead_time':len(lead),'recoveries':len(restores)}}
def github(path):
    headers={'Accept':'application/vnd.github+json','User-Agent':'Adenly-PM/0.1'}
    if os.getenv('GITHUB_TOKEN'):headers['Authorization']='Bearer '+os.environ['GITHUB_TOKEN']
    return json.load(urllib.request.urlopen(urllib.request.Request('https://api.github.com/'+path,headers=headers),timeout=30))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--input',default='data/evidence.json');a.add_argument('--output',default='data/project_metrics.json');a.add_argument('--github-repo');args=a.parse_args()
    raw=json.loads(Path(args.input).read_text(encoding='utf-8'))
    if args.github_repo:
        # Download source facts. Workflow runs != production deployments; never substitute them.
        raw['github_issues']=github(f'repos/{args.github_repo}/issues?state=all&per_page=100');raw['github_workflows']=github(f'repos/{args.github_repo}/actions/runs?per_page=100');raw['github_deployments']=github(f'repos/{args.github_repo}/deployments?per_page=100')
        Path('data/github_snapshot.json').write_text(json.dumps(raw,ensure_ascii=False,indent=2),encoding='utf-8')
    out=metrics(raw.get('items',[]),raw.get('deployments',[]),raw.get('incidents',[]),stamp(raw['start']),stamp(raw['end']))
    Path(args.output).write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(out,ensure_ascii=False))
