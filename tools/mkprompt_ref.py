#!/usr/bin/env python3
"""由风格卡生成「看图复刻」提示词 codex_work/prompts/<编号>_ref.txt（参考图本身用 codex exec -i 附上，不写进提示词）。
用法: python3 tools/mkprompt_ref.py FA-042
卡片目录默认 ../cards（交接包根目录下），可用 AESTHETIC_CARDS 覆盖；工作目录默认 ../codex_work，可用 AESTHETIC_WORK 覆盖。"""
import sys,re,os
from style_ids import canonical_id, card_path
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.dirname(os.path.dirname(here))
CARDS=os.environ.get('AESTHETIC_CARDS',os.path.join(root,'cards'))
WORK=os.environ.get('AESTHETIC_WORK',os.path.join(root,'codex_work'))
sid=canonical_id(sys.argv[1])
f=card_path(CARDS,sid)
t=open(f,encoding='utf-8').read()
keep=['色板','材质','镜头','节奏','字体','可复刻点','原文案（逐字）']
body=''
for s in re.split(r'^## ',t,flags=re.M)[1:]:
    name,_,rest=s.partition('\n')
    if name.strip() in keep:
        body+=f'### {name.strip()}\n{rest.strip()}\n\n'
body=re.sub(r'按用户[^。]*。','',body)
p=f"""目标：照附上的参考图（原作画面）复刻相同的视觉风格和运动感。构图、配色、材质、字体气质都要贴近参考图。用纯代码实现（Canvas/SVG/WebGL），不得使用任何生图或生视频模型，也不得把参考图或其中任何素材嵌进 demo（不能作为图片、纹理或背景引用）。

下面的卡片文字只作补充：
{body}
约束：
- 只在当前目录工作。产出：demo/index.html（可另带 style.css、app.js），以及 SKILL.md。
- 参考图若是横版，demo 仍做 9:16 竖屏舞台，居中缩放适配窗口，自动循环，一轮约 10–15 秒。画面里的文字用占位文字，不写品牌、作品名、人名。
- 不联网、不引用外部库或字体、不含 http(s):// 资源链接。图形与纹理用代码生成。不用真人、名人、logo。
- 不渲染视频、不开浏览器、不用 ffmpeg；只做静态检查。
- SKILL.md 含这些小节：核心规律（构图、节奏、配色、运动、质感）、关键参数（demo 里实际用的数值）、最短提示词模板（用 {{{{主题}}}}、{{{{主色}}}} 这类占位符）、常见翻车点、适合讲的 AI 题材。每条要点末尾标【原文】（来自上面卡片文字）或【参考图】（来自参考图观察）或【推断】（你为复刻补的）。

验收（请运行并回报命令与结果）：
1. 把 HTML 里的内联脚本和 app.js 等脚本逐个用 node --check 检查，全部通过。
2. python3 的 html.parser 能解析 demo/index.html 且无报错；grep 确认 demo 目录里没有 http:// 或 https://，也没有引用参考图文件。
3. SKILL.md 含上述全部小节。
4. 时间定位约定：把当前目录下的 seek.js 原样复制为 demo/seek.js，并在 demo/index.html 里、在 demo 自己的脚本之前用 <script src="seek.js"></script> 引入（不要修改 seek.js）。它实现 URL 参数 ?t=<秒>：跳到该时间点并暂停；?t= 不带值或无该参数时正常自动播放。主要画面的时间要用 requestAnimationFrame 时间戳或 performance.now() 推进，不要用 CSS 动画驱动。
5. 减弱动效约定：把当前目录下的 motion.js 原样复制为 demo/motion.js，并紧跟在 seek.js 之后引入（不要修改 motion.js）。
6. 细节与运动：对照参考图把细节和运动幅度做足，避免画面显得粗糙或单调；开头、中段、结尾附近（约 5%、50%、90% 时长处）三帧之间要有明显变化。
"""
os.makedirs(os.path.join(WORK,'prompts'),exist_ok=True)
out=os.path.join(WORK,'prompts',f'{sid}_ref.txt')
open(out,'w',encoding='utf-8').write(p)
print(out)
