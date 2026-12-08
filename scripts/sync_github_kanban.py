"""Sync data/kanban_15_weeks.json to GitHub labels, weekly milestones and issues.

Usage:
  python scripts/sync_github_kanban.py --dry-run
  python scripts/sync_github_kanban.py --sync-rest
  python scripts/sync_github_kanban.py --sync-project-v2   # needs a token with the `project` scope

Token: GITHUB_PROJECT_TOKEN / GITHUB_TOKEN, else Git Credential Manager. It is never printed.
"""
import json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'data' / 'kanban_15_weeks.json').read_text(encoding='utf-8'))
REPO = DATA['repo']
API = f'https://api.github.com/repos/{REPO}'
BLOB = f'https://github.com/{REPO}/blob/main/'
STATUSES = ['Backlog', 'Ready (DoR)', 'In Progress', 'Review', 'Done (DoD)']
PHASES = [(1, 4, 'phase:1-инициация'), (5, 8, 'phase:2-планирование'), (9, 11, 'phase:3-поставка'), (12, 15, 'phase:4-ии-ценность')]
LABEL_COLORS = {'type': '0e8a16', 'phase': '5319e7', 'kanban': '1d76db', 'prio': 'b60205', 'team': 'fbca04', 'week': 'c5def5'}
TYPES = ['feat', 'fix', 'docs', 'lab', 'risk', 'ai', 'nfr']
PRIOS = ['P0', 'P1', 'P2']
PRIO_COLOR = {'P0': 'b60205', 'P1': 'd93f0b', 'P2': 'fbca04'}


def tag(card):
    n = int(card['key'][2:4]); k = int(card['key'][-1])
    return n, k, f'[ЛЗ-{n:02d} · Нед. {n:02d} · {k}/4]'


def release(week):
    return 'MVP' if week <= 8 else 'R2' if week <= 12 else 'R3'


def phase(week):
    return next(name for a, b, name in PHASES if a <= week <= b)


def validate():
    cards, errs = DATA['cards'], []
    keys = [c['key'] for c in cards]
    if len(DATA['weeks']) != 15: errs.append('weeks != 15')
    if len(cards) != 60 or len(set(keys)) != 60: errs.append('cards != 60 unique')
    for w in range(1, 16):
        if sum(1 for c in cards if int(c['key'][2:4]) == w) != 4: errs.append(f'week {w} needs 4 cards')
        if not (ROOT / 'labs' / DATA['weeks'][w - 1]['folder']).is_dir(): errs.append(f'folder missing for week {w}')
    count = {s: sum(1 for c in cards if c['status'] == s) for s in STATUSES}
    if count['In Progress'] > 3: errs.append('WIP In Progress > 3')
    if count['Review'] > 2: errs.append('WIP Review > 2')
    for c in cards:
        if c['status'] not in STATUSES: errs.append(f"{c['key']}: bad status")
        if c['priority'] not in PRIOS: errs.append(f"{c['key']}: bad priority")
        if not c['artifacts']: errs.append(f"{c['key']}: no artifacts")
        for a in c['artifacts']:
            if not (ROOT / a).exists(): errs.append(f"{c['key']}: missing {a}")
    return count, errs


def token():
    t = os.environ.get('GITHUB_PROJECT_TOKEN') or os.environ.get('GITHUB_TOKEN')
    if t: return t
    out = subprocess.run(['git', 'credential', 'fill'], input='protocol=https\nhost=github.com\n\n', capture_output=True, text=True, encoding='utf-8', env={**os.environ, 'GCM_INTERACTIVE': 'never'}).stdout
    for line in out.splitlines():
        if line.startswith('password='): return line[9:]
    sys.exit('GitHub token not found')


