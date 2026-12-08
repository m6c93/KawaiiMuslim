import UIKit
import WebKit

// Register once on the game's WKUserContentController before loading:
// controller.add(MimiHaptics(), name: "kmMimiHaptics")
@MainActor
final class MimiHaptics: NSObject, WKScriptMessageHandler {
    private var last = -1.0
    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        let origin = message.frameInfo.securityOrigin
        guard origin.protocol == "https",
              ["www.kawaiimuslimworld.com", "kawaiimuslimworld.com"].contains(origin.host),
              origin.port == 0 || origin.port == 443,
              let path = message.frameInfo.request.url?.path,
              path == "/applications/mimi" || path.hasPrefix("/applications/mimi/"),
              UIApplication.shared.applicationState == .active,
              let event = message.body as? String else { return }
        let now = ProcessInfo.processInfo.systemUptime
        guard now-last >= 0.04 else { return }
        switch event {
        case "light": UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case "medium": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
        case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
        case "warning": UINotificationFeedbackGenerator().notificationOccurred(.warning)
        case "error": UINotificationFeedbackGenerator().notificationOccurred(.error)
        default: return
        }
        last = now
    }
}
