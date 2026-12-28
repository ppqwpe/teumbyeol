#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 build.py
cp Orbit.html ios/Orbit.html
cd ios
xcodegen generate
out=$(mktemp -d)
xcodebuild -project Teumbyeol.xcodeproj -target Teumbyeol -configuration Debug -sdk iphonesimulator CODE_SIGNING_ALLOWED=NO SYMROOT="$out" build
app="$out/Debug-iphonesimulator/Teumbyeol.app"
widget="$app/PlugIns/TeumbyeolWidget.appex"
test -s "$app/Orbit.html"
test -s "$widget/TeumbyeolWidget"
key() { /usr/libexec/PlistBuddy -c "Print :OrbitGroup" "$1/Info.plist"; }
test -n "$(key "$app")"
test "$(key "$app")" = "$(key "$widget")"
echo "App, embedded HTML, widget and group checked"
