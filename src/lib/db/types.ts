export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      automation_slots: {
        Row: {
          brief_id: string
          created_at: string | null
          id: string
          is_active: boolean | null
          slot_type: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          brief_id: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          slot_type: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          brief_id?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          slot_type?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_slots_tracker_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
        ]
      }
      brief_deliveries: {
        Row: {
          brief_id: string
          content: Json | null
          created_at: string
          email_sent_at: string | null
          id: string
          run_date: string
          sources: Json | null
          status: string
          token_usage: number | null
          updated_at: string
        }
        Insert: {
          brief_id: string
          content?: Json | null
          created_at?: string
          email_sent_at?: string | null
          id?: string
          run_date: string
          sources?: Json | null
          status?: string
          token_usage?: number | null
          updated_at?: string
        }
        Update: {
          brief_id?: string
          content?: Json | null
          created_at?: string
          email_sent_at?: string | null
          id?: string
          run_date?: string
          sources?: Json | null
          status?: string
          token_usage?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "digests_tracker_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
        ]
      }
      briefs: {
        Row: {
          created_at: string
          description: string | null
          generation_cadence: string | null
          id: string
          is_active: boolean
          is_curated: boolean | null
          is_featured: boolean | null
          last_brief_delivery_generated_at: string | null
          last_brief_delivery_id: string | null
          last_digest_source_count: number | null
          owner_user_id: string | null
          settings: Json
          template_category: string | null
          template_outcome: string | null
          template_type: string
          title: string
          title_source: string | null
          unread_signal_count: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          generation_cadence?: string | null
          id?: string
          is_active?: boolean
          is_curated?: boolean | null
          is_featured?: boolean | null
          last_brief_delivery_generated_at?: string | null
          last_brief_delivery_id?: string | null
          last_digest_source_count?: number | null
          owner_user_id?: string | null
          settings?: Json
          template_category?: string | null
          template_outcome?: string | null
          template_type?: string
          title: string
          title_source?: string | null
          unread_signal_count?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          generation_cadence?: string | null
          id?: string
          is_active?: boolean
          is_curated?: boolean | null
          is_featured?: boolean | null
          last_brief_delivery_generated_at?: string | null
          last_brief_delivery_id?: string | null
          last_digest_source_count?: number | null
          owner_user_id?: string | null
          settings?: Json
          template_category?: string | null
          template_outcome?: string | null
          template_type?: string
          title?: string
          title_source?: string | null
          unread_signal_count?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trackers_last_digest_id_fkey"
            columns: ["last_brief_delivery_id"]
            isOneToOne: false
            referencedRelation: "brief_deliveries"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_reservations: {
        Row: {
          action_type: string
          amount: number
          confirmed_at: string | null
          created_at: string
          expires_at: string
          id: string
          metadata: Json | null
          related_id: string | null
          released_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          action_type: string
          amount: number
          confirmed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          metadata?: Json | null
          related_id?: string | null
          released_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          action_type?: string
          amount?: number
          confirmed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          metadata?: Json | null
          related_id?: string | null
          released_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          action_type: string
          amount: number
          created_at: string | null
          id: string
          metadata: Json | null
          related_id: string | null
          user_id: string
        }
        Insert: {
          action_type: string
          amount: number
          created_at?: string | null
          id?: string
          metadata?: Json | null
          related_id?: string | null
          user_id: string
        }
        Update: {
          action_type?: string
          amount?: number
          created_at?: string | null
          id?: string
          metadata?: Json | null
          related_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          company_size: string | null
          created_at: string
          credits_reserved: number
          credits_reset_date: string | null
          daily_slots: number | null
          email_delivery_enabled: boolean
          email_send_time: string | null
          first_brief_used: boolean
          flex_credits_monthly_allowance: number | null
          flex_credits_remaining: number | null
          has_completed_onboarding: boolean
          history_retention_days: number | null
          id: string
          industry: string | null
          last_daily_email_sent_date: string | null
          primary_market: string | null
          role: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_tier: string
          updated_at: string
          user_id: string
          weekly_slots: number | null
        }
        Insert: {
          company_size?: string | null
          created_at?: string
          credits_reserved?: number
          credits_reset_date?: string | null
          daily_slots?: number | null
          email_delivery_enabled?: boolean
          email_send_time?: string | null
          first_brief_used?: boolean
          flex_credits_monthly_allowance?: number | null
          flex_credits_remaining?: number | null
          has_completed_onboarding?: boolean
          history_retention_days?: number | null
          id?: string
          industry?: string | null
          last_daily_email_sent_date?: string | null
          primary_market?: string | null
          role?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_tier?: string
          updated_at?: string
          user_id: string
          weekly_slots?: number | null
        }
        Update: {
          company_size?: string | null
          created_at?: string
          credits_reserved?: number
          credits_reset_date?: string | null
          daily_slots?: number | null
          email_delivery_enabled?: boolean
          email_send_time?: string | null
          first_brief_used?: boolean
          flex_credits_monthly_allowance?: number | null
          flex_credits_remaining?: number | null
          has_completed_onboarding?: boolean
          history_retention_days?: number | null
          id?: string
          industry?: string | null
          last_daily_email_sent_date?: string | null
          primary_market?: string | null
          role?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_tier?: string
          updated_at?: string
          user_id?: string
          weekly_slots?: number | null
        }
        Relationships: []
      }
      shares: {
        Row: {
          brief_delivery_id: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          revoked_at: string | null
          share_token: string
          signal_id: string | null
        }
        Insert: {
          brief_delivery_id: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          revoked_at?: string | null
          share_token: string
          signal_id?: string | null
        }
        Update: {
          brief_delivery_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          revoked_at?: string | null
          share_token?: string
          signal_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shares_digest_id_fkey"
            columns: ["brief_delivery_id"]
            isOneToOne: false
            referencedRelation: "brief_deliveries"
            referencedColumns: ["id"]
          },
        ]
      }
      user_brief_clones: {
        Row: {
          cloned_from_curated_brief_id: string
          created_at: string | null
          id: string
          user_brief_id: string
          user_id: string
        }
        Insert: {
          cloned_from_curated_brief_id: string
          created_at?: string | null
          id?: string
          user_brief_id: string
          user_id: string
        }
        Update: {
          cloned_from_curated_brief_id?: string
          created_at?: string | null
          id?: string
          user_brief_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_tracker_clones_cloned_from_curated_tracker_id_fkey"
            columns: ["cloned_from_curated_brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_tracker_clones_user_tracker_id_fkey"
            columns: ["user_brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_brief_subscriptions: {
        Row: {
          brief_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          brief_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          brief_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_tracker_subscriptions_tracker_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "briefs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      atomic_deduct_credits_for_digest: {
        Args: {
          p_action_type: string
          p_credits_required: number
          p_metadata?: Json
          p_tracker_id: string
          p_user_id: string
        }
        Returns: Json
      }
      confirm_credit_reservation: {
        Args: { p_metadata?: Json; p_reservation_id: string }
        Returns: Json
      }
      expire_stale_credit_reservations: { Args: never; Returns: Json }
      release_credit_reservation: {
        Args: { p_reason?: string; p_reservation_id: string }
        Returns: Json
      }
      reserve_credits: {
        Args: {
          p_action_type: string
          p_amount: number
          p_metadata?: Json
          p_related_id?: string
          p_ttl_minutes?: number
          p_user_id: string
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

