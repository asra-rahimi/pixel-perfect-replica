export type Origin = "iranian" | "assembled" | "imported";
export type Calendar = "jalali" | "gregorian";
export type VerificationStatus =
  "verified" | "partially_verified" | "conflicting" | "pending_review" | "manual_entry_required";

export interface Brand {
  id: string;
  name_fa: string;
  name_en: string;
  country: string | null;
  brand_group: string;
  parent_group: string | null;
  logo_url: string | null;
  description: string | null;
  needs_review: boolean;
  sort_order: number;
}

export interface CarImage {
  url: string;
  w: number;
  h: number;
  author: string;
  license: string;
  page: string;
  file: string;
  global_name: string | null;
}

export interface CarPriceSummary {
  market: number | null;
  marketAt: string | null;
  marketHasTime: boolean;
  marketSource: string | null;
  marketSourceUrl: string | null;
  previousMarket: number | null;
  previousMarketAt: string | null;
  factory: number | null;
  factoryAt: string | null;
  factoryHasTime: boolean;
  factorySource: string | null;
  factorySourceUrl: string | null;
  modelYear: number | null;
}

/** One trim. Its photo, text and price always travel together in this record. */
export interface Car {
  id: string;
  slug: string;
  brand_id: string;
  brand_fa: string;
  brand_en: string;
  model_key: string;
  model_fa: string;
  model_en: string;
  trim_name: string;
  manufacturer: string;
  owner_group: string | null;
  origin: Origin;
  calendar: Calendar;
  production_year_from: number | null;
  production_year_to: number | null;
  in_production: boolean | null;
  body_type: string;
  fuel_type: string;
  transmission: string | null;
  gearbox: string | null;
  drivetrain: string | null;
  engine_code: string | null;
  engine_family: string | null;
  displacement_cc: number | null;
  power_hp: number | null;
  torque_nm: number | null;
  aspiration: string | null;
  consumption_l100: number | null;
  length_mm: number | null;
  width_mm: number | null;
  height_mm: number | null;
  wheelbase_mm: number | null;
  verification_status: VerificationStatus;
  confidence: number;
  popularity: number;
  image: CarImage | null;
  price: CarPriceSummary | null;
}

export interface CarDetail extends Car {
  model_year: number | null;
  import_year: number | null;
  features: string[];
  summary: string | null;
  images: CarImage[];
  source_name: string | null;
  source_url: string | null;
}

export interface PricePoint {
  id: number;
  market_price: number | null;
  factory_price: number | null;
  model_year: number | null;
  observed_at: string;
  has_time: boolean;
  source_name: string;
  source_url: string | null;
}

export interface Catalog {
  brands: Brand[];
  cars: Car[];
}
