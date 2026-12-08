#!/usr/bin/env python3
"""每个已复刻风格目录：写 meta.json、生成画廊图（example.png 1600x1000、thumb.webp 800x500）、校验必填字段。
用法: python3 tools/meta.py [STY-043 ...]   截图只用 demo 的真实截图（无头 Chrome），不用任何生图模型。
源图: 竖屏 1080x1920 存为 shot_vertical.png；画廊图把这张竖屏截图居中放进 1600x1000 画布（两侧补同色底），不改画面内容。"""
import os,sys,json,re,glob,subprocess
from PIL import Image, ImageDraw, ImageFont
import tempfile
TMP=tempfile.mkdtemp(prefix='fallart_shots_')
REPO=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STYLES=os.path.join(REPO,'styles')
# 目录 slug（ASCII，FallArt 约定）；新风格在此登记
SLUGS={
 'STY-001':'sty-001-white-editorial-magazine-cover',
 'STY-002':'sty-002-acid-graphics-psychedelic',
 'STY-003':'sty-003-aura-glow-luminous',
 'STY-004':'sty-004-diffusion-gradient-blur',
 'STY-005':'sty-005-holographic-iridescent',
 'STY-006':'sty-006-liquid-chrome-metallic',
 'STY-007':'sty-007-parametric-computational-design',
 'STY-008':'sty-008-thermal-imaging-heatmap',
 'STY-009':'sty-009-xray-radiography-transparency',
 'STY-010':'sty-010-dark-art-deco',
 'STY-011':'sty-011-dark-fantasy',
 'STY-012':'sty-012-dune-desert-monolith',
 'STY-013':'sty-013-high-dimensional-geometry',
 'STY-014':'sty-014-matrix-digital-rain',
 'STY-015':'sty-015-monumental-brutalism',
 'STY-016':'sty-016-post-apocalyptic-megalophobia',
 'STY-017':'sty-017-megastructure-aesthetic',
 'STY-018':'sty-018-atompunk-retrofuturism',
 'STY-019':'sty-019-cyberpunk-neon-city',
 'STY-020':'sty-020-raypunk-retro-scifi',
 'STY-021':'sty-021-wasteland-punk',
 'STY-022':'sty-022-space-age-mod',
 'STY-023':'sty-023-dieselpunk-industrial',
 'STY-024':'sty-024-soviet-futurism',
 'STY-025':'sty-025-steampunk-clockwork',
 'STY-026':'sty-026-wastelandcore',
 'STY-027':'sty-027-backroomcore-liminal',
 'STY-028':'sty-028-concretecore-minimal',
 'STY-029':'sty-029-poolcore-liminal',
 'STY-030':'sty-030-angelcore-ethereal',
 'STY-031':'sty-031-fairytalecore',
 'STY-032':'sty-032-weirdcore-surreal',
 'STY-033':'sty-033-dreamcore-liminal',
 'STY-043':'sty-043-sound-sand-particles',
 'STY-034':'sty-034-abstract-shapes-data',
 'STY-035':'sty-035-dot-network-print-paper',
 'STY-036':'sty-036-contour-terrain-sound',
 'STY-037':'sty-037-domain-warp-organic-texture',
 'STY-038':'sty-038-optical-abstraction-chaos-to-geometry',
 'STY-039':'sty-039-letter-in-scene-match-cut',
 'STY-040':'sty-040-rounded-shapes-figures-name-cards',
 'STY-041':'sty-041-organic-growth-sculpture',
 'STY-042':'sty-042-specimen-card-neon-monster',
 'STY-044':'sty-044-exploded-teardown-cool-macro',
 'STY-045':'sty-045-lorem-ipsum-rap-kinetic-type',
 'STY-046':'sty-046-3d-icons-2d-ui-ai-platform',
 'STY-047':'sty-047-deep-sea-particle-swarm-threat',
 'STY-048':'sty-048-center-locked-match-cut',
 'STY-049':'sty-049-expressionist-brush-3d-world',
 'STY-050':'sty-050-handpainted-street-sign-maximalist',
 'STY-051':'sty-051-shadow-ai-sparkle-agents-beam',
 'STY-052':'sty-052-victorian-notebook-collage-logic',
 'STY-053':'sty-053-frozen-oil-city-dolly',
 'STY-054':'sty-054-freefall-helix-gallery',
}
REQUIRED=['id','slug','title_zh','source.url','preview','entry','published']
SHOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shot.sh')

def get(m,k):
    cur=m
    for p in k.split('.'):
        if not isinstance(cur,dict) or p not in cur: return None
        cur=cur[p]
    return cur

