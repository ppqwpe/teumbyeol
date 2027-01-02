import json,struct,subprocess,wave,zipfile
from pathlib import Path
from sound import names
root=Path('out')
for name in names+['three-keys']:
    data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(root/(name+'.mp4'))]))['streams']
    a=next(s for s in data if s['codec_type']=='audio')
    v=next(s for s in data if s['codec_type']=='video')
    print(name,v['width'],v['height'],v['nb_frames'],v['codec_name'],a['codec_name'],a['duration'])
    n=3 if name=='three-keys' else 1
    assert (v['width'],v['height'],int(v['nb_frames']))==(720,1280,216*n)
    assert abs(float(a['duration'])-9*n)<.12
    subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(root/(name+'.mp4')),'-f','null','-'],check=True)
    if n==3:continue
    with wave.open(str(root/(name+'-voice.wav'))) as f:assert f.getnframes()==9*44100
    b=(root/(name+'.glb')).read_bytes()
    assert b[:4]==b'glTF' and struct.unpack('<I',b[8:12])[0]==len(b)
    j=json.loads(b[20:20+struct.unpack('<I',b[12:16])[0]])
    assert len(j['meshes'])>=10
    print(name,len(j['meshes']),'meshes')
    assert (root/(name+'.blend')).stat().st_size>10000
with zipfile.ZipFile('three-keys.zip','w',zipfile.ZIP_DEFLATED) as z:
    for file in sorted(root.iterdir()):
        if file.suffix in ('.blend','.glb','.wav','.mp4','.srt','.jpg'):z.write(file)
    for file in sorted(Path('.').iterdir()):
        if file.suffix in ('.cpp','.py','.md'):z.write(file,arcname='source/'+file.name)
with zipfile.ZipFile('three-keys.zip') as z:assert z.testzip()==None
