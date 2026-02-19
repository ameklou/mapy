# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_02_18_125658) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "zones", force: :cascade do |t|
    t.boolean "active", default: true, null: false
    t.string "color", default: "#3B82F6", null: false
    t.jsonb "coordinates", default: "[]", null: false
    t.datetime "created_at", null: false
    t.text "description"
    t.string "name", null: false
    t.decimal "opacity", default: "0.4", null: false
    t.datetime "updated_at", null: false
    t.index ["active"], name: "index_zones_on_active"
    t.index ["name"], name: "index_zones_on_name", unique: true
  end
end
