class CreateZones < ActiveRecord::Migration[8.1]
  def change
    create_table :zones do |t|
      t.string  :name,        null: false
      t.string  :color,       null: false, default: "#3B82F6"
      t.decimal :opacity,     null: false, default: 0.4
      t.text    :description
      # Polygon stored as JSON array of [lat, lng] pairs
      # e.g. [[48.85, 2.35], [48.86, 2.36], ...]
      t.jsonb   :coordinates, null: false, default: "[]"
      t.boolean :active,      null: false, default: true

      t.timestamps
    end

    add_index :zones, :name, unique: true
    add_index :zones, :active
  end
end
