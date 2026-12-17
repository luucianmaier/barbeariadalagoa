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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          ai_summary: string | null
          barber_chosen_by_customer: boolean
          barber_id: string
          cancelled_at: string | null
          consent_at: string
          created_at: string
          customer_name: string
          customer_whatsapp: string
          ends_at: string
          external_calendar_event_id: string | null
          id: string
          price_cents: number
          service_id: string
          service_name: string
          shop_id: string
          source: string
          starts_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          barber_chosen_by_customer?: boolean
          barber_id: string
          cancelled_at?: string | null
          consent_at: string
          created_at?: string
          customer_name: string
          customer_whatsapp: string
          ends_at: string
          external_calendar_event_id?: string | null
          id?: string
          price_cents: number
          service_id: string
          service_name: string
          shop_id?: string
          source?: string
          starts_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          ai_summary?: string | null
          barber_chosen_by_customer?: boolean
          barber_id?: string
          cancelled_at?: string | null
          consent_at?: string
          created_at?: string
          customer_name?: string
          customer_whatsapp?: string
          ends_at?: string
          external_calendar_event_id?: string | null
          id?: string
          price_cents?: number
          service_id?: string
          service_name?: string
          shop_id?: string
          source?: string
          starts_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      barbers: {
        Row: {
          active: boolean
          created_at: string
          external_calendar_id: string | null
          id: string
          name: string
          note: string
          photo_url: string | null
          shop_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          external_calendar_id?: string | null
          id?: string
          name: string
          note?: string
          photo_url?: string | null
          shop_id?: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          external_calendar_id?: string | null
          id?: string
          name?: string
          note?: string
          photo_url?: string | null
          shop_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "barbers_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      business_hours: {
        Row: {
          closes: string
          id: string
          opens: string
          shop_id: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          closes: string
          id?: string
          opens: string
          shop_id?: string
          weekday: number
        }
        Update: {
          closes?: string
          id?: string
          opens?: string
          shop_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_hours_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      panel_owner_emails: {
        Row: {
          created_at: string
          email: string
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          shop_id?: string
        }
        Update: {
          created_at?: string
          email?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "panel_owner_emails_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          active: boolean
          created_at: string
          description: string
          duration_min: number
          id: string
          name: string
          price_cents: number
          shop_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string
          duration_min: number
          id?: string
          name: string
          price_cents: number
          shop_id?: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string
          duration_min?: number
          id?: string
          name?: string
          price_cents?: number
          shop_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "services_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_members: {
        Row: {
          created_at: string
          shop_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          shop_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          shop_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_members_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          address_city: string
          address_line: string
          city: string
          created_at: string
          domain: string | null
          hero_photo_url: string | null
          id: string
          instagram: string
          instagram_url: string
          map_lat: number | null
          map_lng: number | null
          map_query: string
          name: string
          owner_email: string | null
          slug: string
          status: string
          team_backdrop_url: string | null
          whatsapp: string
          whatsapp_display: string
        }
        ComputedFields: never
        Insert: {
          address_city?: string
          address_line?: string
          city?: string
          created_at?: string
          domain?: string | null
          hero_photo_url?: string | null
          id?: string
          instagram?: string
          instagram_url?: string
          map_lat?: number | null
          map_lng?: number | null
          map_query?: string
          name: string
          owner_email?: string | null
          slug: string
          status?: string
          team_backdrop_url?: string | null
          whatsapp?: string
          whatsapp_display?: string
        }
        Update: {
          address_city?: string
          address_line?: string
          city?: string
          created_at?: string
          domain?: string | null
          hero_photo_url?: string | null
          id?: string
          instagram?: string
          instagram_url?: string
          map_lat?: number | null
          map_lng?: number | null
          map_query?: string
          name?: string
          owner_email?: string | null
          slug?: string
          status?: string
          team_backdrop_url?: string | null
          whatsapp?: string
          whatsapp_display?: string
        }
        Relationships: []
      }
      time_blocks: {
        Row: {
          barber_id: string | null
          created_at: string
          ends_at: string
          external_calendar_event_id: string | null
          id: string
          reason: string
          shop_id: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          barber_id?: string | null
          created_at?: string
          ends_at: string
          external_calendar_event_id?: string | null
          id?: string
          reason?: string
          shop_id?: string
          starts_at: string
        }
        Update: {
          barber_id?: string | null
          created_at?: string
          ends_at?: string
          external_calendar_event_id?: string | null
          id?: string
          reason?: string
          shop_id?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_blocks_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_blocks_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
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
      [_ in never]: never
    }
    Functions: {
      busy_intervals:
        | {
            Args: { _from: string; _to: string }
            Returns: {
              barber_id: string
              ends_at: string
              starts_at: string
            }[]
          }
        | {
            Args: { _from: string; _shop_id: string; _to: string }
            Returns: {
              barber_id: string
              ends_at: string
              starts_at: string
            }[]
          }
      claim_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      shop_for_host: {
        Args: { _host: string }
        Returns: {
          address_city: string
          address_line: string
          city: string
          hero_photo_url: string
          id: string
          instagram: string
          instagram_url: string
          map_lat: number
          map_lng: number
          map_query: string
          name: string
          slug: string
          team_backdrop_url: string
          whatsapp: string
          whatsapp_display: string
        }[]
      }
      user_shop_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
