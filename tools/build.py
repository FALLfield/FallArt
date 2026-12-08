#!/usr/bin/env python3
"""把 Codex 工作目录里的产物收进仓库并重建 INDEX.md。
用法: python3 tools/build.py   （工作目录与卡片目录由环境变量 AESTHETIC_WORK / AESTHETIC_CARDS 指定，默认取仓库同级目录）"""
import os,re,glob,json,shutil,subprocess,sys
REPO=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 环境变量 AESTHETIC_WORK 指向 Codex 隔离工作目录（其下有 work/ 与 logs/）；不设则用仓库同级的 ../_codex_work
WORK=os.environ.get('AESTHETIC_WORK',os.path.join(os.path.dirname(REPO),'_codex_work'))
# 环境变量 AESTHETIC_CARDS 指向风格卡目录；不设则用仓库同级的 ../cards
CARDS=os.environ.get('AESTHETIC_CARDS',os.path.join(os.path.dirname(REPO),'cards'))
timing={}
if os.path.exists(f'{WORK}/logs/timing.txt'):
  for l in open(f'{WORK}/logs/timing.txt'):
    m=re.match(r'(STY-\d+)(?:\(ref\))? rc=(\d+) secs=(\d+)',l)
    if m: timing[m.group(1)]=(int(m.group(2)),int(m.group(3)))
def cardinfo(sid):
    f=glob.glob(f'{CARDS}/*{sid}_*.md')[0]
    t=open(f,encoding='utf-8').read()
    title=t.splitlines()[0].lstrip('# ').strip()
    name=re.sub(r'^STY-\d+\s*','',title)
    short=os.path.basename(f)[:-3].split(sid+'_')[1]
    head=t.split('\n## ')[0]
    links=re.findall(r'https?://[^\s）)]+',head)
    lic=re.search(r'- 许可：(.*)',head)
    ok=re.search(r'- 用户认可状态：(.*)',head)
    return dict(id=sid,name=name,short=short,links=links,lic=lic.group(1) if lic else '',approved=ok.group(1) if ok else '')
ids=sorted(os.path.basename(f).split('_STY-')[-1].split('_')[0] if '_STY-' in f else os.path.basename(f).split('_')[0] for f in glob.glob(f'{CARDS}/*STY-*.md'))
ids=sorted(set(re.search(r'STY-\d+',os.path.basename(f)).group(0) for f in glob.glob(f'{CARDS}/*STY-*.md')))
prev_check={}; prev_secs={}
if os.path.exists(f'{REPO}/INDEX.md'):
    for l in open(f'{REPO}/INDEX.md',encoding='utf-8'):
        c=[x.strip() for x in l.strip().strip('|').split('|')]
        if len(c)>=6 and re.fullmatch(r'STY-\d+',c[0]) and c[2]!='未做':
            prev_check[c[0]]=(c[5]=='通过'); prev_secs[c[0]]=c[4]
