#!/usr/bin/env python3
"""对照图：上排参考图，下排复刻帧，存到 refs/<编号>/compare.png（不进 replicas 仓库）。
用法: python3 tools/compare.py STY-042 [复刻帧时间点...]   默认 5%、50%、90% 时长
复刻帧由 tools/shot.sh 用 ?t=<秒> 从 replicas/styles/<slug>/demo/index.html 真实截图。"""
import os,sys,glob,json,subprocess,tempfile
from PIL import Image,ImageDraw,ImageFont
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.dirname(os.path.dirname(here))
REPO=os.path.join(os.path.dirname(here))
refs_root=os.environ.get('AESTHETIC_REFS',os.path.join(root,'refs'))
sys.path.insert(0,here); from meta import SLUGS
sid=sys.argv[1]
slug=SLUGS.get(sid,sid.lower()); d=os.path.join(REPO,'styles',slug)
m=json.load(open(os.path.join(d,'meta.json'),encoding='utf-8'))
dur=float(m.get('duration_sec') or 12)
times=[float(x) for x in sys.argv[2:]] or m.get('shot_times') or [round(dur*.05,1),round(dur*.5,1),round(dur*.9,1)]
refs=sorted(f for f in glob.glob(os.path.join(refs_root,sid,'r*.*')) if f.lower().endswith(('.jpg','.jpeg','.png','.webp')))
if not refs: sys.exit('no refs in '+os.path.join(refs_root,sid))
tmp=tempfile.mkdtemp(prefix='cmp_'); reps=[]
for i,t in enumerate(times):
    f=os.path.join(tmp,f'rep{i}.png')
    subprocess.run(['bash',os.path.join(here,'shot.sh'),os.path.join(d,'demo','index.html'),f,str(t)])
    reps.append((t,f))
# 参考图那一排按参考图的宽高比排；复刻帧那一排按竖屏 9:16 排，两排都尽量大
GAP,LAB=24,70
def ratio(p):
    w,h=Image.open(p).size; return w/h
rr=sum(ratio(f) for f in refs)/len(refs)
pr=sum(ratio(f) for _,f in reps)/len(reps)
RH=620; RW=round(RH*rr)          # 参考图格
PH=1000; PW=round(PH*pr)         # 复刻帧格
def font(sz):
    for c in ['/System/Library/Fonts/Supplemental/Arial.ttf','/Library/Fonts/Arial.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
        if os.path.exists(c): return ImageFont.truetype(c,sz)
    return ImageFont.load_default()
F=font(40)
W=max(len(refs)*(RW+GAP),len(reps)*(PW+GAP))+GAP
H=GAP+RH+LAB+GAP+PH+LAB+GAP
sheet=Image.new('RGB',(W,H),(24,24,24)); dr=ImageDraw.Draw(sheet)
def place(img,col,cw,ch,y,label):
    im=Image.open(img).convert('RGB'); sc=min(cw/im.width,ch/im.height)
    im=im.resize((max(1,round(im.width*sc)),max(1,round(im.height*sc))),Image.LANCZOS)
    rowW=(len(refs) if y==GAP else len(reps))*(cw+GAP)-GAP
    x0=(W-rowW)//2
    x=x0+col*(cw+GAP)
    sheet.paste(im,(x+(cw-im.width)//2,y+(ch-im.height)//2))
    dr.text((x+6,y+ch+14),label,fill=(235,235,235),font=F)
for i,f in enumerate(refs): place(f,i,RW,RH,GAP,'ref '+os.path.basename(f))
y2=GAP+RH+LAB+GAP
for i,(t,f) in enumerate(reps): place(f,i,PW,PH,y2,f'replica t = {t:g} s')
out=os.path.join(refs_root,sid,'compare.png'); sheet.save(out); print(out,sheet.size)
