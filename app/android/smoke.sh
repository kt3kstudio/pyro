#!/usr/bin/env bash
# CI のエミュレーターで Pyro.apk を開き、動いていることを確かめて画面を撮る
set -uo pipefail
id=io.github.kt3kstudio.pyro
adb install Pyro.apk || exit 1
adb logcat -c
adb shell am start -W -n "$id/.MainActivity"
sleep 15
node app/android/look.mjs; ok=$?
adb exec-out screencap -p > android-title.png
adb logcat -d > android-log.txt
echo "tile memory warnings: $(grep -c 'tile memory limits' android-log.txt)"
# 比べるため、WebView の元の設定でも開く
adb shell am force-stop "$id"; adb shell am start -W -n "$id/.MainActivity" --es probe 1; sleep 15
WANT=suspended node app/android/look.mjs || ok=1
if grep -E "FATAL EXCEPTION|chromium.*Uncaught" android-log.txt; then exit 1; fi
exit $ok