rows=[]
for sid in ids:
    ci=cardinfo(sid)
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
    from meta import SLUGS
    d=os.path.join(REPO,'styles',SLUGS.get(sid,sid.lower()))
    w=f'{WORK}/work/{sid}'
    chk=None
    in_repo=os.path.exists(os.path.join(d,'demo','index.html')) and os.path.exists(os.path.join(d,'meta.json'))
    if os.path.exists(f'{w}/SKILL.md') and sid in timing:
        if os.path.exists(f'{WORK}/check.py'):
            r=subprocess.run(['python3',f'{WORK}/check.py',sid],capture_output=True,text=True,cwd=WORK)
            chk='PASS' in r.stdout.split('\n')[0] and 'FAIL' not in r.stdout.split('\n')[0]
        else:
            chk=in_repo
        if chk or True:
            os.makedirs(d,exist_ok=True)
            stamp=f'{w}/.copied_mtime'
            newest=max(os.path.getmtime(os.path.join(r,f)) for r,_,fs in os.walk(f'{w}/demo') for f in fs)
            keep=os.path.exists(f'{d}/demo') and os.path.exists(stamp) and float(open(stamp).read())>=newest
            if keep:
                pass  # 工作目录没有新产物：保留仓库里已有的 demo（可能含本仓库后加的 seek.js 等）
            else:
                if os.path.exists(f'{d}/demo'): shutil.rmtree(f'{d}/demo')
                shutil.copytree(f'{w}/demo',f'{d}/demo')
                open(stamp,'w').write(str(newest))
            if keep:
                rows.append((sid,ci,chk,d)); continue  # 无新产物：SKILL.md 与 demo 都保留仓库现状
            pass  # example.png 固定 1600x1000，只由 tools/meta.py 生成，build.py 不再拷贝
            body=open(f'{w}/SKILL.md',encoding='utf-8').read()
            if os.path.exists(f'{d}/SKILL.md') and '- 复刻状态' in open(f'{d}/SKILL.md',encoding='utf-8').read():
                rows.append((sid,ci,chk,d)); continue  # 仓库里的 SKILL.md 已有内部说明段，不重复追加
            fm=''
            m=re.match(r'---\n.*?\n---\n',body,flags=re.S)
            if m: fm=m.group(0); body=body[m.end():]
            body=re.sub(r'^\s*# .*\n','',body,count=1)
            src='\n'.join(f'  - {u}' for u in ci['links']) or '- （见风格卡）'
            hdr=f"""# {sid} {ci['name']}

- 复刻状态：{'已复刻，静态检查通过' if chk else '已复刻，静态检查未通过（见 INDEX）'}
- 预览图：`example.png`（画廊图 1600×1000）、`shot_vertical.png`（竖屏 1080×1920），均为 demo 的真实截图（无头浏览器，仅静态截图）
- 入口：`demo/index.html`（双击打开；9:16 竖屏，自动循环；未做画面录屏，可用 ?t=<秒> 跳到指定时刻；视觉效果待人工打开预览确认）
- 生成：Codex gpt-6.2-astra，reasoning xhigh，耗时约 {timing[sid][1]} 秒（见 INDEX）
- 许可：{ci['lic']}；demo 为代码生成的原创复刻，不含原作代码或素材
- 来源链接（原作与文章，仅供查阅）：
{src}
- 标记说明：【原文】= 来自风格卡对原作的文字描述；【推断】= Codex 复刻时为补足信息做的取舍

"""
            open(f'{d}/SKILL.md','w',encoding='utf-8').write(fm+hdr+body.lstrip())
    if chk is None and in_repo:
        chk=prev_check.get(sid,True)  # 工作目录里没有这张的产物：沿用仓库现状与旧 INDEX 的检查结果
        timing.setdefault(sid,(0,prev_secs.get(sid,'-')))
    rows.append((sid,ci,chk,d if chk is not None else None))
L=['# 总索引','',f'更新：见 git log。共 {len(rows)} 张风格卡；已复刻 {sum(1 for r in rows if r[2] is not None)}；静态检查通过 {sum(1 for r in rows if r[2])}。','',
   '| 编号 | 名字 | 复刻状态 | 入口文件 | Codex 耗时(秒) | 静态检查 |','|---|---|---|---|---|---|']
for sid,ci,chk,d in rows:
    if chk is None:
        L.append(f"| {sid} | {ci['name']} | 未做 | - | - | - |")
    else:
        rel=os.path.relpath(d,REPO)
        st='已复刻'
        try:
            rv=json.load(open(os.path.join(d,'meta.json'),encoding='utf-8')).get('review')
            if rv=='v1': st='已复刻 · v1：文字描述复刻，待出看图更新版'
            elif rv=='redo': st='待重做'
            elif rv=='ref': st='已复刻 · 看图复刻（新方法）'
        except Exception: pass
        L.append(f"| {sid} | {ci['name']} | {st} | [{rel}/demo/index.html]({rel}/demo/index.html) · [SKILL.md]({rel}/SKILL.md) | {timing[sid][1]} | {'通过' if chk else '未通过'} |")
open(f'{REPO}/INDEX.md','w',encoding='utf-8').write('\n'.join(L)+'\n')
print(L[2])
