#!/usr/bin/env python3
"""每个已复刻风格目录：写 meta.json、生成画廊图（example.png 1600x1000、thumb.webp 800x500）、校验必填字段。
用法: python3 tools/meta.py [FA-043 ...]   截图只用 demo 的真实截图（无头 Chrome），不用任何生图模型。
源图: 竖屏 1080x1920 存为 shot_vertical.png；画廊图把这张竖屏截图居中放进 1600x1000 画布（两侧补同色底），不改画面内容。"""
import os,sys,json,re,glob,subprocess
from PIL import Image, ImageDraw, ImageFont
import tempfile
from pathlib import Path
from style_ids import canonical_id
REPO=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STYLES=os.path.join(REPO,'styles')
# 目录 slug（ASCII，FallArt 约定）；新风格在此登记
SLUGS={
 'FA-001':'fa-001-white-editorial-magazine-cover',
 'FA-002':'fa-002-acid-graphics-psychedelic',
 'FA-003':'fa-003-aura-glow-luminous',
 'FA-004':'fa-004-diffusion-gradient-blur',
 'FA-005':'fa-005-holographic-iridescent',
 'FA-006':'fa-006-liquid-chrome-metallic',
 'FA-007':'fa-007-parametric-computational-design',
 'FA-008':'fa-008-thermal-imaging-heatmap',
 'FA-009':'fa-009-xray-radiography-transparency',
 'FA-010':'fa-010-dark-art-deco',
 'FA-011':'fa-011-dark-fantasy',
 'FA-012':'fa-012-dune-desert-monolith',
 'FA-013':'fa-013-high-dimensional-geometry',
 'FA-014':'fa-014-matrix-digital-rain',
 'FA-015':'fa-015-monumental-brutalism',
 'FA-016':'fa-016-post-apocalyptic-megalophobia',
 'FA-017':'fa-017-megastructure-aesthetic',
 'FA-018':'fa-018-atompunk-retrofuturism',
 'FA-019':'fa-019-cyberpunk-neon-city',
 'FA-020':'fa-020-raypunk-retro-scifi',
 'FA-021':'fa-021-wasteland-punk',
 'FA-022':'fa-022-space-age-mod',
 'FA-023':'fa-023-dieselpunk-industrial',
 'FA-024':'fa-024-soviet-futurism',
 'FA-025':'fa-025-steampunk-clockwork',
 'FA-026':'fa-026-wastelandcore',
 'FA-027':'fa-027-backroomcore-liminal',
 'FA-028':'fa-028-concretecore-minimal',
 'FA-029':'fa-029-poolcore-liminal',
 'FA-030':'fa-030-angelcore-ethereal',
 'FA-031':'fa-031-fairytalecore',
 'FA-032':'fa-032-weirdcore-surreal',
 'FA-033':'fa-033-dreamcore-liminal',
 'FA-043':'fa-043-sound-sand-particles',
 'FA-034':'fa-034-abstract-shapes-data',
 'FA-035':'fa-035-dot-network-print-paper',
 'FA-036':'fa-036-contour-terrain-sound',
 'FA-037':'fa-037-domain-warp-organic-texture',
 'FA-038':'fa-038-optical-abstraction-chaos-to-geometry',
 'FA-039':'fa-039-letter-in-scene-match-cut',
 'FA-040':'fa-040-rounded-shapes-figures-name-cards',
 'FA-041':'fa-041-organic-growth-sculpture',
 'FA-042':'fa-042-specimen-card-neon-monster',
 'FA-044':'fa-044-exploded-teardown-cool-macro',
 'FA-045':'fa-045-lorem-ipsum-rap-kinetic-type',
 'FA-046':'fa-046-3d-icons-2d-ui-ai-platform',
 'FA-047':'fa-047-deep-sea-particle-swarm-threat',
 'FA-048':'fa-048-center-locked-match-cut',
 'FA-049':'fa-049-expressionist-brush-3d-world',
 'FA-050':'fa-050-handpainted-street-sign-maximalist',
 'FA-051':'fa-051-shadow-ai-sparkle-agents-beam',
 'FA-052':'fa-052-victorian-notebook-collage-logic',
 'FA-053':'fa-053-frozen-oil-city-dolly',
 'FA-054':'fa-054-freefall-helix-gallery',
 'FA-055':'fa-055-calm-antigravity-monolith',
 'FA-056':'fa-056-morphing-sphere-concentric-lines',
 'FA-057':'fa-057-sliding-tile-growing-coral-circle',
 'FA-058':'fa-058-shattered-3d-scan-memory',
 'FA-059':'fa-059-ice-shard-refraction-page',
 'FA-060':'fa-060-iron-filings-magnetic-macro',
 'FA-061':'fa-061-gritty-creator-manifesto',
 'FA-062':'fa-062-foil-stopmotion-metallic-graphic',
 'FA-063':'fa-063-organic-ink-engraving-shader',
 'FA-064':'fa-064-minoan-fresco-2d-myth',
 'FA-065':'fa-065-quote-wall-stippled-globe',
 'FA-066':'fa-066-grainy-brutalist-singing-stones',
 'FA-067':'fa-067-screenprint-rube-goldberg-factory',
 'FA-068':'fa-068-3d-still-houdini-smoke-racing',
 'FA-069':'fa-069-perforated-label-match-point',
 'FA-070':'fa-070-interactive-seven-level-bars',
 'FA-071':'fa-071-handdrawn-street-sign-neighbors',
 'FA-072':'fa-072-parting-floating-flower-garden',
 'FA-073':'fa-073-bobbin-lace-four-beat-rabbit',
 'FA-074':'fa-074-tilted-handdrawn-neighborhood-liveaction',
 'FA-075':'fa-075-procedural-bubblegum-plant-sound',
 'FA-076':'fa-076-plush-toy-spider-web-type',
 'FA-077':'fa-077-miniature-stopmotion-fracture-crack',
 'FA-078':'fa-078-locked-rider-collage-mount-swap',
 'FA-079':'fa-079-twelve-sided-clock-wipe-transition',
 'FA-080':'fa-080-light-stencil-developing-title',
 'FA-081':'fa-081-scroll-speed-shadow-halftone-comic',
 'FA-082':'fa-082-felt-billboard-breakout-tongue',
 'FA-083':'fa-083-upstairs-noise-brushstroke-bedroom',
 'FA-084':'fa-084-curved-gallery-fingertip-bulge',
 'FA-085':'fa-085-yoyo-mixed-media-relay',
 'FA-086':'fa-086-night-feeling-tennis-court',
 'FA-087':'fa-087-split-wordmark-city-stage',
 'FA-088':'fa-088-stretched-lycra-double-exposure',
 'FA-089':'fa-089-high-flash-chaotic-kitchen',
 'FA-090':'fa-090-star-chart-animal-ancestry',
 'FA-091':'fa-091-magnifying-loupe-paper-grain',
 'FA-092':'fa-092-negative-space-contour-reveal',
 'FA-093':'fa-093-folded-corner-projection-beat',
 'FA-094':'fa-094-fluoro-poster-member-pass',
 'FA-095':'fa-095-oil-brushstroke-morph-veil',
 'FA-096':'fa-096-material-macro-before-product',
 'FA-097':'fa-097-handpainted-ceramic-tile-stopmotion',
 'FA-098':'fa-098-risograph-printed-frame-loop',
 'FA-099':'fa-099-drum-hit-shape-notation',
 'FA-100':'fa-100-rhythm-game-beat-snap-vignettes',
 'FA-101':'fa-101-vintage-film-to-3d-time-arc',
 'FA-102':'fa-102-refracted-light-faceted-still-life',
 'FA-103':'fa-103-pinned-corners-wind-poster-swap',
 'FA-104':'fa-104-popup-placard-courier-parade',
 'FA-105':'fa-105-scroll-end-elastic-letter-bounce',
 'FA-106':'fa-106-bound-napkin-fan-specimen-book',
 'FA-107':'fa-107-backlit-zoetrope-stair-climb',
 'FA-108':'fa-108-agar-cyanotype-grown-letterforms',
 'FA-109':'fa-109-duckweed-reverse-forming-frames',
 'FA-110':'fa-110-glowing-papercraft-winter-village',
 'FA-111':'fa-111-inflatable-monoliths-night-glow',
 'FA-112':'fa-112-bas-relief-frame-morph-fragrance',
 'FA-113':'fa-113-stitched-indigo-embroidery-city-run',
 'FA-114':'fa-114-watercolor-bakery-ripple-world',
 'FA-115':'fa-115-window-panes-to-crossword-grid',
 'FA-116':'fa-116-three-row-pixel-block-wayfinding',
 'FA-117':'fa-117-specimen-clamp-candy-inspection',
 'FA-118':'fa-118-screen-side-memory-ribbon',
 'FA-119':'fa-119-fraying-red-ribbon-archive',
 'FA-120':'fa-120-visible-wind-motion-language',
 'FA-122':'fa-122-river-bend-city-monogram',
 'FA-123':'fa-123-watercolor-bird-banknote-river',
 'FA-124':'fa-124-nocturne-diorama-collage',
 'FA-125':'fa-125-embroidered-photo-tactile',
 'FA-127':'fa-127-vr-clay-mixed-medium',
 'FA-128':'fa-128-cutout-pencil-comic-scan',
 'FA-129':'fa-129-dithered-voxel-title',
 'FA-132':'fa-132-ten-finger-bubble-type',
 'FA-133':'fa-133-elastic-film-kaleidoscope',
 'FA-134':'fa-134-whiteout-ink-acid-loop',
 'FA-135':'fa-135-paper-puppet-cave-ritual',
 'FA-137':'fa-137-iridescent-protein-airlock',
 'FA-138':'fa-138-deterministic-audio-geom',
 'FA-139':'fa-139-mirrored-helix-volumetric',
 'FA-140':'fa-140-white-paper-fold-optical',
 'FA-141':'fa-141-space-zen-summit-title',
 'FA-142':'fa-142-dual-hemisphere-brutalist-hive',
 'FA-143':'fa-143-geometric-object-modular-grid',
 'FA-144':'fa-144-industrial-stencil-shadow-type',
 'FA-145':'fa-145-primary-horn-sonic-fairground',
 'FA-146':'fa-146-dichroic-steel-arch-pavilion',
 'FA-147':'fa-147-print-grain-overpass-leap',
 'FA-148':'fa-148-rotulos-sunburst-brush-sign',
 'FA-149':'fa-149-punched-pebble-aperture-card',
 'FA-150':'fa-150-soldered-stained-glass-lightbox',
 'FA-151':'fa-151-macro-ice-needle-refraction',
 'FA-152':'fa-152-stippled-ink-surreal-poster',
 'FA-153':'fa-153-direct-ink-hatch-shadow-slats',
 'FA-154':'fa-154-truss-automata-silk-pennants',
 'FA-155':'fa-155-fisheye-oculus-crimson-beacon',
 'FA-156':'fa-156-jacquard-loom-binary-weave',
 'FA-157':'fa-157-stitched-flax-pixel-relief',
 'FA-158':'fa-158-masonry-cutplane-color-mural',
 'FA-159':'fa-159-incised-strata-porcelain-totem',
 'FA-160':'fa-160-impasto-sunlit-crystal-caustics',
 'FA-161':'fa-161-diamondplate-ultraviolet-gong-nave',
 'FA-162':'fa-162-woven-reed-chromatic-lattice',
 'FA-163':'fa-163-parhelia-gouache-omen-folio',
 'FA-164':'fa-164-scanline-magenta-vortex-plate',
 'FA-165':'fa-165-graphite-stipple-beacon-abyss',
 'FA-166':'fa-166-hardedge-mural-facade-grid',
 'FA-167':'fa-167-layered-folium-botanical-plate',
 'FA-168':'fa-168-scissor-cutout-riso-overprint',
 'FA-169':'fa-169-jogakbo-mineral-textile-court',
 'FA-170':'fa-170-striped-kinetic-totem-court',
 'FA-171':'fa-171-pierced-ceramic-lattice-vessel',
 'FA-172':'fa-172-triad-cardstock-paper-citadel',
 'FA-173':'fa-173-cutboard-ink-grid-collage',
 'FA-174':'fa-174-luminous-glass-rod-windfield',
 'FA-175':'fa-175-pleated-paper-endband-torus',
 'FA-176':'fa-176-walnut-oculus-stained-caustic',
 'FA-177':'fa-177-raw-cutpaper-ink-totem-collage',
 'FA-178':'fa-178-trailed-glass-orb-gallery',
 'FA-179':'fa-179-strap-carved-oak-vessel',
 'FA-180':'fa-180-emulsion-lift-card-mosaic',
 'FA-181':'fa-181-hardedge-radiant-totem-vectors',
 'FA-182':'fa-182-storm-rimlit-titanium-monolith',
 'FA-183':'fa-183-carved-cedar-ceramic-totem',
 'FA-184':'fa-184-fractured-smalt-shard-mosaic',
 'FA-185':'fa-185-folk-botanical-stipple-tapestry',
 'FA-186':'fa-186-scalloped-coral-arch-pavilion',
 'FA-187':'fa-187-braided-rattan-terracotta-totem',
 'FA-188':'fa-188-painted-matchbox-reliquary-cabinet',
 'FA-189':'fa-189-darkfield-micro-droplet-optics',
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
    for field in ('published', 'remake'):
        if type(m.get(field)) is not bool: errs.append(field + ' 须为布尔值')
    sid=m.get('id')
    if not isinstance(sid, str) or sid not in SLUGS or SLUGS[sid]!=m.get('slug'):
        errs.append('编号与登记的 slug 不匹配')
    if os.path.basename(d)!=m.get('slug'): errs.append('目录名与 slug 不一致')
    for field,filename in [('preview','example.png'), ('thumb','thumb.webp'), ('entry','demo/index.html')]:
        if m.get(field)!=filename: errs.append(field + ' 路径错误')
    for filename in ('SKILL.md','demo/index.html','demo/seek.js','demo/motion.js',
                     'thumb.webp','example.png','shot_vertical.png'):
        if not os.path.isfile(os.path.join(d,filename)): errs.append('缺 '+filename)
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
    for c in [
        '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/usr/share/fonts/liberation/LiberationSans-Bold.ttf',
    ]:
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
    want=[canonical_id(a) for a in args if not a.startswith('--')]
    unknown=set(want)-SLUGS.keys()
    if unknown: sys.exit('Unknown style IDs: '+', '.join(sorted(unknown)))
    if check_only:
        failed=False
        if not want:
            extra={p.name for p in Path(STYLES).iterdir() if p.is_dir()}-set(SLUGS.values())
            if extra:
                print('Unregistered directories:', sorted(extra))
                failed=True
        for sid in sorted(set(want) or SLUGS):
            slug=SLUGS[sid]
            d=os.path.join(STYLES,slug)
            errs=validate(d)
            if not errs:
                with open(os.path.join(d,'meta.json'),encoding='utf-8') as f:
                    errs.extend(check_tags(json.load(f)))
                errs.extend(check_images(d))
            print(sid,slug,'CHECK FAIL' if errs else 'CHECK OK',errs)
            failed=failed or bool(errs)
        sys.exit(int(failed))
    TMP=tempfile.mkdtemp(prefix='fallart_shots_')
    for sid in sorted(set(want) or SLUGS):
        d=os.path.join(STYLES,SLUGS[sid])
        with open(os.path.join(d,'meta.json'),encoding='utf-8') as f:
            m=json.load(f)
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
