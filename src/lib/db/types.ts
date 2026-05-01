export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      automation_slots: {
        Row: {
          brief_id: string;
          created_at: string | null;
          id: string;
          is_active: boolean | null;
          slot_type: string;
          updated_at: string | null;
          user_id: string;
        };
        Insert: {
          brief_id: string;
          created_at?: string | null;
          id?: string;
          is_active?: boolean | null;
          slot_type: string;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          brief_id?: string;
          created_at?: string | null;
          id?: string;
          is_active?: boolean | null;
          slot_type?: string;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "automation_slots_tracker_id_fkey";
            columns: ["brief_id"];
            isOneToOne: false;
            referencedRelation: "briefs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automation_slots_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["user_id"];
          },
        ];
      };
      brief_deliveries: {
        Row: {
          brief_id: string;
          content: Json | null;
          created_at: string;
          email_sent_at: string | null;
          id: string;
          run_date: string;
          sources: Json | null;
          status: string;
          token_usage: number | null;
          updated_at: string;
        };
        Insert: {
          brief_id: string;
          content?: Json | null;
          created_at?: string;
          email_sent_at?: string | null;
          id?: string;
          run_date: string;
          sources?: Json | null;
          status?: string;
          token_usage?: number | null;
          updated_at?: string;
        };
        Update: {
          brief_id?: string;
          content?: Json | null;
          created_at?: string;
          email_sent_at?: string | null;
          id?: string;
          run_date?: string;
          sources?: Json | null;
          status?: string;
          token_usage?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "digests_tracker_id_fkey";
            columns: ["brief_id"];
            isOneToOne: false;
            referencedRelation: "briefs";
            referencedColumns: ["id"];
          },
        ];
      };
      briefs: {
        Row: {
          created_at: string;
          description: string | null;
          generation_cadence: string | null;
          id: string;
          is_active: boolean;
          is_curated: boolean | null;
          is_featured: boolean | null;
          last_brief_delivery_generated_at: string | null;
          last_brief_delivery_id: string | null;
          last_digest_source_count: number | null;
          owner_user_id: string | null;
          settings: Json;
          template_category: string | null;
          template_outcome: string | null;
          template_type: string;
          title: string;
          title_source: string | null;
          unread_signal_count: number | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          generation_cadence?: string | null;
          id?: string;
          is_active?: boolean;
          is_curated?: boolean | null;
          is_featured?: boolean | null;
          last_brief_delivery_generated_at?: string | null;
          last_brief_delivery_id?: string | null;
          last_digest_source_count?: number | null;
          owner_user_id?: string | null;
          settings?: Json;
          template_category?: string | null;
          template_outcome?: string | null;
          template_type?: string;
          title: string;
          title_source?: string | null;
          unread_signal_count?: number | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          generation_cadence?: string | null;
          id?: string;
          is_active?: boolean;
          is_curated?: boolean | null;
          is_featured?: boolean | null;
          last_brief_delivery_generated_at?: string | null;
          last_brief_delivery_id?: string | null;
          last_digest_source_count?: number | null;
          owner_user_id?: string | null;
          settings?: Json;
          template_category?: string | null;
          template_outcome?: string | null;
          template_type?: string;
          title?: string;
          title_source?: string | null;
          unread_signal_count?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "briefs_owner_user_id_fkey";
            columns: ["owner_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "trackers_last_digest_id_fkey";
            columns: ["last_brief_delivery_id"];
            isOneToOne: false;
            referencedRelation: "brief_deliveries";
            referencedColumns: ["id"];
          },
        ];
      };
      credit_transactions: {
        Row: {
          action_type: string;
          amount: number;
          created_at: string | null;
          id: string;
          metadata: Json | null;
          related_id: string | null;
          user_id: string;
        };
        Insert: {
          action_type: string;
          amount: number;
          created_at?: string | null;
          id?: string;
          metadata?: Json | null;
          related_id?: string | null;
          user_id: string;
        };
        Update: {
          action_type?: string;
          amount?: number;
          created_at?: string | null;
          id?: string;
          metadata?: Json | null;
          related_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "credit_transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["user_id"];
          },
        ];
      };
      development_details: {
        Row: {
          created_at: string;
          detail: Json;
          development_id: string;
          id: string;
          run_id: string;
        };
        Insert: {
          created_at?: string;
          detail?: Json;
          development_id: string;
          id?: string;
          run_id: string;
        };
        Update: {
          created_at?: string;
          detail?: Json;
          development_id?: string;
          id?: string;
          run_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "development_details_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "pipeline_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      developments_core: {
        Row: {
          created_at: string;
          development_id: string;
          evidence_fact_ids: string[];
          headline_neutral: string;
          id: string;
          run_id: string;
          source_count: number;
          source_ids: string[];
        };
        Insert: {
          created_at?: string;
          development_id: string;
          evidence_fact_ids?: string[];
          headline_neutral: string;
          id?: string;
          run_id: string;
          source_count?: number;
          source_ids?: string[];
        };
        Update: {
          created_at?: string;
          development_id?: string;
          evidence_fact_ids?: string[];
          headline_neutral?: string;
          id?: string;
          run_id?: string;
          source_count?: number;
          source_ids?: string[];
        };
        Relationships: [
          {
            foreignKeyName: "developments_core_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "pipeline_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      digest_outputs: {
        Row: {
          created_at: string;
          development_cards: Json;
          executive_summary: Json;
          id: string;
          run_id: string;
        };
        Insert: {
          created_at?: string;
          development_cards?: Json;
          executive_summary?: Json;
          id?: string;
          run_id: string;
        };
        Update: {
          created_at?: string;
          development_cards?: Json;
          executive_summary?: Json;
          id?: string;
          run_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "digest_outputs_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: true;
            referencedRelation: "pipeline_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      evidence_facts: {
        Row: {
          confidence: string;
          created_at: string;
          embedding: string | null;
          entities: string[];
          event_date: string | null;
          fact_id: string;
          id: string;
          numbers: string[] | null;
          run_id: string;
          source_ids: string[];
          tags: string[];
          text: string;
        };
        Insert: {
          confidence?: string;
          created_at?: string;
          embedding?: string | null;
          entities?: string[];
          event_date?: string | null;
          fact_id: string;
          id?: string;
          numbers?: string[] | null;
          run_id: string;
          source_ids?: string[];
          tags?: string[];
          text: string;
        };
        Update: {
          confidence?: string;
          created_at?: string;
          embedding?: string | null;
          entities?: string[];
          event_date?: string | null;
          fact_id?: string;
          id?: string;
          numbers?: string[] | null;
          run_id?: string;
          source_ids?: string[];
          tags?: string[];
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "evidence_facts_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "pipeline_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      evidence_sources: {
        Row: {
          created_at: string;
          id: string;
          published_at: string | null;
          publisher: string | null;
          run_id: string;
          source_id: string;
          title: string | null;
          url: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          published_at?: string | null;
          publisher?: string | null;
          run_id: string;
          source_id: string;
          title?: string | null;
          url: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          published_at?: string | null;
          publisher?: string | null;
          run_id?: string;
          source_id?: string;
          title?: string | null;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "evidence_sources_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "pipeline_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      pipeline_runs: {
        Row: {
          brief_id: string;
          created_at: string;
          error_message: string | null;
          id: string;
          run_date: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          brief_id: string;
          created_at?: string;
          error_message?: string | null;
          id?: string;
          run_date?: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          brief_id?: string;
          created_at?: string;
          error_message?: string | null;
          id?: string;
          run_date?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pipeline_runs_brief_id_fkey";
            columns: ["brief_id"];
            isOneToOne: false;
            referencedRelation: "briefs";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          company_size: string | null;
          created_at: string;
          credits_reset_date: string | null;
          email_delivery_enabled: boolean;
          email_send_time: string | null;
          first_brief_used: boolean;
          flex_credits_monthly_allowance: number | null;
          flex_credits_remaining: number | null;
          has_completed_onboarding: boolean;
          history_retention_days: number | null;
          id: string;
          industry: string | null;
          last_daily_email_sent_date: string | null;
          primary_market: string | null;
          role: string | null;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          subscription_tier: string;
          updated_at: string;
          user_id: string;
          weekly_slots: number | null;
        };
        Insert: {
          company_size?: string | null;
          created_at?: string;
          credits_reset_date?: string | null;
          email_delivery_enabled?: boolean;
          email_send_time?: string | null;
          first_brief_used?: boolean;
          flex_credits_monthly_allowance?: number | null;
          flex_credits_remaining?: number | null;
          has_completed_onboarding?: boolean;
          history_retention_days?: number | null;
          id?: string;
          industry?: string | null;
          last_daily_email_sent_date?: string | null;
          primary_market?: string | null;
          role?: string | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          subscription_tier?: string;
          updated_at?: string;
          user_id: string;
          weekly_slots?: number | null;
        };
        Update: {
          company_size?: string | null;
          created_at?: string;
          credits_reset_date?: string | null;
          email_delivery_enabled?: boolean;
          email_send_time?: string | null;
          first_brief_used?: boolean;
          flex_credits_monthly_allowance?: number | null;
          flex_credits_remaining?: number | null;
          has_completed_onboarding?: boolean;
          history_retention_days?: number | null;
          id?: string;
          industry?: string | null;
          last_daily_email_sent_date?: string | null;
          primary_market?: string | null;
          role?: string | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          subscription_tier?: string;
          updated_at?: string;
          user_id?: string;
          weekly_slots?: number | null;
        };
        Relationships: [];
      };
      qa_cache: {
        Row: {
          answer: Json;
          created_at: string;
          id: string;
          question_hash: string;
          run_id: string;
          scope_id: string | null;
          scope_type: string;
        };
        Insert: {
          answer?: Json;
          created_at?: string;
          id?: string;
          question_hash: string;
          run_id: string;
          scope_id?: string | null;
          scope_type: string;
        };
        Update: {
          answer?: Json;
          created_at?: string;
          id?: string;
          question_hash?: string;
          run_id?: string;
          scope_id?: string | null;
          scope_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "qa_cache_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "pipeline_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      shares: {
        Row: {
          brief_delivery_id: string;
          created_at: string;
          created_by: string | null;
          expires_at: string | null;
          id: string;
          revoked_at: string | null;
          share_token: string;
          signal_id: string | null;
        };
        Insert: {
          brief_delivery_id: string;
          created_at?: string;
          created_by?: string | null;
          expires_at?: string | null;
          id?: string;
          revoked_at?: string | null;
          share_token: string;
          signal_id?: string | null;
        };
        Update: {
          brief_delivery_id?: string;
          created_at?: string;
          created_by?: string | null;
          expires_at?: string | null;
          id?: string;
          revoked_at?: string | null;
          share_token?: string;
          signal_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "shares_digest_id_fkey";
            columns: ["brief_delivery_id"];
            isOneToOne: false;
            referencedRelation: "brief_deliveries";
            referencedColumns: ["id"];
          },
        ];
      };
      user_brief_clones: {
        Row: {
          cloned_from_curated_brief_id: string;
          created_at: string | null;
          id: string;
          user_brief_id: string;
          user_id: string;
        };
        Insert: {
          cloned_from_curated_brief_id: string;
          created_at?: string | null;
          id?: string;
          user_brief_id: string;
          user_id: string;
        };
        Update: {
          cloned_from_curated_brief_id?: string;
          created_at?: string | null;
          id?: string;
          user_brief_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_brief_clones_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "user_tracker_clones_cloned_from_curated_tracker_id_fkey";
            columns: ["cloned_from_curated_brief_id"];
            isOneToOne: false;
            referencedRelation: "briefs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_tracker_clones_user_tracker_id_fkey";
            columns: ["user_brief_id"];
            isOneToOne: false;
            referencedRelation: "briefs";
            referencedColumns: ["id"];
          },
        ];
      };
      user_brief_subscriptions: {
        Row: {
          brief_id: string;
          created_at: string;
          id: string;
          user_id: string;
        };
        Insert: {
          brief_id: string;
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          brief_id?: string;
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_brief_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "user_tracker_subscriptions_tracker_id_fkey";
            columns: ["brief_id"];
            isOneToOne: false;
            referencedRelation: "briefs";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      add_credits_atomic: {
        Args: {
          p_action_type: string;
          p_amount: number;
          p_metadata?: Json;
          p_user_id: string;
        };
        Returns: Json;
      };
      atomic_deduct_credits_for_digest: {
        Args: {
          p_action_type: string;
          p_credits_required: number;
          p_metadata?: Json;
          p_tracker_id: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      refund_credits: {
        Args: {
          p_action_type: string;
          p_amount: number;
          p_metadata?: Json;
          p_original_transaction_id?: string;
          p_reason?: string;
          p_related_id?: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      reset_monthly_credits_atomic: {
        Args: { p_new_allowance: number; p_user_id: string };
        Returns: Json;
      };
      retrieve_relevant_facts: {
        Args: {
          p_development_id?: string;
          p_entity_filter?: string[];
          p_limit?: number;
          p_query_embedding: string;
          p_run_id: string;
          p_tag_filter?: string[];
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
