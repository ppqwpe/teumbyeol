import SwiftUI
import WebKit
import WidgetKit
import UserNotifications

@main
struct TeumbyeolApp: App {
    @State private var message = ""
    @State private var pending = false
    var body: some Scene {
        WindowGroup {
            VStack(spacing: 0) {
                Observatory()
                HStack {
                    Button("저녁 7시 알림") { reminder() }
                    Spacer()
                    Button("알림 끄기") {
                        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ["evening"])
                        UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: ["evening"])
                        message = "알림을 껐어."
                    }
                }.padding().disabled(pending)
                if ResidentSnapshot.defaults == nil {
                    Text("위젯 연결을 확인해 줘. 앱 안의 기록은 계속 쓸 수 있어.").font(.caption)
                }
                if !message.isEmpty { Text(message).font(.caption) }
            }.preferredColorScheme(.dark)
        }
    }

    private func reminder() {
        pending = true
        Task { @MainActor in
            defer { pending = false }
            do {
                let center = UNUserNotificationCenter.current()
                guard try await center.requestAuthorization(options: [.alert, .sound]) else {
                    message = "설정에서 알림 권한을 확인해 줘."
                    return
                }
                let content = UNMutableNotificationContent()
                content.title = "틈별"
                content.body = "오늘의 관측일지를 펼쳐 볼까?"
                let trigger = UNCalendarNotificationTrigger(dateMatching: DateComponents(hour: 19, minute: 0), repeats: true)
                try await center.add(UNNotificationRequest(identifier: "evening", content: content, trigger: trigger))
                message = "기기 시간 기준 매일 저녁 7시에 알려 줄게."
            } catch { message = error.localizedDescription }
        }
    }
}

struct Observatory: UIViewRepresentable {
    // Set to the HTTPS root of a trusted Orbit deployment to use server accounts.
    static let endpoint: URL? = nil
    func makeCoordinator() -> Bridge { Bridge() }
    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.userContentController.add(context.coordinator, name: "resident")
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = context.coordinator
        if let url = Self.endpoint, url.scheme == "https" {
            view.load(URLRequest(url: url))
        } else if let file = Bundle.main.url(forResource: "Orbit", withExtension: "html") {
            view.loadFileURL(file, allowingReadAccessTo: file)
        }
        return view
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
    static func dismantleUIView(_ view: WKWebView, coordinator: Bridge) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "resident")
    }

    final class Bridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url else { decisionHandler(.cancel); return }
            let trusted = Self.accepts(url)
            decisionHandler(trusted ? .allow : .cancel)
        }
        private static func accepts(_ url: URL) -> Bool {
            if url.isFileURL {
                return Observatory.endpoint == nil && url.standardizedFileURL == Bundle.main.url(forResource: "Orbit", withExtension: "html")?.standardizedFileURL
            }
            return Observatory.endpoint != nil &&
                (url.scheme == "https" && url.host == Observatory.endpoint?.host && url.port == Observatory.endpoint?.port)
        }
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame, let url = message.webView?.url, Self.accepts(url) else { return }
            if message.body as? String == "clear" {
                guard ResidentSnapshot.update(nil) else { return }
            } else {
                guard JSONSerialization.isValidJSONObject(message.body),
                      let data = try? JSONSerialization.data(withJSONObject: message.body),
                      let snapshot = try? JSONDecoder().decode(ResidentSnapshot.self, from: data),
                      ResidentSnapshot.update(snapshot) else { return }
            }
            WidgetCenter.shared.reloadTimelines(ofKind: "TeumbyeolResident")
        }
    }
}
