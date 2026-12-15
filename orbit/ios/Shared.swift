import Foundation

struct ResidentSnapshot: Codable {
    let name: String
    let mood: String
    let stars: Int
    let stage: String
    static let placeholder = ResidentSnapshot(name: "틈별", mood: "친구를 만나러 가자", stars: 0, stage: "첫 관측")
    static let defaults = UserDefaults(suiteName: "group.com.teumbyeol.orbit")
    static var current: ResidentSnapshot {
        guard let data = defaults?.data(forKey: "resident"),
              let value = try? JSONDecoder().decode(Self.self, from: data) else { return placeholder }
        return value
    }
}
