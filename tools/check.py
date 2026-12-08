import sys,re,subprocess,os,glob
from html.parser import HTMLParser
sid=sys.argv[1]; d=f'work/{sid}'; ok=True; msg=[]
def fail(m): 
    global ok; ok=False; msg.append(m)
idx=f'{d}/demo/index.html'
if not os.path.exists(idx): fail('no index.html')
else:
    h=open(idx,encoding='utf-8').read()
    try: HTMLParser().feed(h)
    except Exception as e: fail('html '+str(e))
    scripts=re.findall(r'<script(?![^>]*src)[^>]*>(.*?)</script>',h,flags=re.S)
    for i,s in enumerate(scripts):
        p=f'/tmp/chk_{sid}_{i}.js'; open(p,'w').write(s)
        r=subprocess.run(['node','--check',p],capture_output=True,text=True)
        if r.returncode: fail('inline js '+r.stderr[:200])
    for js in glob.glob(f'{d}/demo/*.js'):
        r=subprocess.run(['node','--check',js],capture_output=True,text=True)
        if r.returncode: fail(js+' '+r.stderr[:200])
    if not scripts and not glob.glob(f'{d}/demo/*.js'): fail('no js')
for f in glob.glob(f'{d}/demo/**/*',recursive=True):
    if os.path.isfile(f) and re.search(r'https?://',open(f,encoding='utf-8',errors='ignore').read()): fail('url in '+f)
if os.path.exists(f'{d}/SKILL.md'):
    s=open(f'{d}/SKILL.md',encoding='utf-8').read()
    for k in ['核心规律','关键参数','最短提示词模板','常见翻车点','适合讲的 AI 题材']:
        if k not in s: fail('SKILL missing '+k)
    if ('【原文】' not in s and '【参考图】' not in s) or '【推断】' not in s: fail('markers')
    if re.search('/(?:'+'|'.join(['work'+'space','ho'+'me/box','Us'+'ers'])+')/|用户 ?[0-9]',s): fail('private words in SKILL')
else: fail('no SKILL.md')
sk=f'{d}/demo/seek.js'
if not os.path.exists(sk): fail('no demo/seek.js (?t= 约定)')
elif 'seek.js' not in open(idx,encoding='utf-8').read(): fail('index.html 未引入 seek.js')
for fn in ('motion.js',):
    if not os.path.exists(f'{d}/demo/{fn}'): fail('no demo/'+fn+' (prefers-reduced-motion 约定)')
    elif fn not in open(idx,encoding='utf-8').read(): fail('index.html 未引入 '+fn)
print(sid,'PASS' if ok else 'FAIL',msg)
