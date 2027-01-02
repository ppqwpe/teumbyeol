"""Local Korean synthesis and original nonmusical Foley. No API keys."""
import subprocess, wave
import numpy as np
from pathlib import Path
SR=44100
N=9*SR
names=['01-mochi','02-waekguri','03-moonduck']
titles=['오늘은 혼자','우산은 하나','반쪽의 행선지']
dialogue=[
 [(0.42,2.64,'오늘은 아무도 안 만나.'),(3.66,4.8,'어?'),(5.22,8.24,'넌… 아무도 아니잖아.')],
 [(0.32,2.53,'우산이 하나뿐이네.'),(3.69,4.66,'나?'),(5.03,8.03,'난 비 오는 게 좋아.')],
 [(0.35,2.85,'달이 왜 반쪽이냐고?'),(4.22,5.62,'나머지 반은…'),(5.85,8.31,'네 방에 켜 놨어.')]
]
def write(path,a):
    with wave.open(str(path)+'.wav','wb') as w:
        w.setparams((1,2,SR,0,'NONE','NONE'))
        w.writeframes((np.clip(a,-1,1)*30000).astype('<i2').tobytes())
def mix(a,b,start,level):
    k=int(start*SR);n=min(len(b),len(a)-k)
    a[k:k+n]+=level*b[:n]
def make(i):
    path='out/'+names[i]
    voice=np.zeros(N); foley=np.zeros(N)
    rng=np.random.default_rng(412+i)
    def clock(t):
        s=round(t*1000)
        return '00:00:%02d,%03d'%(s//1000,s%1000)
    sub=''
    for j,(a,b,line) in enumerate(dialogue[i]):
        sub+=str(j+1)+'\n'+clock(a)+' --> '+clock(b)+'\n'+line+'\n\n'
        cmd=['espeak-ng','-v',['ko+f3','ko+m3','ko+f2'][i],'-p',str([66,61,47][i]),'-s',str([149,155,143][i]),'-g','3','-w','raw.wav',line.replace('…',',')]
        subprocess.run(cmd,check=True)
        with wave.open('raw.wav','rb') as w:
            hz=w.getframerate()
            samples=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)
        active=np.where(np.abs(samples)>120)[0]
        assert len(active)>10
        samples=samples[max(0,active[0]-250):active[-1]+300]
        rate=max([1.08,1.04,1.01][i],len(samples)/hz/(b-a))
        y=np.interp(np.arange(0,len(samples),hz*rate/SR),np.arange(len(samples)),samples)
        y=np.tanh(y/(np.std(y)*2.95))
        mix(voice,y,a,.77)
        mix(voice,y,a+.085,.062)
        print('Korean speech',names[i],line,round(len(y)/SR,2))
    Path(path+'.srt').write_text(sub,encoding='utf8')
    def pop(at,freq,amp,fall):
        t=np.arange(int(.32*SR))/SR
        y=np.sin(2*np.pi*freq*(t+fall*.033*(1-np.exp(-t/.033))))*np.exp(-t*27)*(1-np.exp(-t*850))
        mix(foley,y,at,amp)
    if i==0:
        for t in (2.81,3.15):
            pop(t,155,.36,1.2);pop(t+.009,396,.09,.3)
    if i==1:
        h=rng.normal(0,.023,N)
        foley+=np.convolve(h,np.ones(5)/3,mode='same')
        for t in rng.uniform(0.05,8.92,72):pop(t,rng.uniform(650,1040),rng.uniform(.012,.042),-.59)
        pop(3.32,253,.24,-.57);pop(4.03,159,.26,.6)
    if i==2:
        pop(3.32,435,.23,1.6)
        pop(3.9,721,.16,-.63)
    pop(7.48,920,.072,.41)
    fade=np.minimum(1,np.minimum(np.arange(N),np.arange(N)[::-1])/(SR*.18))
    write(path+'-voice',voice);write(path+'-fx',foley*fade)
    write(path,voice+foley*fade)
if __name__=='__main__':
    Path('out').mkdir(exist_ok=True)
    for i in range(3):make(i)
