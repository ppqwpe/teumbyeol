# 틈별 iPhone · WidgetKit
macOS와 Xcode, XcodeGen이 필요하다. orbit 폴더에서 아래를 실행한다.

```sh
python3 build.py
cp Orbit.html ios/Orbit.html
cd ios
xcodegen generate
open Teumbyeol.xcodeproj
```

두 타깃의 서명 팀, 고유 번들 ID와 같은 App Group을 지정한다. project.yml의 APP_GROUP과 Shared.swift의 suiteName을 같은 실제 그룹 값으로 바꾸고 두 타깃 모두 App Groups 권한을 연결한다. 기본값은 앱에 포함한 로컬 체험판이다. 서버를 쓸 때는 App.swift의 Observatory.endpoint에 직접 관리하는 HTTPS 원점을 지정한다.

홈 위젯은 앱 내 별 화면이 마지막으로 공유한 이름·감정·별 조각·성장 단계만 표시한다. 토큰과 암호는 공유하지 않는다. 알림은 사용자가 켠 뒤 기기 시간으로 매일 오후 7시에 울리는 로컬 알림이다. 원격 푸시, 스토어 배포 및 결제는 포함하지 않는다. 실기기에서 새 계정, 로그아웃 시 위젯 초기화, 알림 취소, 파일 저장과 외부 링크 처리를 확인해야 한다. Linux 작업 환경에서는 Xcode 빌드나 시뮬레이터 테스트를 진행하지 못했다.
