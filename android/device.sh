set -eu
adb shell input keyevent 82
case "${1:-phone}" in
  tablet) adb shell wm size 1600x2400; adb shell wm density 280 ;;
  small) adb shell wm size 720x1440; adb shell wm density 320 ;;
esac
adb install Kawaii-Muslim-World-test.apk
app=com.kawaiimuslimworld.android.test
adb shell am start -W -n "$app/com.kawaiimuslimworld.android.World"
sleep 6
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof "$app")
node android/qa.mjs "${2:-guest}" || { timeout 8 adb logcat -d -b crash | tail -30; exit 1; }
