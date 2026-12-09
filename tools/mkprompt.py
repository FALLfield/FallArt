import sys,re,os
from style_ids import canonical_id, card_path
CARDS=os.environ.get('AESTHETIC_CARDS',os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'..','cards'))
sid=canonical_id(sys.argv[1])
f=card_path(CARDS,sid)
t=open(f,encoding='utf-8').read()
title=re.sub(r'^STY-(?=\d{3})','FA-',t.splitlines()[0].lstrip('# ').strip())
keep=['色板','材质','镜头','节奏','字体','可复刻点','原文案（逐字）']
secs=re.split(r'^## ',t,flags=re.M)[1:]
body=''
for s in secs:
    name,_,rest=s.partition('\n')
    if name.strip() in keep:
        body+=f'### {name.strip()}\n{rest.strip()}\n\n'
body=re.sub(r'按用户[^。]*。','',body)
p=f"""目标：为下面这个视觉风格做一个能在浏览器里直接双击打开的自包含复刻 demo，并写一份该风格的要点说明 SKILL.md。

风格：{title}
{body}
约束：
- 只在当前目录工作。产出：demo/index.html（可另带 style.css、app.js），以及 SKILL.md。
- 画面为 9:16 竖屏舞台，居中缩放适配窗口，自动循环，一轮约 10–15 秒。画面里的文字用占位文字，不写品牌、作品名、人名。
- 不联网、不引用外部库或字体、不含 http(s):// 资源链接。只学思路：不拷原作代码或素材，图形与纹理用代码生成。不用真人、名人、logo。
- 不渲染视频、不开浏览器、不用 ffmpeg；只做静态检查。
- 描述里标「未知」「未确认」的地方由你自行取舍，并在 SKILL.md 里标为【推断】。
- SKILL.md 含这些小节：核心规律（构图、节奏、配色、运动、质感）、关键参数（demo 里实际用的数值）、最短提示词模板（用 {{{{主题}}}}、{{{{主色}}}} 这类占位符，供 Gemini/Codex 复用）、常见翻车点、适合讲的 AI 题材。每条要点末尾标【原文】（来自上面描述）或【推断】（你为复刻补的）。

验收（请运行并回报命令与结果）：
1. 把 HTML 里的内联脚本和 app.js 逐个用 node --check 检查，全部通过。
2. python3 的 html.parser 能解析 demo/index.html 且无报错；grep 确认 demo 目录里没有 http:// 或 https://。
3. SKILL.md 含上述全部小节且每条要点有【原文】或【推断】标记。
4. 时间定位约定：把当前目录下的 seek.js 原样复制为 demo/seek.js，并在 demo/index.html 里、在 demo 自己的脚本之前用 <script src="seek.js"></script> 引入（不要修改 seek.js）。它实现 URL 参数 ?t=<秒>：跳到该时间点并暂停；?t= 不带值或无该参数时正常自动播放。前提是动画时间由 requestAnimationFrame 的时间戳或 performance.now() 推进；不要用 CSS animation/transition 驱动主要画面。请自查 ?t= 在开头、中段、结尾附近画面确实不同。
5. 减弱动效约定：把当前目录下的 motion.js 原样复制为 demo/motion.js，并紧跟在 seek.js 之后引入（不要修改 motion.js）。系统开启 prefers-reduced-motion 时 demo 应停在代表帧并暂停。
6. 画廊图与标签：不要生成或改动 example.png；本风格的标签由我方按受控词表填写，你不用写。
"""
open(f'prompts/{sid}.txt','w',encoding='utf-8').write(p)
