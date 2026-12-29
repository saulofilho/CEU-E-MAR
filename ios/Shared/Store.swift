import Foundation

/// O que o app e o widget dividem: a cidade escolhida e as últimas respostas do Open-Meteo.
enum Store {
    /// O mesmo grupo de Config/*.entitlements.
    static let group = "group.io.github.saulofilho.ceuemar"
    private static let defaults = UserDefaults(suiteName: group)

    /// Igual à primeira cidade do site.
    private static let first = #"{"id":3448439,"name":"São Paulo","region":"São Paulo, Brasil","country":"BR","latitude":-23.5475,"longitude":-46.63611}"#

    static var place: String {
        get { defaults?.string(forKey: "place") ?? first }
        set { defaults?.set(newValue, forKey: "place") }
    }

    private static func file(_ name: String) -> URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?
            .appendingPathComponent("\(name).json")
    }

    /// Baixa um endereço. Sem internet, devolve a última resposta dele, se for do mesmo endereço.
    static func fetch(_ address: String?, as name: String) async -> String? {
        guard let address, let url = URL(string: address) else { return nil }
        let cache = file(name)
        var request = URLRequest(url: url)
        request.timeoutInterval = 12
        if let (data, response) = try? await URLSession.shared.data(for: request),
           (response as? HTTPURLResponse)?.statusCode == 200,
           let text = String(data: data, encoding: .utf8) {
            if let cache { try? "\(address)\n\(text)".write(to: cache, atomically: true, encoding: .utf8) }
            return text
        }
        guard let cache, let old = try? String(contentsOf: cache, encoding: .utf8), old.hasPrefix("\(address)\n") else { return nil }
        return String(old.dropFirst(address.count + 1))
    }
}
