import SwiftUI
import UniformTypeIdentifiers
import WebKit
import WidgetKit

/// O site, servido de dentro do app por um endereço próprio.
struct WebView: UIViewRepresentable {
    static let scheme = "ceuemar-web"
    let tab: String

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(Files(), forURLScheme: Self.scheme)
        config.userContentController.add(context.coordinator, name: "place")
        let view = WKWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.bounces = false
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        #if DEBUG
        view.isInspectable = true
        #endif
        context.coordinator.tab = tab
        view.load(URLRequest(url: URL(string: "\(Self.scheme)://app/index.html#\(tab)")!))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {
        guard context.coordinator.tab != tab else { return }
        context.coordinator.tab = tab
        view.evaluateJavaScript("location.hash = '#\(tab)'")
    }

    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
        var tab = ""

        /// A página avisa a cidade escolhida, e o widget passa a mostrá-la.
        func userContentController(_: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let place = message.body as? String, place != Store.place else { return }
            Store.place = place
            WidgetCenter.shared.reloadAllTimelines()
        }

        /// Os links dos créditos e da Marinha abrem no navegador.
        func webView(_: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let url = action.request.url, url.scheme != WebView.scheme else { return .allow }
            if action.navigationType == .linkActivated { await UIApplication.shared.open(url) }
            return .cancel
        }

        /// O iPhone às vezes encerra a página de um app parado no fundo.
        func webViewWebContentProcessDidTerminate(_ view: WKWebView) { view.reload() }
    }
}

/// Entrega os arquivos da pasta web.
private final class Files: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL

    func webView(_: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let type = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        let headers = ["Content-Type": type, "Content-Length": "\(data.count)", "Access-Control-Allow-Origin": "*"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_: WKWebView, stop _: WKURLSchemeTask) {}
}
