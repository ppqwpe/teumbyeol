# 틈별 iPhone · WidgetKit
macOS와 Xcode, XcodeGen이 필요하다. orbit 폴더에서 아래를 실행한다.

```sh
python3 build.py
cp Orbit.html ios/Orbit.html
cd ios
xcodegen generate
open Teumbyeol.xcodeproj
```

두 타깃의 서명 팀, 고유 번들 ID와 같은 App Group을 지정한다. project.yml에서 APP_GROUP을 한 번 설정하면 두 타깃의 Info.plist와 서명 권한이 같은 값을 쓴다. 두 타깃 모두 App Groups 권한을 연결한다. 기본값은 앱에 포함한 로컬 체험판이다. 서버를 쓸 때는 App.swift의 Observatory.endpoint에 직접 관리하는 HTTPS 원점을 지정한다.

홈 위젯은 최근 공유한 이름·감정·별 조각·성장 단계와 갱신 시간을 표시한다. 생활이나 탐험이 저장되면 위젯을 갱신한다. 토큰과 암호는 공유하지 않는다. 알림은 사용자가 켠 뒤 기기 시간으로 매일 오후 7시에 울리는 로컬 알림이다. 원격 푸시, 스토어 배포 및 결제는 포함하지 않는다. 실기기에서 새 계정, 로그아웃 시 위젯 초기화, 알림 취소, 파일 저장과 외부 링크 처리를 확인해야 한다. Linux 작업 환경에서는 Xcode 빌드나 시뮬레이터 테스트를 진행하지 못했다.


서명 없는 빌드 검사는 저장소 루트에서 `bash orbit/ios/check.sh`로 실행한다. XcodeGen이 plist와 프로젝트를 생성하므로 설정 변경은 project.yml에서 한다. 검사 스크립트는 앱과 위젯을 시뮬레이터용으로 빌드하고 HTML과 두 타깃의 그룹 값을 대조한다. 실기기에서는 새 데이터가 위젯에 나타나는지, 로그아웃하면 지워지는지, 권한 거부 뒤 다시 알림을 켜고 끌 수 있는지 확인한다.
