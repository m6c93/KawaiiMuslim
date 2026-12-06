set -eu
adb shell input keyevent 82
adb install Kawaii-Muslim-World-test.apk
app=com.kawaiimuslimworld.android.test
adb shell am start -W -n "$app/com.kawaiimuslimworld.android.World"
sleep 6
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof "$app")
node android/smoke.mjs || { adb logcat -d -b crash | tail -30; exit 1; }
