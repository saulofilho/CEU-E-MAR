import SwiftUI

@main
struct CeuEMarApp: App {
    @State private var tab = "tempo"

    var body: some Scene {
        WindowGroup {
            WebView(tab: tab)
                .ignoresSafeArea()
                .background(Color(red: 6 / 255, green: 14 / 255, blue: 36 / 255))
                .preferredColorScheme(.dark)
                // O widget abre ceuemar://tempo ou ceuemar://mare.
                .onOpenURL { url in
                    if let host = url.host(), ["tempo", "mare"].contains(host) { tab = host }
                }
        }
    }
}
