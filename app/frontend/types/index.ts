export type FlashData = {
  notice?: string
  alert?: string
}

export type SharedProps = {}

// frontend/types/index.ts
export interface Zone {
  id: number;
  name: string;
  color: string;
  opacity: number;
  description: string | null;
  coordinates: [number, number][]; // [lat, lng][]
  active: boolean;
  created_at: string;
  updated_at: string;
  errors?: Record<string, string[]>;
}

export type LatLng = [number, number];

export interface FlashMessages {
  notice?: string;
  alert?: string;
}