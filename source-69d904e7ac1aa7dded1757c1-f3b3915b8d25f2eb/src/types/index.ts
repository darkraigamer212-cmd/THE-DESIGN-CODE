export interface Project {
  id: string;
  project_name: string;
  created_at: string;
  updated_at: string;
  item_count?: number;
}

export interface ProjectItem {
  id: string;
  project_id: string;
  location: string;
  width: number;
  height: number;
  price_per_m2: number;
  sort_order: number;
}

export interface CalculatedRow extends ProjectItem {
  curtain_quantity: number;
  striking_cost: number;
  raw_rod_length: number;
  rounded_rod_length: number;
  track_cost: number;
  height_in_meters: number;
  total_area: number;
  rounded_area: number;
  cloth_rate: number;
  row_total: number;
}

export type AppView = 'login' | 'dashboard' | 'editor';
