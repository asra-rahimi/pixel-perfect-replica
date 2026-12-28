export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      brands: {
        Row: {
          brand_group: string
          country: string | null
          description: string | null
          id: string
          logo_url: string | null
          name_en: string
          name_fa: string
          needs_review: boolean
          parent_group: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          brand_group?: string
          country?: string | null
          description?: string | null
          id: string
          logo_url?: string | null
          name_en: string
          name_fa: string
          needs_review?: boolean
          parent_group?: string | null
          sort_order?: number
        }
        Update: {
          brand_group?: string
          country?: string | null
          description?: string | null
          id?: string
          logo_url?: string | null
          name_en?: string
          name_fa?: string
          needs_review?: boolean
          parent_group?: string | null
          sort_order?: number
        }
        Relationships: []
      }
      car_prices: {
        Row: {
          car_id: string
          created_at: string
          currency: string
          factory_price: number | null
          has_time: boolean
          id: number
          market_price: number | null
          model_year: number | null
          observed_at: string
          source_name: string
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          currency?: string
          factory_price?: number | null
          has_time?: boolean
          id?: never
          market_price?: number | null
          model_year?: number | null
          observed_at: string
          source_name: string
          source_url?: string | null
        }
        Update: {
          car_id?: string
          created_at?: string
          currency?: string
          factory_price?: number | null
          has_time?: boolean
          id?: never
          market_price?: number | null
          model_year?: number | null
          observed_at?: string
          source_name?: string
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "car_prices_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
        ]
      }
      cars: {
        Row: {
          aspiration: string | null
          body_type: string
          brand_id: string
          calendar: Database["public"]["Enums"]["calendar_type"]
          confidence: number
          consumption_l100: number | null
          created_at: string
          displacement_cc: number | null
          drivetrain: string | null
          engine_code: string | null
          engine_family: string | null
          features: string[]
          fuel_type: string
          gearbox: string | null
          height_mm: number | null
          id: string
          images: NonNullable<Json>
          import_year: number | null
          in_production: boolean | null
          length_mm: number | null
          manufacturer: string
          model_en: string
          model_fa: string
          model_key: string
          model_year: number | null
          origin: Database["public"]["Enums"]["origin_type"]
          owner_group: string | null
          popularity: number
          power_hp: number | null
          production_year_from: number | null
          production_year_to: number | null
          slug: string
          source_name: string | null
          source_url: string | null
          summary: string | null
          torque_nm: number | null
          transmission: string | null
          trim_name: string
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          wheelbase_mm: number | null
          width_mm: number | null
        }
        ComputedFields: never
        Insert: {
          aspiration?: string | null
          body_type: string
          brand_id: string
          calendar: Database["public"]["Enums"]["calendar_type"]
          confidence?: number
          consumption_l100?: number | null
          created_at?: string
          displacement_cc?: number | null
          drivetrain?: string | null
          engine_code?: string | null
          engine_family?: string | null
          features?: string[]
          fuel_type: string
          gearbox?: string | null
          height_mm?: number | null
          id?: string
          images?: NonNullable<Json>
          import_year?: number | null
          in_production?: boolean | null
          length_mm?: number | null
          manufacturer: string
          model_en: string
          model_fa: string
          model_key: string
          model_year?: number | null
          origin: Database["public"]["Enums"]["origin_type"]
          owner_group?: string | null
          popularity?: number
          power_hp?: number | null
          production_year_from?: number | null
          production_year_to?: number | null
          slug: string
          source_name?: string | null
          source_url?: string | null
          summary?: string | null
          torque_nm?: number | null
          transmission?: string | null
          trim_name?: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          wheelbase_mm?: number | null
          width_mm?: number | null
        }
        Update: {
          aspiration?: string | null
          body_type?: string
          brand_id?: string
          calendar?: Database["public"]["Enums"]["calendar_type"]
          confidence?: number
          consumption_l100?: number | null
          created_at?: string
          displacement_cc?: number | null
          drivetrain?: string | null
          engine_code?: string | null
          engine_family?: string | null
          features?: string[]
          fuel_type?: string
          gearbox?: string | null
          height_mm?: number | null
          id?: string
          images?: NonNullable<Json>
          import_year?: number | null
          in_production?: boolean | null
          length_mm?: number | null
          manufacturer?: string
          model_en?: string
          model_fa?: string
          model_key?: string
          model_year?: number | null
          origin?: Database["public"]["Enums"]["origin_type"]
          owner_group?: string | null
          popularity?: number
          power_hp?: number | null
          production_year_from?: number | null
          production_year_to?: number | null
          slug?: string
          source_name?: string | null
          source_url?: string | null
          summary?: string | null
          torque_nm?: number | null
          transmission?: string | null
          trim_name?: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          wheelbase_mm?: number | null
          width_mm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cars_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          contact: string
          created_at: string
          full_name: string
          id: string
          message: string
        }
        ComputedFields: never
        Insert: {
          contact: string
          created_at?: string
          full_name: string
          id: string
          message: string
        }
        Update: {
          contact?: string
          created_at?: string
          full_name?: string
          id?: string
          message?: string
        }
        Relationships: []
      }
      listing_messages: {
        Row: {
          created_at: string
          full_name: string
          id: string
          listing_id: string
          message: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          listing_id: string
          message: string
          phone: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          listing_id?: string
          message?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_messages_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          body_type: string
          brand_id: string
          calendar: Database["public"]["Enums"]["calendar_type"]
          city: string
          color: string
          condition: string
          created_at: string
          description: string
          fuel_type: string
          id: string
          mileage: number
          model: string
          owner_id: string
          photos: string[]
          price: number
          rejection_reason: string | null
          status: Database["public"]["Enums"]["listing_status"]
          transmission: string
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          body_type: string
          brand_id: string
          calendar: Database["public"]["Enums"]["calendar_type"]
          city: string
          color?: string
          condition: string
          created_at?: string
          description: string
          fuel_type: string
          id?: string
          mileage: number
          model: string
          owner_id: string
          photos?: string[]
          price: number
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["listing_status"]
          transmission: string
          updated_at?: string
          year: number
        }
        Update: {
          body_type?: string
          brand_id?: string
          calendar?: Database["public"]["Enums"]["calendar_type"]
          city?: string
          color?: string
          condition?: string
          created_at?: string
          description?: string
          fuel_type?: string
          id?: string
          mileage?: number
          model?: string
          owner_id?: string
          photos?: string[]
          price?: number
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["listing_status"]
          transmission?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "listings_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          city: string | null
          created_at: string
          full_name: string
          id: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
        }
        Relationships: []
      }
      purchase_requests: {
        Row: {
          city: string
          created_at: string
          full_name: string
          has_unpriced: boolean
          id: string
          items: NonNullable<Json>
          note: string | null
          phone: string
          status: string
          total_toman: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          full_name: string
          has_unpriced?: boolean
          id: string
          items: NonNullable<Json>
          note?: string | null
          phone: string
          status?: string
          total_toman: number
          user_id?: string | null
        }
        Update: {
          city?: string
          created_at?: string
          full_name?: string
          has_unpriced?: boolean
          id?: string
          items?: NonNullable<Json>
          note?: string | null
          phone?: string
          status?: string
          total_toman?: number
          user_id?: string | null
        }
        Relationships: []
      }
      review_queue: {
        Row: {
          created_at: string
          id: string
          name: string
          note: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          note: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          note?: string
        }
        Relationships: []
      }
      user_data: {
        Row: {
          data: NonNullable<Json>
          schema_version: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          schema_version: number
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: NonNullable<Json>
          schema_version?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      car_latest_prices: {
        Row: {
          car_id: string | null
          factory_at: string | null
          factory_has_time: boolean | null
          factory_price: number | null
          factory_source: string | null
          factory_source_url: string | null
          market_at: string | null
          market_has_time: boolean | null
          market_price: number | null
          market_source: string | null
          market_source_url: string | null
          model_year: number | null
          previous_market_at: string | null
          previous_market_price: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      calendar_type: "jalali" | "gregorian"
      listing_status: "pending" | "active" | "rejected"
      origin_type: "iranian" | "assembled" | "imported"
      verification_status:
        | "verified"
        | "partially_verified"
        | "conflicting"
        | "pending_review"
        | "manual_entry_required"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      calendar_type: ["jalali", "gregorian"],
      listing_status: ["pending", "active", "rejected"],
      origin_type: ["iranian", "assembled", "imported"],
      verification_status: [
        "verified",
        "partially_verified",
        "conflicting",
        "pending_review",
        "manual_entry_required",
      ],
    },
  },
} as const