def validate(d):
    errs=[]
    p=os.path.join(d,'meta.json')
    if not os.path.exists(p): return ['no meta.json']
    try: m=json.load(open(p,encoding='utf-8'))
    except Exception as e: return ['meta.json 不是合法 JSON: '+str(e)]
    for k in REQUIRED:
        v=get(m,k)
        if v is None or v=='' or v==[]: errs.append('缺字段 '+k)
    if m.get('published') is not False and m.get('published') is not True: errs.append('published 须为布尔值')
    if m.get('slug') and not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*',m['slug']): errs.append('slug 非 ASCII slug')
    if m.get('slug') and os.path.basename(d)!=m['slug']: errs.append('目录名与 slug 不一致')
    for k in ('preview','entry'):
        v=m.get(k)
        if v and not os.path.exists(os.path.join(d,v)): errs.append(f'{k} 指向的文件不存在: {v}')
    return errs

def corner_color(im):
    return im.convert('RGB').getpixel((3,3))

def gallery(src,dst,size):
    im=Image.open(src).convert('RGB')
    W,H=size
    s=H/im.height
    new=im.resize((round(im.width*s),H),Image.LANCZOS)
    canvas=Image.new('RGB',size,corner_color(im))
    canvas.paste(new,((W-new.width)//2,0))
    if dst.endswith('.webp'): canvas.save(dst,'WEBP',quality=82)
    else: canvas.save(dst)

def _font(size):
    for c in ['/System/Library/Fonts/Supplemental/Arial Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if os.path.exists(c): return ImageFont.truetype(c,size)
    return ImageFont.load_default()

def contact(frames,dst):
    """横排 3 联竖屏联系图：每格 1080x1920，格间留缝，每格下方标时间点。"""
    W,H,GAP,LAB=1080,1920,40,140
    n=len(frames)
    sheet=Image.new('RGB',(n*W+(n+1)*GAP,H+LAB+2*GAP),(24,24,24))
    dr=ImageDraw.Draw(sheet); font=_font(84)
    for i,(t,f) in enumerate(frames):
        im=Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS)
        x=GAP+i*(W+GAP)
        sheet.paste(im,(x,GAP))
        label=f"t = {float(t):g} s"
        tw=dr.textlength(label,font=font)
        dr.text((x+(W-tw)/2,GAP+H+(LAB-84)/2-10),label,fill=(235,235,235),font=font)
    sheet.save(dst)

def check_tags(m):
    """受控标签：tags = {technique, use, tech}，每组取自 tools/tags.json，每组 1-2 个。"""
    errs=[]
    vocab=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tags.json'),encoding='utf-8'))
    t=m.get('tags')
    if not isinstance(t,dict): return ['tags 须为对象 {technique, use, tech}']
    for g in ('technique','use','tech'):
        v=t.get(g)
        if not isinstance(v,list) or not (1<=len(v)<=2): errs.append(f'tags.{g} 须为 1-2 个'); continue
        for x in v:
            if x not in vocab[g]: errs.append(f'tags.{g} 含表外标签: {x}')
    for g in t:
        if g not in ('technique','use','tech'): errs.append('tags 含未知分组: '+g)
    return errs

def check_images(d):
    """example.png 须为 1600x1000，thumb.webp 须为 800x500。"""
    errs=[]
    for name,size in (('example.png',(1600,1000)),('thumb.webp',(800,500))):
        p=os.path.join(d,name)
        if not os.path.exists(p):
            if name=='thumb.webp': continue
            errs.append('缺 '+name); continue
        try:
            if Image.open(p).size!=size: errs.append(f'{name} 尺寸 {Image.open(p).size}，应为 {size}')
        except Exception as e: errs.append(f'{name} 无法读取: {e}')
    return errs

def main():
    args=sys.argv[1:]
    check_only='--check' in args
    want=[a for a in args if not a.startswith('--')]
    for d in sorted(glob.glob(os.path.join(STYLES,'*'))):
        mp=os.path.join(d,'meta.json')
        if not os.path.exists(mp): continue
        m=json.load(open(mp,encoding='utf-8'))
        if want and m.get('id') not in want: continue
        if check_only:
            errs=validate(d)+check_images(d)+check_tags(m)
            print(m.get('id'),os.path.basename(d),'CHECK OK' if not errs else 'CHECK FAIL',errs)
            continue
        demo=os.path.join(d,'demo','index.html')
        vert=os.path.join(d,'shot_vertical.png')
        dur=float(m.get('duration_sec') or 12)
        times=m.get('shot_times') or [round(dur*0.05,1), round(dur*0.5,1), round(dur*0.9,1)]
        frames=[]
        for i,t in enumerate(times):
            f=os.path.join(TMP,f"{m['id']}_{i}.png")
            subprocess.run(['bash',SHOT,demo,f,str(t)])
            frames.append((t,f))
        contact(frames,vert)
        rep=m.get('representative_time')
        src=vert
        best=frames[len(frames)//2][1]
        if rep is not None:
            for t,f in frames:
                if abs(float(t)-float(rep))<1e-6: best=f
        gallery(best,os.path.join(d,'example.png'),(1600,1000))
        gallery(best,os.path.join(d,'thumb.webp'),(800,500))
        errs=validate(d)
        print(m.get('id'),d.split('/')[-1],'META OK' if not errs else 'META FAIL',errs)
if __name__=='__main__': main()
