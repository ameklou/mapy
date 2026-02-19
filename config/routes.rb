Rails.application.routes.draw do
  root "zones#index"

  resources :zones do
    member do
      patch :toggle_active
    end
  end
end
