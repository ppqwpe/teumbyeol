import SwiftUI
import WidgetKit

struct ResidentEntry: TimelineEntry {
    let date: Date
    let snapshot: ResidentSnapshot
}
struct ResidentProvider: TimelineProvider {
    func placeholder(in context: Context) -> ResidentEntry { ResidentEntry(date: Date(), snapshot: .placeholder) }
    func getSnapshot(in context: Context, completion: @escaping (ResidentEntry) -> Void) {
        completion(ResidentEntry(date: Date(), snapshot: .current))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<ResidentEntry>) -> Void) {
        completion(Timeline(entries: [ResidentEntry(date: Date(), snapshot: .current)], policy: .never))
    }
}
@main
struct TeumbyeolWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "TeumbyeolResident", provider: ResidentProvider()) { entry in
            let value = entry.snapshot
            let card = VStack(alignment: .leading, spacing: 6) {
                Label(value.name, systemImage: "moon.stars.fill").font(.headline)
                Text(value.mood).lineLimit(1)
                Text("\(value.stage)  ·  ✦ \(value.stars)").font(.caption)
                if let date = ResidentSnapshot.defaults?.object(forKey: "observed") as? Date {
                    Text(date, style: .relative).font(.caption2).foregroundStyle(.secondary)
                }
            }
            if #available(iOS 17.0, *) {
                card.containerBackground(.indigo.gradient, for: .widget)
            } else { card.padding().background(Color.indigo) }
        }.configurationDisplayName("틈별 관측소").description("마지막으로 만난 친구의 소식").supportedFamilies([.systemSmall, .systemMedium])
    }
}
