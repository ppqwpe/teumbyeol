# 틈별 · 궤도 마을 | Orbit Village

공개 GitHub Pages는 저장소 루트의 extract-site.py와 orbit/embed.py로 도감 315명과 기기판을 연결한다. Orbit.html 독립판에는 313명 설명이 들어 있다. Python 계정 서버는 별도로 실행한다. 종족명과 사건, 세계 규칙은 창작 제안이다.

## v18 인계

공개판은 내 별 하단의 기억 보관함에서 현재 주민을 하나의 보관본으로 저장한다. 복원하면 이후 진행이 바뀐다. 보관함은 현재 브라우저 전용이며 계보·찜·모찌 산책 날짜는 제외한다. 사이트 데이터를 지우기 전에는 별도 백업이 필요하다.

서버판에서 암호 변경을 선택하면 현재 암호와 새 암호를 확인하고 같은 계정의 모든 세션을 종료한다. 기기판과 서버판의 저장 데이터는 자동으로 합쳐지지 않는다. 서버는 내부 시험용이다.

저장소 루트에서 다음 검사를 실행한다.

```sh
python3 extract-site.py
node orbit/tests/trails.mjs
node orbit/tests/life.mjs
node orbit/tests/silhouettes.mjs
```

아래 개발 환경을 설치한 후 orbit 폴더에서 `.venv/bin/python -m playwright install chromium webkit`과 `.venv/bin/python tests/pages.py`로 공개판도 테스트한다. iOS 절차는 [전용 문서](ios/README.md)를 따른다.

## 처음 실행하기
Python 3.10 이상을 사용한다. 아래 명령은 이 README가 있는 orbit 폴더 기준이다.

```sh
python3 build.py
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python launch.py
```

Windows에서는 py build.py, py -m venv .venv를 실행한 다음 .venv\\Scripts\\python.exe로 설치와 실행을 진행한다. 서버 주소는 http://127.0.0.1:8731 이다. 새 별칭, 10자 이상의 테스트용 암호로 계정을 만든다. 실명이나 재사용하는 암호는 쓰지 않는다. 이전 서버에서 넘어올 때는 원본을 종료하고 world.sqlite 사본만 첫 실행 전에 이 폴더로 복사한다. 기존 파일은 덮어쓰지 않는다. 서버를 다시 시작하면 재로그인이 필요하다.

build.py가 생성한 Orbit.html은 서버 없이도 실행된다. 체험 마을은 가상의 일주일을 담은 예시다. 기기판은 브라우저 한 곳에 저장되며 상대 계정, 공용 장터, 시간 계산은 서버판과 차이가 있다. 기기판의 상점은 모의 거래다. 저장 데이터가 있는 브라우저를 지우면 기록을 잃을 수 있다.

## 해볼 일
1. 생활에서 간식을 고른다. 좋아하는 먹이는 성장 점수가 두 배다. 종족마다 시작 시각과 서식지가 달라지고 서식지에서 기운이 천천히 줄어든다. 새싹, 산책꾼, 별지기로 성장한다. 성장 지표는 끼니, 일, 첫 방문, 함께한 날짜에 따라 달라진다.
2. 매일 한 직업을 경험한다. 일하면 별 조각 3개를 받는다. 한 일을 3회 이상 반복하면 기질과 시간별 행동에 반영된다. 서버의 최근 7일 일 기록이 마을 행사를 정한다. 직업과 간식의 날짜 기준은 서울이다. 친밀도는 돌봄과 이웃 산책을 합산한 개인 지표다. 우체국에서는 이웃별 산책 횟수를 본다.
3. 자유 탐험에서 터치 또는 화살표로 52×36 지도를 걷는다. 걸음 기록하기로 최대 64칸씩 저장한다. 정거장 첫 방문 보상은 두 조각이다. 기존 산책의 여섯 편지와 별개의 탐험이다.
4. 공방에서 8×8 도안을 두 색 이상으로 그리고 1~10조각에 등록한다. 다른 계정에서 사서 방에 걸 수 있다. 판매자 잔액과 구매 내역은 한 트랜잭션 안에서 바뀐다. 별 조각은 현금 교환이 불가능하다. 실물 배송과 카드 결제는 지원하지 않는다.
5. 계보·임티·굿즈·마을·우체국·관측일지를 이용한다. 계보의 연구용 자손과 실제 등록 개체는 분리한다. 생성 번호와 마스크는 기존 05판 그대로 유지한다. 영어는 가입, 메뉴, 지도, 생활, 공방 일부만 적용되며 본문과 기록은 주로 한국어다.

## Online pilot
Run the Python server locally or point a domain at a Docker host. In orbit/, set ORBIT_DOMAIN to the hostname without a scheme or path, then run the following commands. Caddy terminates HTTPS. Keep only a single application instance and persist the world volume. Account sessions are in memory. There is no email recovery. This is a small pilot with user-generated patterns, not a moderated public marketplace.

```sh
docker compose config
docker compose up -d --build
```

공용 서버는 별도의 도메인, 호스트, 80·443 포트가 필요하다. Dockerfile과 compose.yaml은 배포용 설정이며 저장소에 올리는 것만으로 서버가 열리지 않는다. 실제 서비스 이전에 이용자 신고·차단, 콘텐츠 심사, 계정 복구·삭제, 부하·보안 점검과 백업 운영을 마련한다. 로그인 횟수 제한은 프로세스 기준이다. 서버는 요청을 잠금으로 직렬화하고 SQLite를 사용한다. 서버판에서 전역 중복 방지 범위는 같은 데이터베이스와 형상 버전이다.

## 파일과 책임
- world.py의 Companion은 개체 상태, Expedition은 경로와 첫 방문, PatternMarket은 거래, LivingWorld는 요청 단위를 담당한다.
- gateway.py는 HTTP 경계, server.py는 세션 및 DB 트랜잭션, village.py는 한 시간 단위 생활과 관계·마을 기록을 맡는다.
- web/orbit.js의 OrbitHub, WorldMap, PixelStudio, PocketWorld는 새 화면과 기기판 동작을 담당한다. web/ 아래 호환 모듈과 함께 build.py가 단일 HTML을 만든다.
- shapes.txt는 기존 생성기에서 검증한 6개 계통의 형상 번호를 비트 단위로 압축한 자료다. 임의로 순서를 변경하지 않는다.
- ios/는 SwiftUI 앱과 WidgetKit 확장 소스다. 설정은 ios/README.md를 참고한다.

## 복구와 검증
서버를 종료한 뒤 python3 backup.py를 실행한다. 새 폴더에서 python3 backup.py --source 백업파일.sqlite --to world.sqlite 로 복원한다. 백업은 개인정보를 포함하므로 Git에 넣지 않는다.

```sh
python3 -m unittest discover -s tests -v
python3 build.py
.venv/bin/python -m pip install playwright ruff
.venv/bin/python -m playwright install chromium
.venv/bin/python tests/browser.py
.venv/bin/ruff check .
```

브라우저 테스트는 TB_BROWSER 환경변수로 Chromium 경로를 지정할 수 있다. 임시 메모리 DB에서만 시험한다. Linux에서 서버 테스트와 Chromium 흐름을 확인했다. iOS 빌드, 실기기 검수, 실제 인터넷 배포 및 결제는 수행하지 않았다.
