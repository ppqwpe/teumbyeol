# 틈별 · 무한궤도

첫 화면은 달그늘 정박지다. 모찌를 누르면 친구의 이야기를 읽고, 지역 이름을 누르면 여섯 행성 중 다음 목적지를 고른다. 아래에는 자동항해, 도감, 내 마을, 내 친구, 선물함을 둔다. 우주 산책과 내 마을은 현재 카메라 위에서 열리고, 닫으면 좌표가 유지된다.

## 참고한 조작과 화면

|공개 페이지|틈별에서 적용한 선택|
|---|---|
|[Pixilart](https://www.pixilart.com/)|첫 화면에서 바로 눌러 보는 대상과 도감 탐색을 분리했다.|
|[Pixquare](https://www.pixquare.art/)|손가락으로 움직일 때 화면 중앙을 가리지 않도록 조작을 가장자리로 보냈다.|
|[Lospec](https://lospec.com/palette-list)|도감의 검색과 지역 필터를 함께 유지했다. 배경은 보라와 남색, 행동은 민트색으로 구별한다.|
|[Piskel](https://www.piskelapp.com/)과 [Aseprite](https://aseprite.org/)|작은 크기에서도 윤곽을 읽도록 도트 아이콘과 원래 스프라이트를 사용했다.|
|[Kairosoft](https://kairosoft.net/)|마을에서 방과 주민을 먼저 보여 주고 생활과 공방은 직접 열게 했다.|
|[100,000 Stars](https://stars.chromeexperiments.com/)|우주를 이동하며 개체를 골라 보는 탐색 구조와 거리별 배경 움직임을 연결했다.|

## 배포와 데이터

저장소 루트에서 python3 extract-site.py 를 실행하고 python3 -m http.server --directory _site 로 확인한다. Pages는 기존 _site만 배포한다. 폰트는 Galmuri11이며 public/Galmuri-LICENSE.txt를 포함한다.

마을은 처음 열 때 habitat.txt를 읽어 같은 출처의 대화상자에 표시한다. 공개 도감 catalog.json에서 이름, 지역, 설명을 가져온다. 개인 마을은 기기 브라우저 저장소를 사용하며 임시 체험 마을과 구분한다. 우주에서 찜한 친구와 마을 주민은 별도 기록이다. 계정 서버나 결제 서비스는 이 배포에 연결하지 않는다.
