"""Build a device-local panel inside the existing Pages universe."""
from pathlib import Path
import json,sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import bundle
def install(target):
    html=bundle().decode()
    catalog=json.loads((target/'catalog.json').read_text())
    start=html.index('const D=')+len('const D=')
    end=html.index(',R=D.regions',start)
    d=json.loads(html[start:end])
    d['items']=[{key:row[key] for key in ('name','region','description')} for row in catalog['items']]
    html=html[:start]+json.dumps(d,ensure_ascii=False).replace('</','<\\/')+html[end:]
    html=html.replace('313개',str(len(d['items']))+'개').replace('313명',str(len(d['items']))+'명')
    css=(Path(__file__).parent/'web/embedded.css').read_text()
    html=html.replace('</style>',css+'</style>').replace('<link rel=manifest href="/app.webmanifest">','')
    html=html.replace('location.protocol === "file:"','true').replace('TEUMBYEOL　/　첫 접촉','첫 관측　✦　달그늘 정박지').replace('7일간의 체험 마을 둘러보기　→','먼저 마을 둘러보기　→').replace('한 기기 체험판 · 전 세계 중복 방지 기능은 없어. 서버판은 같은 데이터베이스 안에서 중복을 막아.','이 기기에 만남이 저장돼. 브라우저 데이터를 지우면 기록이 사라져.')
    assert 'offline = true' in html and len(d['items'])==len(catalog['items'])
    (target/'habitat.txt').write_text(html)
