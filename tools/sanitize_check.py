#!/usr/bin/env python3
"""检查给 Codex 的提示词里有没有本机绝对路径或内部称呼。用法: python3 tools/sanitize_check.py <提示词文件>
命中则打印行号并退出 1。敏感词可用环境变量 SANITIZE_EXTRA（逗号分隔）追加。"""
import sys,re,os
pats=['/'+'(?:'+'|'.join(['work'+'space','ho'+'me','Us'+'ers'])+')/']
extra=[x for x in os.environ.get('SANITIZE_EXTRA','').split(',') if x.strip()]
rx=re.compile('|'.join(pats+[re.escape(x.strip()) for x in extra]))
bad=False
for fn in sys.argv[1:]:
    for i,l in enumerate(open(fn,encoding='utf-8'),1):
        if rx.search(l):
            bad=True; print(f'{fn}:{i}: {l.rstrip()}')
sys.exit(1 if bad else 0)
