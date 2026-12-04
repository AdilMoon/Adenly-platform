"""Reproducible calculations for Adenly. Run from the project root."""
import csv, json, math, random, statistics
from pathlib import Path
from datetime import datetime, timedelta, timezone
ROOT=Path(__file__).resolve().parents[1]; DATA=ROOT/'data'
def save(name,value): (DATA/name).write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding='utf-8')
def finance():
    # Planning assumptions, KZT. Student cash spending is separate from economic labor cost.
    capex={'development':640*2500,'content':120*2000,'design':60*2500,'testing':60*2000,'training':40000}
    yearly={'infrastructure':12*20000,'support':12*30000,'content_updates':12*15000,'licenses':0}
    initial=sum(capex.values());opex=sum(yearly.values());benefits=[1200000,3000000,4800000];tco=initial+3*opex
    sensitivity=[]
    for name,cost_factor,effect_factor in [('База',1,1),('Затраты +30%',1.3,1),('Эффект 50%',1,.5),('Оба отклонения',1.3,.5)]:
        cost=tco*cost_factor;effect=sum(benefits)*effect_factor;sensitivity.append({'scenario':name,'tco':cost,'benefit':effect,'roi_percent':round((effect-cost)/cost*100,2)})
    cashflow=[-initial]+[x-opex for x in benefits];cum=-initial;payback=None
    for year,flow in enumerate(cashflow[1:],1):
        if cum<0<=cum+flow:payback=round((year-1)+(-cum)/flow,3)
        cum+=flow
    months=[]
    users=[50,75,100,150,200,300,400,550,700,850,1000,1200]
    for m,u in enumerate(users,1):
        dev=initial/4 if m<=4 else 0;fixed=65000;variable=u*50;paid=u*.15;revenue=paid*3000
        months.append({'month':m,'mau':u,'development':dev,'infra':20000,'support':30000,'content':15000,'variable_cost':variable,'expense':dev+fixed+variable,'revenue':revenue,'balance':revenue-dev-fixed-variable})
    host=[{'option':'Публичное облако, плановая конфигурация','setup':0,'monthly':20000,'labor_monthly':30000}, {'option':'Собственный сервер, допущение','setup':350000,'monthly':12000,'labor_monthly':50000},{'option':'Открытый стек на VPS, DO 2 GiB','setup':0,'monthly':12*500*1.2+3000,'labor_monthly':35000}]
    for h in host:h['three_year_total']=h['setup']+36*(h['monthly']+h['labor_monthly'])
    result={'currency':'KZT','assumptions':{'hour_dev':2500,'fx_usd_kzt':500,'discount':.15,'mau_paid_share':.15,'subscription':3000,'variable_per_mau':50,'all_rates_except_cited_vps_are_assumptions':True},'capex':capex,'annual_opex':yearly,'initial':initial,'annual_opex_total':opex,'benefits':benefits,'tco_3y':tco,'roi_percent':sensitivity[0]['roi_percent'],'npv':round(sum(v/(1.15**i) for i,v in enumerate(cashflow)),2),'payback_years':payback,'sensitivity':sensitivity,'monthly_budget':months,'year_1_expense':sum(m['expense'] for m in months),'break_even_mau_operating':math.ceil(65000/(.15*3000-50)),'break_even_mau_including_capex_36m':math.ceil((65000+initial/36)/(.15*3000-50)),'hosting':host}
    # Monthly adoption model is a separate scenario from the 3-year value model.
    save('finance.json',result);return result
def monte_carlo():
    issues=json.loads((DATA/'reference_issues.json').read_text(encoding='utf-8'));issues=[i for i in issues if 'pull_request' not in i and i.get('closed_at')]
    dates=[datetime.fromisoformat(i['closed_at'].replace('Z','+00:00')) for i in issues]
    end=max(dates).date();end-=timedelta(days=end.weekday());start=end-timedelta(weeks=25)
    # Last partial week deliberately excluded. Zero-throughput weeks retained.
    counts=[sum(start+timedelta(weeks=w)<=d.date()<start+timedelta(weeks=w+1) for d in dates) for w in range(25)]
    rng=random.Random(20261204);durations=[];N=sum(x['status']=='Planned' for x in json.loads((DATA/'backlog.json').read_text(encoding='utf-8')))
    if sum(counts)==0:raise ValueError('No reference throughput')
    for _ in range(10000):
        remaining=N;weeks=0
        while remaining>0 and weeks<2000:remaining-=rng.choice(counts);weeks+=1
        durations.append(weeks)
    ordered=sorted(durations);ps={f'P{p}':ordered[math.ceil(p/100*len(ordered))-1] for p in (50,70,85,95)}
    reference=[{'number':i['number'],'url':i['html_url'],'closed_at':i['closed_at']} for i in issues if start<=datetime.fromisoformat(i['closed_at'].replace('Z','+00:00')).date()<end]
    result={'source':'https://api.github.com/repos/pallets/flask/issues?state=closed&per_page=100&sort=updated&direction=desc','reference_repository':'pallets/flask','not_adenly_history':True,'sample_censoring_warning':'Updated-sorted first 100 records, not a complete census of all closed issues. Illustrative reference class only; no calibration to Adenly.','backlog_items':N,'seed':20261204,'runs':10000,'weeks_start':str(start),'weeks_end_exclusive':str(end),'weekly_throughput':counts,'percentiles_weeks':ps,'reference_count':len(reference),'reference':reference}
    save('forecast.json',result)
    import matplotlib;matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    plt.rcParams.update({'font.family':'DejaVu Sans','font.size':11})
    fig,axs=plt.subplots(1,2,figsize=(11,4));axs[0].hist(durations,bins=30,color='#8871cd',edgecolor='white');axs[0].set(xlabel=f'Weeks to finish {N} items',ylabel='Simulation count',title='Reference-class forecast, 10,000 runs');axs[1].plot(ordered,[(i+1)/len(ordered) for i in range(len(ordered))],color='#635bff');axs[1].axhline(.85,ls='--',color='#d27b60');axs[1].set(xlabel='Weeks',ylabel='Cumulative probability',ylim=(0,1),title='Probability of completion');fig.tight_layout();fig.savefig(DATA/'forecast.png',dpi=180);plt.close(fig)
    return result
def wsjf():
    items=[('Резервная копия прогресса',8,8,8,3),('Первый интерактивный урок',13,13,8,5),('Повторение слов',13,8,5,5),('Проверка учебного контента',8,8,13,5),('Мобильный интерфейс',8,8,5,5),('Доступность клавиатуры',8,5,8,5),('Личная статистика',5,5,3,3),('Синхронизация аккаунта',8,3,8,13),('Разговорный ИИ-тренер',8,3,3,13),('Платные подписки',5,1,3,13)]
    rows=[{'initiative':n,'business':b,'urgency':u,'risk_reduction':r,'size':s,'wsjf':round((b+u+r)/s,2),'basis':'Экспертные учебные баллы; не результаты голосования команды'} for n,b,u,r,s in items];rows.sort(key=lambda x:-x['wsjf']);save('wsjf.json',rows);return rows
if __name__=='__main__':
    f=finance();m=monte_carlo();w=wsjf();print(json.dumps({'tco':f['tco_3y'],'roi':f['roi_percent'],'npv':f['npv'],'payback_years':f['payback_years'],'break_even_mau':f['break_even_mau_operating'],'forecast':m['percentiles_weeks'],'reference_count':m['reference_count']},ensure_ascii=False))
