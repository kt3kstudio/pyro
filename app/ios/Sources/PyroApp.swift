import Gawa
import SwiftUI
import WebKit

@main
struct PyroApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color(Shell.night).ignoresSafeArea())
                .preferredColorScheme(.dark)
        }
    }
}

/// 同梱した Web 版(dist/)を WKWebView に出す
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Shell { Shell() }
    func makeUIView(context: Context) -> WKWebView { context.coordinator.webView }
    func updateUIView(_ webView: WKWebView, context: Context) {}
    static func dismantleUIView(_ webView: WKWebView, coordinator: Shell) { coordinator.bridge.detach() }
}

struct PutSave: Decodable {
    let json: String
}

/// WebView を持ち、src/host.ts の頼みに答える
@MainActor
final class Shell: NSObject, WKNavigationDelegate {
    /// 保存した中身はこの名前にひもづく。公開したら変えない
    static let origin = URL(string: "app://localhost")!
    static let night = UIColor(red: 0x12 / 255, green: 0x0E / 255, blue: 0x1F / 255, alpha: 1)

    let webView: WKWebView
    let bridge: GawaBridge

    override init() {
        let root = Bundle.main.url(forResource: "dist", withExtension: nil)!
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(GawaSchemeHandler(root: root), forURLScheme: "app")
        // 画面に触れる前から、ロゴやタイトルの音を鳴らせるようにする。WebView を作る前に決めておく
        config.mediaTypesRequiringUserActionForPlayback = []
        #if DEBUG
            if ProcessInfo.processInfo.environment["PROBE_GESTURE"] != nil { config.mediaTypesRequiringUserActionForPlayback = .all }
            config.userContentController.addUserScript(WKUserScript(source: Probe.script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
            config.userContentController.add(Probe(), name: "probe")
        #endif
        webView = WKWebView(frame: .zero, configuration: config)
        bridge = GawaBridge(allowedOrigins: [Shell.origin])
        super.init()

        // 切り欠きと下の帯の余白は、ページが env(safe-area-inset-*) で取る
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.bounces = false
        webView.scrollView.showsVerticalScrollIndicator = false
        webView.isOpaque = false
        webView.backgroundColor = Shell.night
        webView.scrollView.backgroundColor = Shell.night
        webView.navigationDelegate = self
        #if DEBUG
            webView.isInspectable = true
        #endif

        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let save = dir.appendingPathComponent("save.json")
        bridge.router.register("save.put") { (p: PutSave) async throws -> Void in
            try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            try p.json.write(to: save, atomically: true, encoding: .utf8)
        }
        bridge.router.register("save.get") { () async throws -> String? in
            guard FileManager.default.fileExists(atPath: save.path) else { return nil }
            return try String(contentsOf: save, encoding: .utf8)
        }
        bridge.router.register("haptic.clear") { () async throws -> Void in
            await UINotificationFeedbackGenerator().notificationOccurred(.success)
        }
        bridge.attach(to: webView)
        webView.load(URLRequest(url: Shell.origin.appendingPathComponent("index.html")))
    }

    /// メモリ不足で描画側が止められたら、読み直す。進み具合は保存してある
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
}

#if DEBUG
    /// CI 用。触れずに音が動き出したかを、ファイルに残す
    final class Probe: NSObject, WKScriptMessageHandler {
        static let script = """
            { const A = AudioContext; let c, n = 0; window.AudioContext = class extends A { constructor(...a) { super(...a); c = this; n++; } };
              setInterval(() => webkit.messageHandlers.probe.postMessage(c ? c.state + ' ' + c.currentTime.toFixed(1) + ' made ' + n : 'none'), 1000); }
            """
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            try? "\(message.body)".write(to: dir.appendingPathComponent("audio.txt"), atomically: true, encoding: .utf8)
        }
    }
#endif
