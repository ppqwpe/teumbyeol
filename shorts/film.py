from actors import *
from sound import names, titles, dialogue
from PIL import Image,ImageDraw,ImageFont
import numpy as np
import ctypes as ct, subprocess, json, random, os
from pathlib import Path
W=720
H=1280
fps=24
native=ct.CDLL('./clay.so').render
native.argtypes=[ct.c_int,ct.c_int,ct.c_int,ct.c_void_p,ct.c_void_p]
native.restype=None
def font(n):
    return ImageFont.truetype('/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf',n)
tag=font(21);big=font(43);small=font(26)
def base(i):
    y,x=np.ogrid[:H,:W]
    top,mid,base=[([23,19,58],[115,85,152],[57,44,94]),([9,32,55],[48,124,134],[14,57,78]),([24,26,66],[136,91,134],[59,41,88])][i]
    A=np.clip((y/H-.09)*1.34,0,1)
    horizon=.74*H
    B=np.clip((y-horizon)/(H-horizon),0,1)**.4
    glow=np.exp(-((x-342)**2+(y-710)**2)/112000.)
    rim=((x/W-.5)**2)*35
    def layer(k):
        return (((1-A)*top[k]+A*mid[k])*(1-B)+base[k]*B+glow*25-rim)
    colors=np.stack([layer(k) for k in range(3)],axis=2)
    colors+=np.random.default_rng(89).normal(0,1.6,(H,W,1))
    colors*=1-.41*np.exp(-((x-351)**2/23100+(y-870)**2/740))[:,:,None]
    mat=Image.fromarray(np.uint8(np.clip(colors,0,255)))
    d=ImageDraw.Draw(mat,'RGBA')
    rng=random.Random(83+i)
    for n in range(120):
        a,b=rng.randrange(W),rng.randrange(950)
        if ((a-360)/274)**2+((b-621)/295)**2<1:continue
        q=rng.choice([1,1,2,2,3])
        d.ellipse((a-q,b-q,a+q,b+q),fill=(250,237,221,rng.randrange(60,196)))
    for a,b in ((89,350),(581,255),(180,192),(656,779),(105,730),(604,451)):
        for q in (3,2,1):d.rectangle((a-q,b-(10-3*q),a+q,b+(10-3*q)),fill=(255,236,210,190))
        d.line((a-7,b,a+7,b),fill='#ffecd1',width=2)
    # A low orbital path in the distance.
    for n in range(3):
        d.arc((-130+n*22,773+n*8,W+130-n*22,1015+n*8),10,170,fill=(212,231,255,40+14*n),width=2)
    for n in range(18):
        a=rng.randrange(0,720);b=rng.randrange(900,965)
        d.line((a,b,a+rng.randrange(2,18),b),fill=(227,219,250,45),width=2)
    return mat
def caption(d,xy,txt,face,fill):
    d.text(xy,txt,font=face,fill=fill,anchor='mm',stroke_width=1,stroke_fill=fill)
def paint(i,t,mat):
    frame=mat.copy()
    d=ImageDraw.Draw(frame,'RGBA')
    if i==1:
        for n in range(56):
            x=(n*233-60*t)%790-20;y=(n*157+680*t)%918
            d.line((x,y,x-3,y+19),fill=(181,222,249,103),width=2)
    for n,(x,y) in enumerate([(130,274),(550,337),(640,630),(196,435),(373,209)]):
        r=2+2*sin(t*TAU/3+n)
        d.ellipse((x-r,y-r,x+r,y+r),fill='#fff0c9')
    cast=scene(i,t)
    a=np.array(frame,copy=True)
    specs=[]
    for role,x,y,z,w,h,dep,rot,col,g,l in cast:
        specs.append([x,y,z,w,h,dep,rot,*bytes.fromhex(col),g,l])
    spec=np.asarray(specs,dtype=np.float32)
    native(W,H,len(specs),spec.ctypes.data,a.ctypes.data)
    frame=Image.fromarray(a)
    d=ImageDraw.Draw(frame,'RGBA')
    caption(d,(W/2,117),'T E U M B Y E O L    •    0'+str(i+1),tag,'#e5def6')
    caption(d,(W/2,166),titles[i],small,'#fff0ce')
    if i==1:
        for n in range(12):
            x=(n*187-47*t)%840-55;y=(n*137+760*t)%930
            if 176<x<556:continue
            d.line((x,y,x-3,y+20),fill=(213,237,255,133),width=3)
    for start,end,line in dialogue[i]:
        if start-.12<=t<=end+.16:
            y=1046+round(9*(1-ease((t-start+.12)/.18)))
            caption(d,(W/2,y+3),line,big,'#251f45')
            caption(d,(W/2,y),line,big,'#fff6e0')
    return frame
def run(i):
    mat=base(i);p='out/'+names[i]
    cmd=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-i',p+'.wav','-c:v','libx264','-preset','veryfast','-threads','3','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',p+'.mp4']
    stream=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for n in range(fps*9):
        t=n/fps
        frame=paint(i,t,mat)
        if n==144:frame.save(p+'.jpg',quality=94)
        stream.stdin.write(frame.tobytes())
    stream.stdin.close()
    assert stream.wait()==0
    json.dump([scene(i,n/fps) for n in range(0,217,3)],open(names[i]+'.json','w'))
if __name__=='__main__':
    for i in range(3):
        run(i)
    contact=Image.new('RGB',(1080,640))
    for i,n in enumerate(names):
        contact.paste(Image.open('out/'+n+'.jpg').resize((360,640),Image.Resampling.LANCZOS),(360*i,0))
    contact.save('out/three.jpg',quality=92)
    Path('concat.txt').write_text(''.join("file 'out/"+n+".mp4'\n" for n in names))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i','concat.txt','-c','copy','-movflags','+faststart','out/three-keys.mp4'],check=True)
