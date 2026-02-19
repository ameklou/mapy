class Zone < ApplicationRecord
  validates :name,        presence: true, uniqueness: true
  validates :color,       presence: true, format: { with: /\A#[0-9A-Fa-f]{6}\z/, message: "must be a valid hex color" }
  validates :opacity,     numericality: { greater_than_or_equal_to: 0.0, less_than_or_equal_to: 1.0 }
  validates :coordinates, presence: true

  validate :coordinates_must_be_valid_polygon

  scope :active, -> { where(active: true) }

  def as_json(options = {})
    super(options.merge(
      only: %i[id name color opacity description coordinates active created_at updated_at]
    ))
  end

  private

  def coordinates_must_be_valid_polygon
    unless coordinates.is_a?(Array)
      errors.add(:coordinates, "must be an array")
      return
    end
    if coordinates.length < 3
      errors.add(:coordinates, "must have at least 3 points to form a polygon")
    end
    coordinates.each do |point|
      unless point.is_a?(Array) && point.length == 2 &&
             point[0].is_a?(Numeric) && point[1].is_a?(Numeric) &&
             point[0].between?(-90, 90) && point[1].between?(-180, 180)
        errors.add(:coordinates, "contains invalid point #{point.inspect}")
        break
      end
    end
  end
end
