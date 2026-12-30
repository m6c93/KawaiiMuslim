set -eu
adb shell input keyevent 82
case "${1:-phone}" in
  tablet) adb shell wm size 600x960; adb shell wm density 120 ;;
  phone) adb shell wm size 810x1800; adb shell wm density 320 ;;
  small) adb shell wm size 720x1440; adb shell wm density 320 ;;
esac
# A local server at the pinned checkout, accessible only through this emulator.
node android/qa-server.mjs qa-site > /tmp/kmw-qa-server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for i in $(seq 1 20); do
  if curl -fsS http://127.0.0.1:8765/__qa_health >/dev/null; then break; fi
  sleep 1
done
curl -fsS http://127.0.0.1:8765/__qa_health
adb reverse tcp:8765 tcp:8765
export KMW_QA_ORIGIN=http://127.0.0.1:8765
export KMW_QA_SERVER_PID=$server
sha256sum Kawaii-Muslim-World-test.apk
adb install Kawaii-Muslim-World-test.apk
app=com.kawaiimuslimworld.android.test
adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n "$app/com.kawaiimuslimworld.android.World"
sleep 6
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof "$app")
node android/qa.mjs "${2:-guest}" "${1:-phone}" || { timeout 8 adb logcat -d -b crash | tail -30; exit 1; }
