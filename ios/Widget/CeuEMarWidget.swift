import SwiftUI
import UIKit
import WidgetKit

struct Moment: TimelineEntry {
    let date: Date
    var reading: Reading?
    var scene: CGImage?
    /// Pixels da imagem por ponto da tela.
    var scale: CGFloat = 1
}

struct Provider: TimelineProvider {
    /// Uma cena a cada meia hora, por 8 horas: a luz do fim da tarde muda depressa.
    private static let step: TimeInterval = 30 * 60
    private static let count = 16

    func placeholder(in _: Context) -> Moment { Moment(date: .now) }

    func getSnapshot(in context: Context, completion: @escaping (Moment) -> Void) {
        Task { completion(await moments(context, count: 1).first ?? Moment(date: .now)) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Moment>) -> Void) {
        Task {
            let all = await moments(context, count: Self.count)
            // Sem nada para mostrar, tenta de novo logo. O iPhone decide a hora exata.
            completion(all.isEmpty
                ? Timeline(entries: [Moment(date: .now)], policy: .after(.now + 15 * 60))
                : Timeline(entries: all, policy: .after(.now + 2 * 3600)))
        }
    }

    private func moments(_ context: Context, count: Int) async -> [Moment] {
        guard let engine = Engine(), await engine.load(Store.place) else { return [] }
        let screen = max(2, await UIScreen.main.scale)
        // Cada célula ocupa um número inteiro de pixels da tela, para o pontilhado não borrar.
        let across: CGFloat = context.family == .systemSmall ? 170 : 273
        let zoom = max(1, (context.displaySize.width * screen / across).rounded())
        let width = Int((context.displaySize.width * screen / zoom).rounded(.up))
        let height = Int((context.displaySize.height * screen / zoom).rounded(.up))
        let corner = Int((14 * screen / zoom).rounded())

        let now = Date.now
        let half = (now.timeIntervalSince1970 / Self.step).rounded(.up) * Self.step
        let dates = [now] + (0..<max(0, count - 1)).map { Date(timeIntervalSince1970: half + Double($0) * Self.step) }
        return dates.compactMap { date in
            autoreleasepool {
                guard let reading = engine.reading(at: date),
                      let scene = engine.scene(at: date, width: width, height: height, corner: corner) else { return nil }
                return Moment(date: date, reading: reading, scene: scene, scale: screen / zoom)
            }
        }
    }
}

private let ink = Color(red: 6 / 255, green: 14 / 255, blue: 36 / 255)
private let pale = Color(red: 207 / 255, green: 216 / 255, blue: 234 / 255)

struct WidgetView: View {
    @Environment(\.widgetFamily) private var family
    let moment: Moment

    var body: some View {
        Group {
            if let reading = moment.reading, let scene = moment.scene {
                ZStack(alignment: .bottom) {
                    Color.clear.overlay(alignment: .topLeading) {
                        Image(decorative: scene, scale: moment.scale).interpolation(.none).keepingColor()
                    }
                    .clipped()
                    band(reading)
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(spoken(reading))
            } else {
                Text("CÉU E MAR\nSem conexão com a previsão")
                    .font(.footnote.weight(.semibold))
                    .multilineTextAlignment(.center)
                    .foregroundStyle(.white)
                    .padding()
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .containerBackground(ink, for: .widget)
        .widgetURL(URL(string: "ceuemar://tempo"))
    }

    @ViewBuilder
    private func band(_ r: Reading) -> some View {
        Group {
            if family == .systemSmall {
                VStack(alignment: .leading, spacing: 1) {
                    title(r)
                    if let next = r.tides.first { turn(next) }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            } else {
                HStack(alignment: .bottom, spacing: 12) {
                    title(r)
                    Spacer(minLength: 0)
                    if !r.tides.isEmpty {
                        Link(destination: URL(string: "ceuemar://mare")!) {
                            VStack(alignment: .trailing, spacing: 1) {
                                Text(r.port.map { "Maré em \($0)" } ?? "Maré").foregroundStyle(pale)
                                HStack(spacing: 10) { ForEach(r.tides, id: \.self, content: turn) }
                            }
                        }
                    }
                }
            }
        }
        .font(.system(size: 12, weight: .medium).monospacedDigit())
        .foregroundStyle(.white)
        .lineLimit(1)
        .minimumScaleFactor(0.75)
        .padding(.horizontal, 14)
        .padding(.top, 7)
        .padding(.bottom, 11)
        .background(ink.opacity(0.78))
    }

    private func title(_ r: Reading) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(r.place).font(.system(size: 14, weight: .bold))
            Text(family == .systemSmall ? r.label : "\(r.label)  \(r.max)° \(r.min)°")
        }
    }

    private func turn(_ t: Reading.Turn) -> some View {
        HStack(spacing: 3) {
            Text(t.high ? "▲" : "▼")
                .foregroundStyle(t.high ? Color(red: 1, green: 159 / 255, blue: 94 / 255) : Color(red: 127 / 255, green: 178 / 255, blue: 1))
            Text(t.clock)
            Text(t.height).foregroundStyle(pale)
        }
    }

    private func spoken(_ r: Reading) -> String {
        let tides = r.tides.map { "\($0.high ? "Preamar" : "Baixa-mar") às \($0.clock), \($0.height)" }
        let place = r.port.map { "Maré em \($0)" }
        return (["\(r.place), \(r.temp) graus, \(r.label)", "Máxima \(r.max), mínima \(r.min)"] + [place].compactMap { $0 } + tides)
            .joined(separator: ". ")
    }
}

private extension Image {
    /// Com ícones tingidos, a cena continua nas cores dela.
    @ViewBuilder
    func keepingColor() -> some View {
        if #available(iOS 18, *) { widgetAccentedRenderingMode(.fullColor) } else { self }
    }
}

@main
struct CeuEMarWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "cidade", provider: Provider()) { WidgetView(moment: $0) }
            .configurationDisplayName("CÉU E MAR")
            .description("A sua cidade em pixel art, com a temperatura e a próxima maré. A maré é uma estimativa: não use para navegar.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
            .contentMarginsDisabled()
    }
}
