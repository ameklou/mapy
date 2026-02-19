# app/controllers/zones_controller.rb
class ZonesController < ApplicationController
  before_action :set_zone, only: %i[show edit update destroy]

  # GET /zones
  def index
    @zones = Zone.order(:name)
    render inertia: "Zones/Index", props: {
      zones: @zones.as_json
    }
  end

  # GET /zones/:id
  def show
    render inertia: "Zones/Show", props: {
      zone: @zone.as_json
    }
  end

  # GET /zones/new
  def new
    render inertia: "Zones/Form", props: {
      zone: nil,
      mode: "new"
    }
  end

  # GET /zones/:id/edit
  def edit
    render inertia: "Zones/Form", props: {
      zone: @zone.as_json,
      mode: "edit"
    }
  end

  # POST /zones
  def create
    @zone = Zone.new(zone_params)
    if @zone.save
      redirect_to zones_path, notice: "Zone '#{@zone.name}' was successfully created."
    else
      render inertia: "Zones/Form", props: {
        zone: @zone.as_json.merge(errors: @zone.errors.as_json),
        mode: "new"
      }, status: :unprocessable_entity
    end
  end

  # PATCH/PUT /zones/:id
  def update
    if @zone.update(zone_params)
      redirect_to zones_path, notice: "Zone '#{@zone.name}' was successfully updated."
    else
      render inertia: "Zones/Form", props: {
        zone: @zone.as_json.merge(errors: @zone.errors.as_json),
        mode: "edit"
      }, status: :unprocessable_entity
    end
  end

  # DELETE /zones/:id
  def destroy
    @zone.destroy
    redirect_to zones_path, notice: "Zone '#{@zone.name}' was successfully deleted."
  end

  # PATCH /zones/:id/toggle_active
  def toggle_active
    @zone = Zone.find(params[:id])
    @zone.update!(active: !@zone.active)
    redirect_to zones_path, notice: "Zone '#{@zone.name}' #{@zone.active? ? "activated" : "deactivated"}."
  end

  private

  def set_zone
    @zone = Zone.find(params[:id])
  end

  def zone_params
    permitted = params.require(:zone).permit(:name, :color, :opacity, :description, :active)
    # coordinates is Array<Array<Float>> — Rails' permit() can't express this natively,
    # so we extract and sanitize it manually from the raw params.
    raw = params.dig(:zone, :coordinates)
    if raw.is_a?(Array)
      permitted[:coordinates] = raw.map do |point|
        point.is_a?(Array) ? point.map(&:to_f) : []
      end
    end
    permitted
  end
end