import CoreGraphics
import Foundation
import JavaScriptCore

/// O que escrever sobre a cena numa hora.
struct Reading: Decodable {
    struct Turn: Decodable, Hashable {
        let high: Bool
        let clock: String
        let height: String
    }

    let place: String
    let temp: Int
    let label: String
    let max: Int
    let min: Int
    /// O porto da maré, quando o lugar não tem mar.
    let port: String?
    let tides: [Turn]
}

/// O mesmo código que desenha o site (src/widget.ts), rodando sem página.
final class Engine {
    private struct Plan: Decodable {
        let forecast: String
        let sea: String
        let port: String?
    }

    private let context: JSContext
    private let widget: JSValue

    init?() {
        guard let context = JSContext(),
              let url = Bundle.main.url(forResource: "engine", withExtension: "js"),
              let source = try? String(contentsOf: url, encoding: .utf8) else { return nil }
        context.exceptionHandler = { _, error in NSLog("motor: %@", error?.toString() ?? "?") }
        context.evaluateScript(source)
        guard let widget = context.objectForKeyedSubscript("widget"), widget.isObject else { return nil }
        self.context = context
        self.widget = widget
    }

    /// Baixa o tempo e a maré de um lugar. Falso se não há previsão nem guardada.
    func load(_ place: String) async -> Bool {
        guard let json = call("plan", place)?.toString(),
              let plan = try? JSONDecoder().decode(Plan.self, from: Data(json.utf8)) else { return false }
        async let sea = Store.fetch(plan.sea, as: "mar")
        async let port = Store.fetch(plan.port, as: "porto")
        guard let forecast = await Store.fetch(plan.forecast, as: "tempo") else { return false }
        let (own, near) = await (sea, port)
        return call("load", forecast, own ?? NSNull(), near ?? NSNull()) != nil
    }

    func reading(at date: Date) -> Reading? {
        guard let json = call("info", date.timeIntervalSince1970 * 1000), json.isString else { return nil }
        return try? JSONDecoder().decode(Reading.self, from: Data(json.toString().utf8))
    }

    /// A cena em células, uma por pixel.
    func scene(at date: Date, width: Int, height: Int, corner: Int) -> CGImage? {
        guard let pixels = call("paint", date.timeIntervalSince1970 * 1000, width, height, corner), pixels.isObject,
              let bytes = JSObjectGetTypedArrayBytesPtr(context.jsGlobalContextRef, pixels.jsValueRef, nil) else { return nil }
        let palette = 256 * 3
        let data = Data(bytes: bytes + palette, count: width * height)
        let colors = CGColorSpace(
            indexedBaseSpace: CGColorSpace(name: CGColorSpace.sRGB)!, last: 255,
            colorTable: bytes.assumingMemoryBound(to: UInt8.self))
        // O iPhone encerra um widget que passa de uns 30 MB: limpa a sobra de cada cena.
        JSGarbageCollect(context.jsGlobalContextRef)
        guard let colors, let provider = CGDataProvider(data: data as CFData) else { return nil }
        return CGImage(
            width: width, height: height, bitsPerComponent: 8, bitsPerPixel: 8, bytesPerRow: width,
            space: colors, bitmapInfo: [],
            provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
    }

    /// Chama uma função do motor; nil se ela falhou.
    private func call(_ name: String, _ arguments: Any...) -> JSValue? {
        context.exception = nil
        var failed = false
        let log = context.exceptionHandler
        context.exceptionHandler = { failed = true; log?($0, $1) }
        defer { context.exceptionHandler = log }
        let value = widget.invokeMethod(name, withArguments: arguments)
        return failed ? nil : value
    }
}
