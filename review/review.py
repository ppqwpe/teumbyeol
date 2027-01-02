"""Offline technical review. Run: python3 review.py path/to/your/video-folder
Requires ffmpeg, ffprobe, numpy and Pillow. No downloads or uploads.
"""
from pathlib import Path
import csv,json,subprocess,sys
import numpy as np
from PIL import Image, ImageDraw

def ff(file,*args):
    return subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(file),*args,"pipe:1"])

def analyze(file,folder,k):
    streams=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(file)]))
    meta=next(x for x in streams["streams"] if x["codec_type"]=="video")
    length=float(streams["format"]["duration"])
    frames=np.frombuffer(ff(file,"-an","-vf","fps=10,scale=72:128:force_original_aspect_ratio=decrease,pad=72:128:(ow-iw)/2:(oh-ih)/2","-pix_fmt","rgb24","-f","rawvideo"),dtype=np.uint8).reshape(-1,128,72,3)
    if len(frames)<2:raise ValueError("too short")
    luma=frames.mean(axis=3)
    motion=np.abs(np.diff(luma,axis=0)).mean(axis=(1,2))
    cuts=[]
    for j in np.where(motion>max(24,np.median(motion)*5))[0]:
        if not cuts or (j+1)/10-cuts[-1]>.25:cuts.append((j+1)/10)
    initial=round(float(motion[:10].mean()),2)
    gap=round(float(np.abs(luma[0]-luma[-1]).mean()),2)
    audio=any(x["codec_type"]=="audio" for x in streams["streams"])
    start=active=""
    if audio:
        pcm=np.frombuffer(ff(file,"-vn","-ac","1","-ar","8000","-f","s16le"),dtype="<i2").astype(float)
        if len(pcm)>=400:
            rms=np.sqrt((pcm[:len(pcm)//400*400].reshape(-1,400)**2).mean(axis=1))
            hit=np.where(rms>max(145,np.percentile(rms,90)*.075))[0]
            if len(hit):start=round(hit[0]*.05,2)
            active=round(len(hit)/len(rms),3)
    sheet=Image.new("RGB",(6*144,288),"#161623")
    d=ImageDraw.Draw(sheet)
    for col,j in enumerate(np.linspace(0,len(frames)-1,6,dtype=int)):
        sheet.paste(Image.fromarray(frames[j]).resize((144,256)),(col*144,0))
        d.text((col*144+8,263),f"{j/10:.1f}s",fill="white")
    sheet.save(folder/f"{k:02d}.jpg",quality=93)
    return [k,"확인",file.name,round(length,2),meta["width"],meta["height"],initial," / ".join(map(str,cuts)),start,active,gap]

if __name__=="__main__":
    root=Path(sys.argv[1])
    files=sorted(f for f in root.iterdir() if f.suffix.lower() in (".mov",".mp4",".mkv",".webm",".m4v") and f.is_file())
    out=Path("review-result")
    out.mkdir(exist_ok=True)
    with (out/"review.csv").open("w",encoding="utf-8-sig",newline="") as h:
        w=csv.writer(h)
        w.writerow("순번 검증 파일 길이초 가로 세로 첫1초변화 전환후보초 첫소리초 소리비율 양끝차 첫장면 대사 감정전환 연출유형".split())
        for i in range(max(17,len(files))):
            row=[i+1,"미확인"]
            if i<len(files):
                try:row=analyze(files[i],out,i+1)
                except Exception as exc:
                    row=[i+1,"읽기실패",files[i].name]
                    print(i+1,type(exc).__name__)
            if len(row)>2 and row[2].lstrip().startswith(("=","+","-","@")):row[2]="'"+row[2]
            w.writerow(row+[""]*(15-len(row)))
    print(len(files),"local videos; see review-result")
