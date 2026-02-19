# db/seeds.rb
# Example contribution zones

Zone.destroy_all

zones = [
  {
    name: "Downtown Core",
    color: "#3B82F6",
    opacity: 0.35,
    description: "Central business district — highest contribution tier",
    active: true,
    coordinates: [
      [48.8580, 2.3440],
      [48.8620, 2.3440],
      [48.8620, 2.3540],
      [48.8560, 2.3560],
      [48.8540, 2.3500],
    ]
  },
  {
    name: "North Quarter",
    color: "#10B981",
    opacity: 0.35,
    description: "Residential and mixed-use northern zone",
    active: true,
    coordinates: [
      [48.8650, 2.3400],
      [48.8720, 2.3400],
      [48.8720, 2.3560],
      [48.8650, 2.3580],
      [48.8630, 2.3500],
    ]
  },
  {
    name: "East Industrial",
    color: "#F59E0B",
    opacity: 0.35,
    description: "Industrial and logistics corridor",
    active: true,
    coordinates: [
      [48.8550, 2.3600],
      [48.8620, 2.3600],
      [48.8640, 2.3720],
      [48.8570, 2.3740],
      [48.8530, 2.3680],
    ]
  },
  {
    name: "South Residential",
    color: "#EF4444",
    opacity: 0.30,
    description: "Dense residential zone — special rate applies",
    active: true,
    coordinates: [
      [48.8460, 2.3420],
      [48.8520, 2.3400],
      [48.8540, 2.3560],
      [48.8480, 2.3580],
      [48.8440, 2.3520],
    ]
  },
  {
    name: "West Park Zone",
    color: "#8B5CF6",
    opacity: 0.25,
    description: "Green space and leisure area",
    active: false,
    coordinates: [
      [48.8560, 2.3280],
      [48.8620, 2.3260],
      [48.8640, 2.3380],
      [48.8580, 2.3400],
      [48.8550, 2.3360],
    ]
  }
]

zones.each do |attrs|
  zone = Zone.create!(attrs)
  puts "Created zone: #{zone.name}"
end

puts "\n✅ Seeded #{Zone.count} zones"