def call(url, method='GET', body=None, tok=None):
    for attempt in range(6):
        req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None,
                                     headers={'Authorization': f'Bearer {tok}', 'Accept': 'application/vnd.github+json', 'User-Agent': 'adenly-kanban-sync', 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                raw = r.read(); return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as e:
            if e.code in (403, 429) and attempt < 5:
                time.sleep(int(e.headers.get('Retry-After') or 30)); continue
            sys.exit(f'HTTP {e.code} {method} {url}: {e.read().decode("utf-8", "replace")[:300]}')
    sys.exit('retries exhausted')


def paged(path, tok, extra=''):
    out, page = [], 1
    while True:
        chunk = call(f'{API}/{path}?per_page=100&page={page}{extra}', tok=tok)
        out += chunk
        if len(chunk) < 100: return out
        page += 1


def labels_catalog():
    cat = {t: (LABEL_COLORS['type'], 'Тип задачи') for t in TYPES}
    cat.update({p: (PRIO_COLOR[p], 'Приоритет') for p in PRIOS})
    cat.update({n: (LABEL_COLORS['phase'], 'Фаза курса') for _, _, n in PHASES})
    cat.update({f'kanban:{s}': (LABEL_COLORS['kanban'], 'Колонка Kanban') for s in STATUSES})
    cat.update({f"team:{m['name']}": (LABEL_COLORS['team'], m['role']) for m in DATA['team'].values()})
    cat.update({f'неделя-{n:02d}': (LABEL_COLORS['week'], f'Неделя {n}') for n in range(1, 16)})
    return cat


def milestone_text(w):
    base = f"labs/{w['folder']}"
    return (f"**{w['ro']}** · {w['goal']}\n\n- Отчёт: {BLOB}{base}/README.md\n- Артефакты: {BLOB}{base}/artifacts\n"
            f"- Лид по RACI: {DATA['team']['1']['name']}")


def issue_body(c):
    n, k, _ = tag(c); w = DATA['weeks'][n - 1]; m = DATA['team'][str(k)]
    done = c['status'] == 'Done (DoD)'; ck = len(c['checklist']) if done else c.get('ck', 0)
    items = '\n'.join(f"- [{'x' if i < ck else ' '}] {t}" for i, t in enumerate(c['checklist']))
    arts = '\n'.join(f"- [{a}]({BLOB}{urllib.parse.quote(a)})" for a in c['artifacts'])
    return (f"| Поле | Значение |\n| --- | --- |\n| Неделя / ЛЗ | {n} · {w['title']} ({w['ro']}) |\n| Ответственный | {m['name']} — {m['role']} |\n"
            f"| Колонка | {c['status']} |\n| Приоритет | {c['priority']} |\n| Оценка | {c['estimate']} |\n| Релиз | {release(n)} |\n\n"
            f"{c['summary']}\n\n### Чек-лист\n{items}\n\n### Артефакты\n{arts}\n\n### Критерий приёмки\n{c['acceptance']}\n\n"
            f"_Ключ: {c['key']}. Статус отражает фактическое состояние; не проведённые интервью, спринты, внешнее UAT и защита остаются открытыми._")


def sync_rest():
    tok = token()
    existing = {l['name']: l for l in paged('labels', tok)}
    for name, (color, desc) in labels_catalog().items():
        body = {'name': name, 'color': color, 'description': desc[:100]}
        if name in existing: call(f"{API}/labels/{urllib.parse.quote(name)}", 'PATCH', {'color': color, 'description': desc[:100]}, tok)
        else: call(f'{API}/labels', 'POST', body, tok)
    ms = {m['title']: m for m in paged('milestones', tok, '&state=all')}
    mnum = {}
    for w in DATA['weeks']:
        title = f"Неделя {w['week']:02d} · ЛЗ {w['week']:02d} — {w['title']}"
        body = {'title': title, 'description': milestone_text(w), 'state': 'open'}
        mnum[w['week']] = (call(f"{API}/milestones/{ms[title]['number']}", 'PATCH', body, tok) if title in ms else call(f'{API}/milestones', 'POST', body, tok))['number']
    issues = [i for i in paged('issues', tok, '&state=all') if 'pull_request' not in i]
    by_tag = {}
    for i in issues:
        by_tag[i['title'].split(']')[0] + ']'] = i
    for c in DATA['cards']:
        n, k, tg = tag(c); m = DATA['team'][str(k)]
        labs = [*c['types'], c['priority'], phase(n), f"kanban:{c['status']}", f"team:{m['name']}", f'неделя-{n:02d}']
        body = {'title': f"{tg} {c['title']}", 'body': issue_body(c), 'labels': labs, 'milestone': mnum[n], 'assignees': [m['assignee']]}
        cur = by_tag.get(tg)
        if cur: res = call(f"{API}/issues/{cur['number']}", 'PATCH', body, tok)
        else: res = call(f'{API}/issues', 'POST', body, tok); time.sleep(1.0)
        want = 'closed' if c['status'] == 'Done (DoD)' else 'open'
        if res.get('state') != want:
            call(f"{API}/issues/{res['number']}", 'PATCH', {'state': want, **({'state_reason': 'completed'} if want == 'closed' else {})}, tok)
        print(c['key'], res['number'], want)
    all_i = [i for i in paged('issues', tok, '&state=all') if 'pull_request' not in i]
    print('milestones', len(mnum), 'issues', len(all_i), 'open', sum(i['state'] == 'open' for i in all_i), 'closed', sum(i['state'] == 'closed' for i in all_i))


def gql(query, variables, tok):
    r = call('https://api.github.com/graphql', 'POST', {'query': query, 'variables': variables}, tok)
    if r.get('errors'): sys.exit('GraphQL: ' + r['errors'][0].get('message', '')[:300])
    return r['data']


def sync_project_v2():
    tok = token()
    if 'project' not in (os.environ.get('GITHUB_PROJECT_SCOPES') or 'project'):
        sys.exit('needs a token with the project scope')
    owner = gql('query{viewer{id login}}', {}, tok)['viewer']
    title = 'Adenly — Kanban Dashboard (15 недель · ЛЗ 01–15)'
    proj = gql('mutation($o:ID!,$t:String!){createProjectV2(input:{ownerId:$o,title:$t}){projectV2{id url}}}', {'o': owner['id'], 't': title}, tok)['createProjectV2']['projectV2']
    repo_id = call(API, tok=tok)['node_id']
    gql('mutation($p:ID!,$r:ID!){linkProjectV2ToRepository(input:{projectId:$p,repositoryId:$r}){repository{id}}}', {'p': proj['id'], 'r': repo_id}, tok)
    fields = gql('query($p:ID!){node(id:$p){...on ProjectV2{fields(first:20){nodes{...on ProjectV2SingleSelectField{id name options{id name}}}}}}}', {'p': proj['id']}, tok)['node']['fields']['nodes']
    status = next(f for f in fields if f and f.get('name') == 'Status')
    opt = {o['name']: o['id'] for o in status['options']}
    for i in [i for i in paged('issues', tok, '&state=all') if 'pull_request' not in i]:
        cur = next((s for s in STATUSES if f'kanban:{s}' in [l['name'] for l in i['labels']]), None)
        item = gql('mutation($p:ID!,$c:ID!){addProjectV2ItemById(input:{projectId:$p,contentId:$c}){item{id}}}', {'p': proj['id'], 'c': i['node_id']}, tok)['addProjectV2ItemById']['item']['id']
        if cur and cur in opt:
            gql('mutation($p:ID!,$i:ID!,$f:ID!,$o:String!){updateProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f,value:{singleSelectOptionId:$o}}){projectV2Item{id}}}', {'p': proj['id'], 'i': item, 'f': status['id'], 'o': opt[cur]}, tok)
    print(proj['url'])


if __name__ == '__main__':
    arg = sys.argv[1] if len(sys.argv) > 1 else '--dry-run'
    count, errs = validate()
    if errs:
        print('\n'.join(errs)); sys.exit(1)
    print('OK: 15 weeks, 60 cards,', count)
    if arg == '--sync-rest': sync_rest()
    elif arg == '--sync-project-v2': sync_project_v2()
