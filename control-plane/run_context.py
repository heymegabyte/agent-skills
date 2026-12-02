"""Bounded local context and report contracts; git/files/GitHub remain canonical."""
import json,re,time
from pathlib import Path

CONTROL_ENV = {'GITHUB_ENV','GITHUB_PATH','GITHUB_OUTPUT','GITHUB_STEP_SUMMARY','GITHUB_STATE',
               'GITHUB_TOKEN','GH_TOKEN','ACTIONS_RUNTIME_TOKEN','ACTIONS_ID_TOKEN_REQUEST_TOKEN'}

def child_environment(env):
    return {k:v for k,v in env.items() if k not in CONTROL_ENV}

def validate_report(data):
    if not isinstance(data,dict):raise ValueError('Completion report must be an object')
    result={}
    if 'completionState' in data:
        state = data['completionState']
        if state not in ('in_progress', 'complete'):
            raise ValueError('Invalid completion report state')
        result['completionState'] = state
    for key in ('majorActions','warnings','nextActions'):
        items=data.get(key,[])
        if not isinstance(items,list) or len(items)>100 or any(not isinstance(x,str) or len(x)>4000 for x in items):
            raise ValueError('Invalid completion report field: '+key)
        result[key]=items
    tests=data.get('tests',[])
    if not isinstance(tests,list) or len(tests)>100:raise ValueError('Invalid tests list')
    result['tests']=[]
    for test in tests:
        if not isinstance(test,dict) or any(not isinstance(test.get(k,''),str) for k in ('command','status','evidence')):raise ValueError('Invalid test evidence')
        check = {key: test.get(key, '')[:4000] for key in ('command', 'status', 'evidence')}
        for key in ('exit_code', 'expected_exit_code'):
            if key in test:
                value = test[key]
                if type(value) is not int or abs(value) > 2**53 - 1:
                    raise ValueError('Invalid test exit evidence')
                check[key] = value
        if 'expected_exit_code' in check and 'exit_code' not in check:
            raise ValueError('Expected exit code requires an observed exit code')
        result['tests'].append(check)
    deployment=data.get('deployment',{})
    if not isinstance(deployment,dict) or any(deployment.get(k) is not None and not isinstance(deployment.get(k),str) for k in ('status','url')):raise ValueError('Invalid deployment evidence')
    url=deployment.get('url') or ''
    if url and not re.match(r'^https?://[^\s<>]+$',url):raise ValueError('Invalid deployment URL')
    result['deployment']={k:(deployment.get(k) or '')[:4000] for k in ('status','url')}
    return result

def rtk_handoff(receipts):
    if not isinstance(receipts, list):
        return []
    fields = ('bash_tool_events', 'observed_completed_bash_payloads',
              'confirmed_eligible_commands', 'missing_receipts',
              'raw_bytes_observed', 'presented_bytes_observed')
    observations = []
    for receipt in receipts:
        adapter = receipt.get('adapterObservations') if isinstance(receipt, dict) else None
        if not isinstance(adapter, dict):
            continue
        counters = {key: adapter[key] for key in fields
                    if type(adapter.get(key)) is int and 0 <= adapter[key] <= 2**53 - 1}
        if counters:
            observations.append(counters)
        if len(observations) == 8:
            break
    return observations

def recent_receipts(ai,repository,limit=3):
    rows=[]
    for p in sorted((ai/'logs').glob(repository.replace('/','--')+'-*/run.json'),key=lambda p:p.stat().st_mtime,reverse=True):
        if p.stat().st_size>200000:continue
        try:d=json.loads(p.read_text())
        except (ValueError,OSError):continue
        if not isinstance(d,dict) or d.get('project')!=repository:continue
        row={k:(d[k][:500] if isinstance(d.get(k),str) else None) for k in ('runId','status','resultCommit','failureCategory','endedAt','actionsUrl')}
        observations=rtk_handoff(d.get('rtkReceipts'))
        if observations:
            row['rtkObservations']=observations
        rows.append(row)
        if len(rows)>=limit:break
    return rows

def packet(ai,project,root,work,base):
    repository=project['repository']; previous=recent_receipts(ai,repository)
    retained=[]
    folder=ai/'worktrees'/repository.split('/')[-1]
    if folder.exists():
        for p in sorted(folder.iterdir(),key=lambda p:p.stat().st_mtime,reverse=True):
            if p==work or not p.is_dir():continue
            retained.append(str(p))
            if len(retained)==4:break
    return {'repository':repository,'baseCommit':base,'kind':project.get('kind','repository'),
            'surfaces':[str(x)[:300] for x in project.get('surfaces',[])[:8]],'verificationHints':[str(x)[:500] for x in project.get('verificationHints',[])[:6]],
            'skillsPolicy':str(root/'control-plane/RUNTIME.md'),
            'priorRuns':previous,'retainedWorktrees':retained,'authority':'Hints only. Verify current files/git state before acting.',
            'memoryPolicy':'Read repo-local AGENTS.md/CLAUDE.md and the smallest relevant skill; do not read whole ledgers or other project transcripts.'}

def context_routing_guidance(root):
    """Project the context routing section of the canonical compact policy."""
    source = root / 'policies/operational-prompt-hydration.md'
    try:
        for line in source.read_text(encoding='utf-8').splitlines():
            if line.startswith('> '):
                for beginning in ('Use exact source and tests for implementation facts', 'Use qualified RTK filtering'):
                    _, marker, guidance = line.partition(beginning)
                    if marker:
                        return marker + guidance
                break
    except (OSError, UnicodeError):
        pass
    return f'Read the context routing and recovery guidance in {source}.'


def category(error):
    t=str(error).lower()
    if 'lease' in t:return 'lease-timeout'
    if 'deadline' in t or 'timeout' in t:return 'timeout'
    if 'completion' in t or 'evidence' in t:return 'completion-evidence'
    if 'uncommitted' in t:return 'uncommitted-work'
    if 'ancestor' in t or 'lineage' in t:return 'commit-lineage'
    if 'push' in t or 'non-fast-forward' in t:return 'publication-conflict'
    if 'credential' in t or 'authentication' in t:return 'authentication'
    return 'execution'
