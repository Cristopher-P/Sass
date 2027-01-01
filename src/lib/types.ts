export type GiroType = "hojalateria" | "detallado" | "mecanica";

export type WorkshopStatus = "trial" | "active" | "paused";

export type PlanType = "trial" | "unico_3900" | "mensual_790";

export type OrderStatus = "in_shop" | "ready" | "delivered";

export type PhotoTag = "ANTES" | "AVANCE" | "LISTO";

export interface Workshop {
  id: string;
  slug: string;
  name: string;
  phone: string; // 10 dígitos
  giro: GiroType;
  status: WorkshopStatus;
  plan_type: PlanType | string | null;
  trial_ends_at: string;
  logo_url: string | null;
  accent_color: string;
  address: string | null;
  maps_url: string | null;
  stages: [string, string, string, string];
  created_at: string;
}

export interface WorkshopSession {
  session_token: string;
  workshop: Workshop;
}

export interface Vehicle {
  id: string;
  workshop_id: string;
  public_token: string; // 10 chars únicos
  vehicle_name: string;
  plate_or_folio: string;
  client_name: string;
  client_phone: string; // 10 dígitos
  estimated_delivery: string | null;
  current_stage: 1 | 2 | 3 | 4;
  order_status: OrderStatus;
  total_amount: number;
  deposit_amount: number;
  show_balance: boolean;
  is_demo: boolean;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface VehicleUpdate {
  id: string;
  workshop_id: string;
  vehicle_id: string;
  stage_index: 1 | 2 | 3 | 4;
  stage_label: string;
  photo_tag: PhotoTag;
  note: string;
  photos: string[];
  created_at: string;
}

export interface VehicleWithUpdates extends Vehicle {
  updates: VehicleUpdate[];
}

export interface PublicVehicleTracking {
  vehicle: Omit<Vehicle, "workshop_id" | "client_phone" | "is_demo">;
  workshop: Pick<
    Workshop,
    "name" | "phone" | "giro" | "logo_url" | "accent_color" | "address" | "maps_url" | "stages"
  >;
  updates: Omit<VehicleUpdate, "workshop_id" | "vehicle_id">[];
}

export interface AdminWorkshopSummary {
  id: string;
  slug: string;
  name: string;
  phone: string;
  giro: GiroType;
  status: WorkshopStatus;
  plan_type: string | null;
  trial_ends_at: string;
  created_at: string;
  vehicles_count: number;
  photos_count: number;
}

export interface CreateVehicleInput {
  vehicle_name: string;
  plate_or_folio: string;
  client_name: string;
  client_phone: string;
  estimated_delivery: string | null;
  total_amount: number;
  deposit_amount: number;
  show_balance: boolean;
  initial_note?: string;
  initial_photos?: File[];
}

export interface AddUpdateInput {
  vehicle_id: string;
  stage_index: 1 | 2 | 3 | 4;
  note: string;
  photo_tag?: PhotoTag;
  photos?: File[];
}

export interface UpdateWorkshopSettingsInput {
  name: string;
  phone: string;
  accent_color: string;
  address: string | null;
  maps_url: string | null;
  stages: [string, string, string, string];
  logo_file?: File | null;
  remove_logo?: boolean;
}
