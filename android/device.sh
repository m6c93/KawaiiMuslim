set -eu
adb shell input keyevent 82
case "${1:-phone}" in
  tablet) adb shell wm size 800x1280; adb shell wm density 160 ;;
  phone) adb shell wm size 810x1800; adb shell wm density 320 ;;
  small) adb shell wm size 720x1440; adb shell wm density 320 ;;
esac
# Wait for DNS registration after the cold boot and the display change.
adb shell svc wifi enable
for i in $(seq 1 18); do
  if adb shell ping -c1 -W1 www.kawaiimuslimworld.com 2>&1 | grep -q 'PING'; then break; fi
  if [ "$i" = 9 ]; then adb shell svc wifi disable; sleep 2; adb shell svc wifi enable; fi
  sleep 2
done
sha256sum Kawaii-Muslim-World-test.apk
adb install Kawaii-Muslim-World-test.apk
app=com.kawaiimuslimworld.android.test
adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n "$app/com.kawaiimuslimworld.android.World"
sleep 6
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof "$app")
node android/qa.mjs "${2:-guest}" "${1:-phone}" || { timeout 8 adb logcat -d -b crash | tail -30; exit 1; }
