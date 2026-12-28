import Foundation

struct ResidentSnapshot: Codable {
    let name: String
    let mood: String
    let stars: Int
    let stage: String
    static let placeholder = ResidentSnapshot(name: "틈별", mood: "친구를 만나러 가자", stars: 0, stage: "첫 관측")
    static let defaults: UserDefaults? = {
        guard let group = Bundle.main.object(forInfoDictionaryKey: "OrbitGroup") as? String,
              group.hasPrefix("group."),
              FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) != nil
        else { return nil }
        return UserDefaults(suiteName: group)
    }()

    static func update(_ snapshot: ResidentSnapshot?) -> Bool {
        guard let defaults else { return false }
        guard let snapshot else {
            defaults.removeObject(forKey: "resident")
            defaults.removeObject(forKey: "observed")
            return true
        }
        guard (1...32).contains(snapshot.name.count), (1...48).contains(snapshot.mood.count),
              (1...32).contains(snapshot.stage.count), snapshot.stars >= 0,
              let data = try? JSONEncoder().encode(snapshot) else { return false }
        defaults.set(data, forKey: "resident")
        defaults.set(Date(), forKey: "observed")
        return true
    }
    static var current: ResidentSnapshot {
        guard let data = defaults?.data(forKey: "resident"),
              let value = try? JSONDecoder().decode(Self.self, from: data) else { return placeholder }
        return value
    }
}
