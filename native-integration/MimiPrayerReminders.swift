import Foundation
import UIKit
import UserNotifications
import WebKit

/// Install on the existing app web view. The host keeps its own notification delegate.
@available(iOS 15.0, *)
@MainActor
final class MimiPrayerReminders: NSObject, WKScriptMessageHandlerWithReply {
    static let shared = MimiPrayerReminders()
    private static let route = URL(string: "https://www.kawaiimuslimworld.com/mon-mimi/?from=apps#tapis")!
    private let prefix = "kmw.mimi.prayer."
    private let center = UNUserNotificationCenter.current()
    private let defaults = UserDefaults.standard
    private var queue: Task<Void, Never>?
    private weak var readyWebView: WKWebView?
    private var pendingTap = false
    private var lastTap: String?

    func install(in controller: WKUserContentController) {
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "kmMimiPrayer")
    }

    /// Call once the normal startup navigation is ready, including on cold launch.
    func webAppReady(_ webView: WKWebView) {
        readyWebView = webView
        openPendingTap()
    }

    /// Forward both the notification delegate response and scene connection options here.
    @discardableResult
    func handle(_ response: UNNotificationResponse) -> Bool {
        let id = response.notification.request.identifier
        guard id.hasPrefix(prefix), response.actionIdentifier == UNNotificationDefaultActionIdentifier else { return false }
        if lastTap != id {
            lastTap = id
            pendingTap = true
            openPendingTap()
        }
        return true
    }

    private func openPendingTap() {
        guard pendingTap, let webView = readyWebView else { return }
        pendingTap = false
        webView.load(URLRequest(url: Self.route))
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        let path = message.frameInfo.request.url?.path
        guard origin.protocol == "https", ["www.kawaiimuslimworld.com", "kawaiimuslimworld.com"].contains(origin.host),
              origin.port == 0 || origin.port == 443, path == "/mon-mimi" || path == "/mon-mimi/",
              let body = message.body as? [String: Any], let action = body["action"] as? String else {
            replyHandler(nil, "Origine inconnue.")
            return
        }
        let previous = queue
        queue = Task { @MainActor in
            await previous?.value
            do {
                try await perform(action, body: body)
                replyHandler(await status(), nil)
            } catch {
                replyHandler(nil, "Rappels indisponibles.")
            }
        }
    }

    private var city: String? { defaults.string(forKey: prefix + "city") }

    private func permission() async -> String {
        switch await center.notificationSettings().authorizationStatus {
        case .authorized, .provisional, .ephemeral: return "allowed"
        case .denied: return "denied"
        default: return "ask"
        }
    }

    private func status() async -> [String: Any] {
        let pending = await center.pendingNotificationRequests()
        let until = pending.filter { $0.identifier.hasPrefix(prefix) }
            .compactMap { ($0.trigger as? UNCalendarNotificationTrigger)?.nextTriggerDate() }.max()
        let access = await permission()
        return ["enabled": city != nil, "city": city ?? "", "permission": access,
                "until": (until?.timeIntervalSince1970 ?? 0) * 1000, "updated": defaults.double(forKey: prefix + "updated")]
    }

    private func clearReminders() async {
        let pending = await center.pendingNotificationRequests()
        center.removePendingNotificationRequests(withIdentifiers: pending.map(\.identifier).filter { $0.hasPrefix(prefix) })
        let delivered = await center.deliveredNotifications()
        center.removeDeliveredNotifications(withIdentifiers: delivered.map { $0.request.identifier }.filter { $0.hasPrefix(prefix) })
        defaults.removeObject(forKey: prefix + "updated")
    }

    private enum Failure: Error { case invalid }

    private func perform(_ action: String, body: [String: Any]) async throws {
        switch action {
        case "status":
            return
        case "settings":
            guard UIApplication.shared.applicationState == .active,
                  let url = URL(string: UIApplication.openSettingsURLString) else { throw Failure.invalid }
            _ = await UIApplication.shared.open(url)
        case "disable":
            defaults.removeObject(forKey: prefix + "city")
            await clearReminders()
        case "enable", "city":
            guard let selected = body["city"] as? String, !selected.isEmpty, selected.utf8.count <= 1024 else { throw Failure.invalid }
            if action == "enable" {
                guard UIApplication.shared.applicationState == .active else { throw Failure.invalid }
                guard try await center.requestAuthorization(options: [.alert, .sound]) else { return }
            } else if city == nil { return }
            if city != selected {
                await clearReminders()
                defaults.set(selected, forKey: prefix + "city")
            }
        case "schedule":
            guard let selected = body["city"] as? String, selected == city,
                  await permission() == "allowed", let slots = body["slots"] as? [[String: Any]],
                  !slots.isEmpty, slots.count <= 60 else { throw Failure.invalid }
            try await schedule(slots)
        default:
            throw Failure.invalid
        }
    }

    private func schedule(_ slots: [[String: Any]]) async throws {
        let now = Date()
        var upcoming = [String: Date]()
        for slot in slots {
            guard let key = slot["id"] as? String,
                  key.range(of: #"^20[0-9]{2}-[0-9]{2}-[0-9]{2}\.(Fajr|Dhuhr|Asr|Maghrib|Isha)$"#,
                            options: .regularExpression) != nil,
                  let ms = slot["at"] as? Double, ms.isFinite else { throw Failure.invalid }
            let date = Date(timeIntervalSince1970: ms / 1000)
            guard date.timeIntervalSince(now) <= 13 * 86400 else { throw Failure.invalid }
            if date > now { upcoming[prefix + key] = date }
        }
        guard !upcoming.isEmpty else { throw Failure.invalid }

        let pending = await center.pendingNotificationRequests()
        let others = pending.filter { !$0.identifier.hasPrefix(prefix) }.count
        let limit = min(60, max(0, 64 - others))
        guard limit > 0 else { throw Failure.invalid }
        var previous = [String: Date]()
        for request in pending where request.identifier.hasPrefix(prefix) {
            if let date = (request.trigger as? UNCalendarNotificationTrigger)?.nextTriggerDate(), date > now {
                previous[request.identifier] = date
            }
        }
        // Keep verified future entries if part of the timetable is temporarily unavailable.
        let merged = previous.merging(upcoming) { _, latest in latest }
        let selected = merged.sorted { $0.value < $1.value }.prefix(limit)
        let ids = Set(selected.map { $0.key })
        center.removePendingNotificationRequests(withIdentifiers: previous.keys.filter { !ids.contains($0) })
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT: 0)!
        for (id, date) in selected {
            if let old = previous[id], abs(old.timeIntervalSince(date)) < 1 { continue }
            if date <= Date() { continue }
            var components = calendar.dateComponents([.year, .month, .day, .hour, .minute, .second], from: date)
            components.timeZone = calendar.timeZone
            components.calendar = calendar
            let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
            let content = UNMutableNotificationContent()
            content.title = "Mimi"
            content.body = "C’est l’heure de prier"
            content.sound = .default
            try await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
        }
        defaults.set(Date().timeIntervalSince1970 * 1000, forKey: prefix + "updated")
    }
}
