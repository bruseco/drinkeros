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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      ab_tests: {
        Row: {
          conversions_a: number
          conversions_b: number
          created_at: string
          finished_at: string | null
          id: string
          original_path: string
          page_key: string
          page_label: string
          status: string
          traffic_split_pct: number
          updated_at: string
          variant_path: string
          visits_a: number
          visits_b: number
          winner: string | null
        }
        ComputedFields: never
        Insert: {
          conversions_a?: number
          conversions_b?: number
          created_at?: string
          finished_at?: string | null
          id?: string
          original_path: string
          page_key: string
          page_label: string
          status?: string
          traffic_split_pct?: number
          updated_at?: string
          variant_path: string
          visits_a?: number
          visits_b?: number
          winner?: string | null
        }
        Update: {
          conversions_a?: number
          conversions_b?: number
          created_at?: string
          finished_at?: string | null
          id?: string
          original_path?: string
          page_key?: string
          page_label?: string
          status?: string
          traffic_split_pct?: number
          updated_at?: string
          variant_path?: string
          visits_a?: number
          visits_b?: number
          winner?: string | null
        }
        Relationships: []
      }
      app_daily_accesses: {
        Row: {
          access_date: string
          first_seen_at: string
          hits: number
          id: string
          last_seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_date: string
          first_seen_at?: string
          hits?: number
          id?: string
          last_seen_at?: string
          user_id: string
        }
        Update: {
          access_date?: string
          first_seen_at?: string
          hits?: number
          id?: string
          last_seen_at?: string
          user_id?: string
        }
        Relationships: []
      }
      black80_campaign: {
        Row: {
          enabled: boolean
          id: boolean
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: boolean
        }
        Update: {
          enabled?: boolean
          id?: boolean
        }
        Relationships: []
      }
      cart_order_items: {
        Row: {
          amount_cents: number
          id: string
          order_id: string
          product_id: string
          product_name: string
          product_type: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          id?: string
          order_id: string
          product_id: string
          product_name: string
          product_type: string
        }
        Update: {
          amount_cents?: number
          id?: string
          order_id?: string
          product_id?: string
          product_name?: string
          product_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "cart_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_orders: {
        Row: {
          approved_at: string | null
          created_at: string
          expires_at: string
          id: string
          items: NonNullable<Json>
          payment_id: string | null
          preference_status: string
          preference_url: string | null
          quote_id: string
          refund_cents: number
          request_id: string
          status: string
          total_cents: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          items: NonNullable<Json>
          payment_id?: string | null
          preference_status?: string
          preference_url?: string | null
          quote_id: string
          refund_cents?: number
          request_id: string
          status?: string
          total_cents: number
          user_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          items?: NonNullable<Json>
          payment_id?: string | null
          preference_status?: string
          preference_url?: string | null
          quote_id?: string
          refund_cents?: number
          request_id?: string
          status?: string
          total_cents?: number
          user_id?: string
        }
        Relationships: []
      }
      cart_settings: {
        Row: {
          catalog20_enabled: boolean
          enabled: boolean
          singleton: boolean
        }
        ComputedFields: never
        Insert: {
          catalog20_enabled?: boolean
          enabled?: boolean
          singleton?: boolean
        }
        Update: {
          catalog20_enabled?: boolean
          enabled?: boolean
          singleton?: boolean
        }
        Relationships: []
      }
      certificate_layout_settings: {
        Row: {
          date_font_size: number
          date_x: number
          date_y: number
          id: string
          name_font_size: number
          name_x: number
          name_y: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          date_font_size?: number
          date_x?: number
          date_y?: number
          id?: string
          name_font_size?: number
          name_x?: number
          name_y?: number
          updated_at?: string
        }
        Update: {
          date_font_size?: number
          date_x?: number
          date_y?: number
          id?: string
          name_font_size?: number
          name_x?: number
          name_y?: number
          updated_at?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          certificate_type: string
          completed_at: string
          created_at: string
          id: string
          reference_id: string
          reference_name: string
          student_cpf: string | null
          student_name: string | null
          user_id: string
          verification_code: string
          workload_seconds: number
        }
        ComputedFields: never
        Insert: {
          certificate_type: string
          completed_at?: string
          created_at?: string
          id?: string
          reference_id: string
          reference_name: string
          student_cpf?: string | null
          student_name?: string | null
          user_id: string
          verification_code: string
          workload_seconds?: number
        }
        Update: {
          certificate_type?: string
          completed_at?: string
          created_at?: string
          id?: string
          reference_id?: string
          reference_name?: string
          student_cpf?: string | null
          student_name?: string | null
          user_id?: string
          verification_code?: string
          workload_seconds?: number
        }
        Relationships: []
      }
      club_ab_attributions: {
        Row: {
          created_at: string
          guest_checkout_id: string | null
          id: string
          payment_id: string | null
          preapproval_id: string | null
          variant: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guest_checkout_id?: string | null
          id?: string
          payment_id?: string | null
          preapproval_id?: string | null
          variant: string
        }
        Update: {
          created_at?: string
          guest_checkout_id?: string | null
          id?: string
          payment_id?: string | null
          preapproval_id?: string | null
          variant?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_ab_attributions_guest_checkout_id_fkey"
            columns: ["guest_checkout_id"]
            isOneToOne: true
            referencedRelation: "club_guest_checkouts"
            referencedColumns: ["id"]
          },
        ]
      }
      club_guest_checkouts: {
        Row: {
          activation_claimed_at: string | null
          amount: number
          billing_months: number
          created_at: string
          email: string
          id: string
          last_checked_at: string | null
          method: string
          mp_id: string | null
          status: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          activation_claimed_at?: string | null
          amount: number
          billing_months?: number
          created_at?: string
          email: string
          id?: string
          last_checked_at?: string | null
          method: string
          mp_id?: string | null
          status?: string
          token_hash: string
        }
        Update: {
          activation_claimed_at?: string | null
          amount?: number
          billing_months?: number
          created_at?: string
          email?: string
          id?: string
          last_checked_at?: string | null
          method?: string
          mp_id?: string | null
          status?: string
          token_hash?: string
        }
        Relationships: []
      }
      club_monthly_winners: {
        Row: {
          avg_rating: number
          created_at: string
          id: string
          is_competing_yearly: boolean
          month_year: string
          recipe_id: string
          total_votes: number
          user_id: string
          yearly_avg_rating: number
          yearly_votes: number
        }
        ComputedFields: never
        Insert: {
          avg_rating: number
          created_at?: string
          id?: string
          is_competing_yearly?: boolean
          month_year: string
          recipe_id: string
          total_votes: number
          user_id: string
          yearly_avg_rating?: number
          yearly_votes?: number
        }
        Update: {
          avg_rating?: number
          created_at?: string
          id?: string
          is_competing_yearly?: boolean
          month_year?: string
          recipe_id?: string
          total_votes?: number
          user_id?: string
          yearly_avg_rating?: number
          yearly_votes?: number
        }
        Relationships: [
          {
            foreignKeyName: "club_monthly_winners_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "club_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      club_paid_period_grants: {
        Row: {
          created_at: string
          payment_id: string
          period_end: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          payment_id: string
          period_end?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          payment_id?: string
          period_end?: string | null
          user_id?: string
        }
        Relationships: []
      }
      club_post_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          is_hidden: boolean
          target_id: string
          target_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          target_id: string
          target_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          target_id?: string
          target_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      club_posts: {
        Row: {
          body: string
          created_at: string
          id: string
          is_hidden: boolean
          is_reported: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          is_reported?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          is_reported?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      club_recipe_votes: {
        Row: {
          created_at: string
          id: string
          rating: number
          recipe_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          rating: number
          recipe_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          rating?: number
          recipe_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_recipe_votes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "club_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      club_recipes: {
        Row: {
          characteristics: string[] | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          ingredients: string
          instructions: string
          is_hidden: boolean
          is_reported: boolean
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          characteristics?: string[] | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          ingredients: string
          instructions: string
          is_hidden?: boolean
          is_reported?: boolean
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          characteristics?: string[] | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          ingredients?: string
          instructions?: string
          is_hidden?: boolean
          is_reported?: boolean
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      club_user_points: {
        Row: {
          points: number
          recipes_published: number
          updated_at: string
          user_id: string
          votes_given: number
          votes_received: number
        }
        ComputedFields: never
        Insert: {
          points?: number
          recipes_published?: number
          updated_at?: string
          user_id: string
          votes_given?: number
          votes_received?: number
        }
        Update: {
          points?: number
          recipes_published?: number
          updated_at?: string
          user_id?: string
          votes_given?: number
          votes_received?: number
        }
        Relationships: []
      }
      club_winner_dismissals: {
        Row: {
          dismissed_at: string
          id: string
          user_id: string
          winner_id: string
        }
        ComputedFields: never
        Insert: {
          dismissed_at?: string
          id?: string
          user_id: string
          winner_id: string
        }
        Update: {
          dismissed_at?: string
          id?: string
          user_id?: string
          winner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_winner_dismissals_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "club_monthly_winners"
            referencedColumns: ["id"]
          },
        ]
      }
      club_yearly_votes: {
        Row: {
          created_at: string
          id: string
          monthly_winner_id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          monthly_winner_id: string
          rating: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          monthly_winner_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_yearly_votes_monthly_winner_id_fkey"
            columns: ["monthly_winner_id"]
            isOneToOne: false
            referencedRelation: "club_monthly_winners"
            referencedColumns: ["id"]
          },
        ]
      }
      club_yearly_winners: {
        Row: {
          avg_rating: number
          created_at: string
          id: string
          monthly_winner_id: string | null
          recipe_id: string
          total_votes: number
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          avg_rating: number
          created_at?: string
          id?: string
          monthly_winner_id?: string | null
          recipe_id: string
          total_votes: number
          user_id: string
          year: number
        }
        Update: {
          avg_rating?: number
          created_at?: string
          id?: string
          monthly_winner_id?: string | null
          recipe_id?: string
          total_votes?: number
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "club_yearly_winners_monthly_winner_id_fkey"
            columns: ["monthly_winner_id"]
            isOneToOne: false
            referencedRelation: "club_monthly_winners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_yearly_winners_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "club_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      clube_public_offers: {
        Row: {
          created_at: string
          expires_at: string | null
          revealed_at: string | null
          token_hash: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          revealed_at?: string | null
          token_hash: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          revealed_at?: string | null
          token_hash?: string
          user_id?: string | null
        }
        Relationships: []
      }
      clube_settings: {
        Row: {
          benefits: NonNullable<Json>
          created_at: string
          full_price: number
          id: string
          promo_price: number
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          benefits?: NonNullable<Json>
          created_at?: string
          full_price?: number
          id?: string
          promo_price?: number
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          benefits?: NonNullable<Json>
          created_at?: string
          full_price?: number
          id?: string
          promo_price?: number
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      collection_recipes: {
        Row: {
          collection_id: string
          created_at: string
          id: string
          recipe_id: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          created_at?: string
          id?: string
          recipe_id: string
        }
        Update: {
          collection_id?: string
          created_at?: string
          id?: string
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_recipes_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      combo_courses: {
        Row: {
          combo_id: string
          course_id: string
          created_at: string
          display_order: number | null
          id: string
        }
        ComputedFields: never
        Insert: {
          combo_id: string
          course_id: string
          created_at?: string
          display_order?: number | null
          id?: string
        }
        Update: {
          combo_id?: string
          course_id?: string
          created_at?: string
          display_order?: number | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "combo_courses_combo_id_fkey"
            columns: ["combo_id"]
            isOneToOne: false
            referencedRelation: "combos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      combo_ebooks: {
        Row: {
          combo_id: string
          created_at: string
          display_order: number | null
          ebook_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          combo_id: string
          created_at?: string
          display_order?: number | null
          ebook_id: string
          id?: string
        }
        Update: {
          combo_id?: string
          created_at?: string
          display_order?: number | null
          ebook_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "combo_ebooks_combo_id_fkey"
            columns: ["combo_id"]
            isOneToOne: false
            referencedRelation: "combos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_ebooks_ebook_id_fkey"
            columns: ["ebook_id"]
            isOneToOne: false
            referencedRelation: "ebooks"
            referencedColumns: ["id"]
          },
        ]
      }
      combos: {
        Row: {
          checkout_url: string | null
          cover_image_url: string | null
          created_at: string
          description: string | null
          display_order: number | null
          id: string
          includes_exclusive_access: boolean
          is_active: boolean
          is_available_for_sale: boolean
          is_free: boolean
          is_lifetime: boolean
          name: string
          price: number | null
          slug: string
          updated_at: string
          workload_hours: number | null
        }
        ComputedFields: never
        Insert: {
          checkout_url?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          includes_exclusive_access?: boolean
          is_active?: boolean
          is_available_for_sale?: boolean
          is_free?: boolean
          is_lifetime?: boolean
          name: string
          price?: number | null
          slug: string
          updated_at?: string
          workload_hours?: number | null
        }
        Update: {
          checkout_url?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          includes_exclusive_access?: boolean
          is_active?: boolean
          is_available_for_sale?: boolean
          is_free?: boolean
          is_lifetime?: boolean
          name?: string
          price?: number | null
          slug?: string
          updated_at?: string
          workload_hours?: number | null
        }
        Relationships: []
      }
      course_packages: {
        Row: {
          course_id: string
          created_at: string
          display_order: number | null
          id: string
          package_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          display_order?: number | null
          id?: string
          package_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          display_order?: number | null
          id?: string
          package_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_packages_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_packages_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      course_views: {
        Row: {
          course_id: string
          id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          id?: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          course_id?: string
          id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: []
      }
      courses: {
        Row: {
          certificate_bg_url: string | null
          certificate_enabled: boolean
          certificate_text_color: string | null
          checkout_url: string | null
          cover_image_url: string | null
          created_at: string
          description: string | null
          discount_price: number | null
          display_order: number | null
          id: string
          is_active: boolean
          is_available_for_sale: boolean
          is_free: boolean
          name: string
          price: number | null
          slug: string
          stripe_price_id: string | null
          stripe_product_id: string | null
          updated_at: string
          workload_hours: number | null
        }
        ComputedFields: never
        Insert: {
          certificate_bg_url?: string | null
          certificate_enabled?: boolean
          certificate_text_color?: string | null
          checkout_url?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          discount_price?: number | null
          display_order?: number | null
          id?: string
          is_active?: boolean
          is_available_for_sale?: boolean
          is_free?: boolean
          name: string
          price?: number | null
          slug: string
          stripe_price_id?: string | null
          stripe_product_id?: string | null
          updated_at?: string
          workload_hours?: number | null
        }
        Update: {
          certificate_bg_url?: string | null
          certificate_enabled?: boolean
          certificate_text_color?: string | null
          checkout_url?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          discount_price?: number | null
          display_order?: number | null
          id?: string
          is_active?: boolean
          is_available_for_sale?: boolean
          is_free?: boolean
          name?: string
          price?: number | null
          slug?: string
          stripe_price_id?: string | null
          stripe_product_id?: string | null
          updated_at?: string
          workload_hours?: number | null
        }
        Relationships: []
      }
      crm_automation_settings: {
        Row: {
          id: string
          nurturing_days: number
          nurturing_enabled: boolean
          nurturing_stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          nurturing_days?: number
          nurturing_enabled?: boolean
          nurturing_stage?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nurturing_days?: number
          nurturing_enabled?: boolean
          nurturing_stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_lead_activities: {
        Row: {
          activity_type: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          lead_id: string
          metadata: Json | null
        }
        ComputedFields: never
        Insert: {
          activity_type?: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          lead_id: string
          metadata?: Json | null
        }
        Update: {
          activity_type?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          lead_id?: string
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_lead_tasks: {
        Row: {
          assigned_to: string | null
          completed: boolean
          completed_at: string | null
          created_at: string
          due_date: string
          id: string
          lead_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          due_date: string
          id?: string
          lead_id: string
          title: string
        }
        Update: {
          assigned_to?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          due_date?: string
          id?: string
          lead_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_lead_tasks_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_leads: {
        Row: {
          assigned_to: string | null
          converted_at: string | null
          created_at: string
          email: string | null
          funnel: string
          id: string
          lost_reason: string | null
          metadata: Json | null
          name: string
          phone: string | null
          product_id: string | null
          product_name: string | null
          product_type: string | null
          profile_id: string | null
          recovery_url: string | null
          sale_value: number | null
          source: string
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          converted_at?: string | null
          created_at?: string
          email?: string | null
          funnel?: string
          id?: string
          lost_reason?: string | null
          metadata?: Json | null
          name: string
          phone?: string | null
          product_id?: string | null
          product_name?: string | null
          product_type?: string | null
          profile_id?: string | null
          recovery_url?: string | null
          sale_value?: number | null
          source?: string
          stage?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          converted_at?: string | null
          created_at?: string
          email?: string | null
          funnel?: string
          id?: string
          lost_reason?: string | null
          metadata?: Json | null
          name?: string
          phone?: string | null
          product_id?: string | null
          product_name?: string | null
          product_type?: string | null
          profile_id?: string | null
          recovery_url?: string | null
          sale_value?: number | null
          source?: string
          stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      cs_reports: {
        Row: {
          alerts: NonNullable<Json>
          created_at: string
          id: string
          metrics: NonNullable<Json>
          report_date: string
          report_text: string
          status: string
        }
        ComputedFields: never
        Insert: {
          alerts?: NonNullable<Json>
          created_at?: string
          id?: string
          metrics?: NonNullable<Json>
          report_date?: string
          report_text: string
          status?: string
        }
        Update: {
          alerts?: NonNullable<Json>
          created_at?: string
          id?: string
          metrics?: NonNullable<Json>
          report_date?: string
          report_text?: string
          status?: string
        }
        Relationships: []
      }
      cs_timeline_events: {
        Row: {
          channel: string
          created_at: string
          event_subtype: string
          event_type: string
          id: string
          metadata: Json | null
          phone: string | null
          summary: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          event_subtype?: string
          event_type: string
          id?: string
          metadata?: Json | null
          phone?: string | null
          summary: string
          user_id?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          event_subtype?: string
          event_type?: string
          id?: string
          metadata?: Json | null
          phone?: string | null
          summary?: string
          user_id?: string | null
        }
        Relationships: []
      }
      daily_recipe_views: {
        Row: {
          created_at: string
          id: string
          recipe_id: string
          user_id: string
          view_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          recipe_id: string
          user_id: string
          view_date?: string
        }
        Update: {
          created_at?: string
          id?: string
          recipe_id?: string
          user_id?: string
          view_date?: string
        }
        Relationships: []
      }
      ebook_downloads: {
        Row: {
          downloaded_at: string
          ebook_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          downloaded_at?: string
          ebook_id: string
          id?: string
          user_id: string
        }
        Update: {
          downloaded_at?: string
          ebook_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      ebooks: {
        Row: {
          cover_image_url: string | null
          created_at: string
          description: string | null
          display_order: number | null
          file_url: string | null
          id: string
          is_active: boolean
          name: string
          price: number | null
          slug: string
          stripe_price_id: string | null
          stripe_product_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          file_url?: string | null
          id?: string
          is_active?: boolean
          name: string
          price?: number | null
          slug: string
          stripe_price_id?: string | null
          stripe_product_id?: string | null
          updated_at?: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          file_url?: string | null
          id?: string
          is_active?: boolean
          name?: string
          price?: number | null
          slug?: string
          stripe_price_id?: string | null
          stripe_product_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_settings: {
        Row: {
          id: string
          reply_to_email: string | null
          sender_email: string
          sender_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          reply_to_email?: string | null
          sender_email?: string
          sender_name?: string
          updated_at?: string
        }
        Update: {
          id?: string
          reply_to_email?: string | null
          sender_email?: string
          sender_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          available_variables: string[]
          created_at: string
          description: string | null
          html_body: string
          id: string
          name: string
          slug: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available_variables?: string[]
          created_at?: string
          description?: string | null
          html_body: string
          id?: string
          name: string
          slug: string
          subject: string
          updated_at?: string
        }
        Update: {
          available_variables?: string[]
          created_at?: string
          description?: string | null
          html_body?: string
          id?: string
          name?: string
          slug?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      event_shopping_checks: {
        Row: {
          is_checked: boolean
          item_index: number
          list_id: string
        }
        ComputedFields: never
        Insert: {
          is_checked?: boolean
          item_index: number
          list_id: string
        }
        Update: {
          is_checked?: boolean
          item_index?: number
          list_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_shopping_checks_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "event_shopping_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      event_shopping_lists: {
        Row: {
          created_at: string
          id: string
          name: string
          plan: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          plan: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          plan?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      exclusive_categories: {
        Row: {
          cover_image_url: string | null
          created_at: string
          description: string | null
          display_order: number | null
          feature_key: string
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          feature_key?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          feature_key?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      exclusive_post_views: {
        Row: {
          id: string
          post_id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          post_id: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: []
      }
      exclusive_posts: {
        Row: {
          category_id: string | null
          characteristics: string[] | null
          cover_image_url: string | null
          created_at: string
          description: string | null
          display_order: number | null
          drinks_count: number | null
          id: string
          ingredients: string[] | null
          instructions: string | null
          is_published: boolean
          posted_checked_at: string | null
          serves_people: number | null
          slug: string | null
          title: string
          updated_at: string
          yield_analyzed_at: string | null
          yield_ml: number | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          characteristics?: string[] | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          drinks_count?: number | null
          id?: string
          ingredients?: string[] | null
          instructions?: string | null
          is_published?: boolean
          posted_checked_at?: string | null
          serves_people?: number | null
          slug?: string | null
          title: string
          updated_at?: string
          yield_analyzed_at?: string | null
          yield_ml?: number | null
          youtube_url?: string | null
        }
        Update: {
          category_id?: string | null
          characteristics?: string[] | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          drinks_count?: number | null
          id?: string
          ingredients?: string[] | null
          instructions?: string | null
          is_published?: boolean
          posted_checked_at?: string | null
          serves_people?: number | null
          slug?: string | null
          title?: string
          updated_at?: string
          yield_analyzed_at?: string | null
          yield_ml?: number | null
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exclusive_posts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "exclusive_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          recipe_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          recipe_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          recipe_id?: string
          user_id?: string
        }
        Relationships: []
      }
      landing_offer_leads: {
        Row: {
          created_at: string
          discount_token: string
          email: string
          email_sent_at: string | null
          id: string
          ineligible_at: string | null
          ineligible_reason: string | null
          name: string | null
          page_key: string
          redeemed_at: string | null
          token_expires_at: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_token: string
          email: string
          email_sent_at?: string | null
          id?: string
          ineligible_at?: string | null
          ineligible_reason?: string | null
          name?: string | null
          page_key: string
          redeemed_at?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          discount_token?: string
          email?: string
          email_sent_at?: string | null
          id?: string
          ineligible_at?: string | null
          ineligible_reason?: string | null
          name?: string | null
          page_key?: string
          redeemed_at?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      lesson_watch_time: {
        Row: {
          course_id: string | null
          id: string
          lesson_id: string
          seconds_watched: number
          user_id: string
          watched_at: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          id?: string
          lesson_id: string
          seconds_watched?: number
          user_id: string
          watched_at?: string
        }
        Update: {
          course_id?: string | null
          id?: string
          lesson_id?: string
          seconds_watched?: number
          user_id?: string
          watched_at?: string
        }
        Relationships: []
      }
      nibo_service_mappings: {
        Row: {
          nibo_service_id: string
          nibo_service_name: string | null
          notes: string | null
          product_type: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          nibo_service_id: string
          nibo_service_name?: string | null
          notes?: string | null
          product_type: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          nibo_service_id?: string
          nibo_service_name?: string | null
          notes?: string | null
          product_type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      nibo_sync_log: {
        Row: {
          amount: number | null
          attempts: number
          buyer_email: string | null
          buyer_name: string | null
          created_at: string
          currency: string | null
          customer_status: string | null
          id: string
          invoice_status: string | null
          last_attempt_at: string | null
          last_error: string | null
          last_response: Json | null
          nibo_customer_id: string | null
          nibo_invoice_id: string | null
          nibo_schedule_id: string | null
          order_id: string
          product_name: string | null
          product_type: string | null
          schedule_status: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          attempts?: number
          buyer_email?: string | null
          buyer_name?: string | null
          created_at?: string
          currency?: string | null
          customer_status?: string | null
          id?: string
          invoice_status?: string | null
          last_attempt_at?: string | null
          last_error?: string | null
          last_response?: Json | null
          nibo_customer_id?: string | null
          nibo_invoice_id?: string | null
          nibo_schedule_id?: string | null
          order_id: string
          product_name?: string | null
          product_type?: string | null
          schedule_status?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount?: number | null
          attempts?: number
          buyer_email?: string | null
          buyer_name?: string | null
          created_at?: string
          currency?: string | null
          customer_status?: string | null
          id?: string
          invoice_status?: string | null
          last_attempt_at?: string | null
          last_error?: string | null
          last_response?: Json | null
          nibo_customer_id?: string | null
          nibo_invoice_id?: string | null
          nibo_schedule_id?: string | null
          order_id?: string
          product_name?: string | null
          product_type?: string | null
          schedule_status?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          sent_by: string
          sent_count: number | null
          target_course_id: string | null
          target_package_id: string | null
          target_type: string
          target_user_ids: string[] | null
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          sent_by: string
          sent_count?: number | null
          target_course_id?: string | null
          target_package_id?: string | null
          target_type?: string
          target_user_ids?: string[] | null
          title: string
          url?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sent_by?: string
          sent_count?: number | null
          target_course_id?: string | null
          target_package_id?: string | null
          target_type?: string
          target_user_ids?: string[] | null
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_target_course_id_fkey"
            columns: ["target_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_target_package_id_fkey"
            columns: ["target_package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_followup_logs: {
        Row: {
          created_at: string
          email: string | null
          email_sent: boolean
          id: string
          phone: string | null
          user_id: string
          whatsapp_sent: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          email_sent?: boolean
          id?: string
          phone?: string | null
          user_id: string
          whatsapp_sent?: boolean
        }
        Update: {
          created_at?: string
          email?: string | null
          email_sent?: boolean
          id?: string
          phone?: string | null
          user_id?: string
          whatsapp_sent?: boolean
        }
        Relationships: []
      }
      onboarding_reminder_settings: {
        Row: {
          id: string
          inactive_days: number
          is_enabled: boolean
          second_reminder_days: number
          second_reminder_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          inactive_days?: number
          is_enabled?: boolean
          second_reminder_days?: number
          second_reminder_enabled?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          inactive_days?: number
          is_enabled?: boolean
          second_reminder_days?: number
          second_reminder_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      packages: {
        Row: {
          checkout_url: string | null
          cover_image_url: string | null
          created_at: string
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          is_available_for_sale: boolean
          is_free: boolean
          lesson_order: string
          name: string
          price: number | null
          slug: string
          updated_at: string
          workload_hours: number | null
        }
        ComputedFields: never
        Insert: {
          checkout_url?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_available_for_sale?: boolean
          is_free?: boolean
          lesson_order?: string
          name: string
          price?: number | null
          slug: string
          updated_at?: string
          workload_hours?: number | null
        }
        Update: {
          checkout_url?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_available_for_sale?: boolean
          is_free?: boolean
          lesson_order?: string
          name?: string
          price?: number | null
          slug?: string
          updated_at?: string
          workload_hours?: number | null
        }
        Relationships: []
      }
      page_funnel_events: {
        Row: {
          amount_cents: number | null
          created_at: string
          event: string
          id: number
          metadata: Json | null
          page_key: string
          session_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          created_at?: string
          event: string
          id?: number
          metadata?: Json | null
          page_key: string
          session_id: string
          user_id?: string | null
        }
        Update: {
          amount_cents?: number | null
          created_at?: string
          event?: string
          id?: number
          metadata?: Json | null
          page_key?: string
          session_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      partner_access_grants: {
        Row: {
          created_at: string
          id: string
          partner_user_id: string
          product_id: string | null
          product_name: string | null
          product_type: string
          target_email: string
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          partner_user_id: string
          product_id?: string | null
          product_name?: string | null
          product_type: string
          target_email: string
          target_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          partner_user_id?: string
          product_id?: string | null
          product_name?: string | null
          product_type?: string
          target_email?: string
          target_user_id?: string
        }
        Relationships: []
      }
      partner_products: {
        Row: {
          created_at: string
          id: string
          product_id: string | null
          product_name: string | null
          product_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id?: string | null
          product_name?: string | null
          product_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string | null
          product_name?: string | null
          product_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_tracking_contexts: {
        Row: {
          client_ip: string | null
          created_at: string
          expires_at: string
          fbc: string | null
          fbp: string | null
          reference: string
          source_url: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          client_ip?: string | null
          created_at?: string
          expires_at?: string
          fbc?: string | null
          fbp?: string | null
          reference: string
          source_url: string
          user_agent?: string | null
        }
        Update: {
          client_ip?: string | null
          created_at?: string
          expires_at?: string
          fbc?: string | null
          fbp?: string | null
          reference?: string
          source_url?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      post_purchase_offers: {
        Row: {
          accepted_at: string | null
          amount: number | null
          buyer_cpf: string | null
          buyer_email: string
          buyer_name: string | null
          checkout_attempts: number
          checkout_started_at: string | null
          created_at: string
          declined_at: string | null
          events: NonNullable<Json>
          expires_at: string
          id: string
          offer_deadline_at: string | null
          offer_key: string
          paid_at: string | null
          progress_updated_at: string | null
          revealed_at: string | null
          source_payment_id: string
          source_user_id: string | null
          status: string
          updated_at: string
          upsell_payment_id: string | null
          upsell_payment_method: string | null
          viewed_at: string | null
          watched_seconds: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          amount?: number | null
          buyer_cpf?: string | null
          buyer_email: string
          buyer_name?: string | null
          checkout_attempts?: number
          checkout_started_at?: string | null
          created_at?: string
          declined_at?: string | null
          events?: NonNullable<Json>
          expires_at?: string
          id?: string
          offer_deadline_at?: string | null
          offer_key: string
          paid_at?: string | null
          progress_updated_at?: string | null
          revealed_at?: string | null
          source_payment_id: string
          source_user_id?: string | null
          status?: string
          updated_at?: string
          upsell_payment_id?: string | null
          upsell_payment_method?: string | null
          viewed_at?: string | null
          watched_seconds?: number
        }
        Update: {
          accepted_at?: string | null
          amount?: number | null
          buyer_cpf?: string | null
          buyer_email?: string
          buyer_name?: string | null
          checkout_attempts?: number
          checkout_started_at?: string | null
          created_at?: string
          declined_at?: string | null
          events?: NonNullable<Json>
          expires_at?: string
          id?: string
          offer_deadline_at?: string | null
          offer_key?: string
          paid_at?: string | null
          progress_updated_at?: string | null
          revealed_at?: string | null
          source_payment_id?: string
          source_user_id?: string | null
          status?: string
          updated_at?: string
          upsell_payment_id?: string | null
          upsell_payment_method?: string | null
          viewed_at?: string | null
          watched_seconds?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address_city: string | null
          address_complement: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          avatar_url: string | null
          bio: string | null
          birth_date: string | null
          cep: string | null
          clube_exit_eligible_until: string | null
          clube_intro_eligible_until: string | null
          clube_intro_revealed_at: string | null
          cpf: string | null
          created_at: string
          email: string
          email_verified: boolean
          fiscal_reminder_24h_at: string | null
          fiscal_reminder_48h_at: string | null
          full_name: string | null
          gender: string | null
          id: string
          interests: string[]
          last_pwa_open_at: string | null
          last_sign_in_provider: string | null
          phone: string | null
          push_opted_out_at: string | null
          push_prompt_last_shown_at: string | null
          pwa_installed_at: string | null
          pwa_prompt_dismissed_at: string | null
          pwa_prompt_last_shown_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          avatar_url?: string | null
          bio?: string | null
          birth_date?: string | null
          cep?: string | null
          clube_exit_eligible_until?: string | null
          clube_intro_eligible_until?: string | null
          clube_intro_revealed_at?: string | null
          cpf?: string | null
          created_at?: string
          email: string
          email_verified?: boolean
          fiscal_reminder_24h_at?: string | null
          fiscal_reminder_48h_at?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string
          interests?: string[]
          last_pwa_open_at?: string | null
          last_sign_in_provider?: string | null
          phone?: string | null
          push_opted_out_at?: string | null
          push_prompt_last_shown_at?: string | null
          pwa_installed_at?: string | null
          pwa_prompt_dismissed_at?: string | null
          pwa_prompt_last_shown_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          avatar_url?: string | null
          bio?: string | null
          birth_date?: string | null
          cep?: string | null
          clube_exit_eligible_until?: string | null
          clube_intro_eligible_until?: string | null
          clube_intro_revealed_at?: string | null
          cpf?: string | null
          created_at?: string
          email?: string
          email_verified?: boolean
          fiscal_reminder_24h_at?: string | null
          fiscal_reminder_48h_at?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string
          interests?: string[]
          last_pwa_open_at?: string | null
          last_sign_in_provider?: string | null
          phone?: string | null
          push_opted_out_at?: string | null
          push_prompt_last_shown_at?: string | null
          pwa_installed_at?: string | null
          pwa_prompt_dismissed_at?: string | null
          pwa_prompt_last_shown_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchases: {
        Row: {
          amount_paid: number
          buyer_email: string | null
          buyer_name: string | null
          created_at: string
          currency: string
          emails_dispatched_at: string | null
          gateway: string
          id: string
          meta_capi_event_time: string | null
          meta_capi_sent_at: string | null
          meta_purchase_sent: boolean
          meta_purchase_sent_at: string | null
          metadata: Json | null
          product_id: string | null
          product_name: string
          product_type: string
          status: string
          transaction_id: string
          updated_at: string
          user_id: string
          user_was_created: boolean
        }
        ComputedFields: never
        Insert: {
          amount_paid: number
          buyer_email?: string | null
          buyer_name?: string | null
          created_at?: string
          currency?: string
          emails_dispatched_at?: string | null
          gateway: string
          id?: string
          meta_capi_event_time?: string | null
          meta_capi_sent_at?: string | null
          meta_purchase_sent?: boolean
          meta_purchase_sent_at?: string | null
          metadata?: Json | null
          product_id?: string | null
          product_name: string
          product_type: string
          status: string
          transaction_id: string
          updated_at?: string
          user_id: string
          user_was_created?: boolean
        }
        Update: {
          amount_paid?: number
          buyer_email?: string | null
          buyer_name?: string | null
          created_at?: string
          currency?: string
          emails_dispatched_at?: string | null
          gateway?: string
          id?: string
          meta_capi_event_time?: string | null
          meta_capi_sent_at?: string | null
          meta_purchase_sent?: boolean
          meta_purchase_sent_at?: string | null
          metadata?: Json | null
          product_id?: string | null
          product_name?: string
          product_type?: string
          status?: string
          transaction_id?: string
          updated_at?: string
          user_id?: string
          user_was_created?: boolean
        }
        Relationships: []
      }
      push_campaign_runs: {
        Row: {
          campaign: string
          failed_count: number
          finished_at: string | null
          last_error: string | null
          removed_count: number
          run_key: string
          sent_count: number
          started_at: string
          status: string
          total_subscriptions: number
        }
        ComputedFields: never
        Insert: {
          campaign: string
          failed_count?: number
          finished_at?: string | null
          last_error?: string | null
          removed_count?: number
          run_key: string
          sent_count?: number
          started_at?: string
          status?: string
          total_subscriptions?: number
        }
        Update: {
          campaign?: string
          failed_count?: number
          finished_at?: string | null
          last_error?: string | null
          removed_count?: number
          run_key?: string
          sent_count?: number
          started_at?: string
          status?: string
          total_subscriptions?: number
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      quiz_captured_leads: {
        Row: {
          capi_sent_at: string | null
          consent_at: string
          consent_text: string
          crm_lead_id: string
          event_id: string
          id: string
          product: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          capi_sent_at?: string | null
          consent_at?: string
          consent_text: string
          crm_lead_id: string
          event_id?: string
          id?: string
          product: string
          session_id: string
        }
        Update: {
          capi_sent_at?: string | null
          consent_at?: string
          consent_text?: string
          crm_lead_id?: string
          event_id?: string
          id?: string
          product?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_captured_leads_crm_lead_id_fkey"
            columns: ["crm_lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_captured_leads_product_fkey"
            columns: ["product"]
            isOneToOne: false
            referencedRelation: "quiz_offer_prices"
            referencedColumns: ["product"]
          },
          {
            foreignKeyName: "quiz_captured_leads_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "quiz_offer_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_offer_prices: {
        Row: {
          active: boolean
          full_price: number
          product: string
          product_type: string
          quiz_price: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          full_price: number
          product: string
          product_type: string
          quiz_price: number
          slug: string
        }
        Update: {
          active?: boolean
          full_price?: number
          product?: string
          product_type?: string
          quiz_price?: number
          slug?: string
        }
        Relationships: []
      }
      quiz_offer_sessions: {
        Row: {
          answers: NonNullable<Json>
          arrived_at: string | null
          attribution: NonNullable<Json>
          created_at: string
          expires_at: string | null
          id: string
          path: string
          recommended: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          arrived_at?: string | null
          attribution?: NonNullable<Json>
          created_at?: string
          expires_at?: string | null
          id?: string
          path: string
          recommended: string
          token_hash: string
        }
        Update: {
          answers?: NonNullable<Json>
          arrived_at?: string | null
          attribution?: NonNullable<Json>
          created_at?: string
          expires_at?: string | null
          id?: string
          path?: string
          recommended?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_offer_sessions_recommended_fkey"
            columns: ["recommended"]
            isOneToOne: false
            referencedRelation: "quiz_offer_prices"
            referencedColumns: ["product"]
          },
        ]
      }
      quiz_payment_attempts: {
        Row: {
          amount: number
          attempt_id: string
          created_at: string
          external_reference: string | null
          mp_id: string | null
          product: string
          session_id: string
          status: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          attempt_id?: string
          created_at?: string
          external_reference?: string | null
          mp_id?: string | null
          product: string
          session_id: string
          status?: string
          token_hash: string
        }
        Update: {
          amount?: number
          attempt_id?: string
          created_at?: string
          external_reference?: string | null
          mp_id?: string | null
          product?: string
          session_id?: string
          status?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_payment_attempts_product_fkey"
            columns: ["product"]
            isOneToOne: false
            referencedRelation: "quiz_offer_prices"
            referencedColumns: ["product"]
          },
          {
            foreignKeyName: "quiz_payment_attempts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "quiz_offer_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_payment_attributions: {
        Row: {
          amount: number
          attribution: NonNullable<Json>
          created_at: string
          gateway: string
          path: string
          product: string
          product_id: string
          session_id: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          attribution?: NonNullable<Json>
          created_at?: string
          gateway: string
          path: string
          product: string
          product_id: string
          session_id: string
          transaction_id: string
        }
        Update: {
          amount?: number
          attribution?: NonNullable<Json>
          created_at?: string
          gateway?: string
          path?: string
          product?: string
          product_id?: string
          session_id?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_payment_attributions_product_fkey"
            columns: ["product"]
            isOneToOne: false
            referencedRelation: "quiz_offer_prices"
            referencedColumns: ["product"]
          },
          {
            foreignKeyName: "quiz_payment_attributions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "quiz_offer_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      rand_closing_costs: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string
          deleted_at: string | null
          description: string
          id: string
          month: string
          recognized_in: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          created_by: string
          deleted_at?: string | null
          description: string
          id?: string
          month: string
          recognized_in?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          description?: string
          id?: string
          month?: string
          recognized_in?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rand_closing_costs_recognized_in_fkey"
            columns: ["recognized_in"]
            isOneToOne: false
            referencedRelation: "rand_financial_closings"
            referencedColumns: ["month"]
          },
        ]
      }
      rand_closing_state: {
        Row: {
          id: boolean
          revision: number
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          revision?: number
        }
        Update: {
          id?: boolean
          revision?: number
        }
        Relationships: []
      }
      rand_closing_viewers: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rand_financial_closings: {
        Row: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          base_revision: number
          carried_to?: string | null
          draft_id?: string
          month: string
          paid_at?: string | null
          paid_by?: string | null
          report: NonNullable<Json>
          status?: string
          synced_at?: string
        }
        Update: {
          base_revision?: number
          carried_to?: string | null
          draft_id?: string
          month?: string
          paid_at?: string | null
          paid_by?: string | null
          report?: NonNullable<Json>
          status?: string
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rand_financial_closings_carried_to_fkey"
            columns: ["carried_to"]
            isOneToOne: false
            referencedRelation: "rand_financial_closings"
            referencedColumns: ["month"]
          },
        ]
      }
      rand_recognized_payments: {
        Row: {
          month: string
          net_cents: number
          payment_id: string
          refund_cents: number
          tax_cents: number
        }
        ComputedFields: never
        Insert: {
          month: string
          net_cents: number
          payment_id: string
          refund_cents: number
          tax_cents: number
        }
        Update: {
          month?: string
          net_cents?: number
          payment_id?: string
          refund_cents?: number
          tax_cents?: number
        }
        Relationships: []
      }
      rand_timed_offers: {
        Row: {
          expires_at: string
          full_price: number
          offer_price: number
          started_at: string
          token: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          full_price?: number
          offer_price?: number
          started_at?: string
          token?: string
          visitor_id: string
        }
        Update: {
          expires_at?: string
          full_price?: number
          offer_price?: number
          started_at?: string
          token?: string
          visitor_id?: string
        }
        Relationships: []
      }
      recipe_materials: {
        Row: {
          created_at: string
          display_order: number
          file_url: string
          id: string
          name: string
          recipe_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          file_url: string
          id?: string
          name: string
          recipe_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          file_url?: string
          id?: string
          name?: string
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_materials_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_packages: {
        Row: {
          created_at: string
          display_order: number | null
          id: string
          package_id: string
          recipe_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number | null
          id?: string
          package_id: string
          recipe_id: string
        }
        Update: {
          created_at?: string
          display_order?: number | null
          id?: string
          package_id?: string
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_packages_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_packages_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_views: {
        Row: {
          completed: boolean
          id: string
          recipe_id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          id?: string
          recipe_id: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          completed?: boolean
          id?: string
          recipe_id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_views_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          banner_image_url: string | null
          banner_link_url: string | null
          created_at: string
          created_by: string | null
          duration_seconds: number | null
          id: string
          image_url: string | null
          ingredients: string | null
          instructions: string | null
          material_url: string | null
          name: string
          notes_status: string | null
          servings: string | null
          status: string | null
          transcript: string | null
          transcript_status: string | null
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          banner_image_url?: string | null
          banner_link_url?: string | null
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          id?: string
          image_url?: string | null
          ingredients?: string | null
          instructions?: string | null
          material_url?: string | null
          name: string
          notes_status?: string | null
          servings?: string | null
          status?: string | null
          transcript?: string | null
          transcript_status?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          banner_image_url?: string | null
          banner_link_url?: string | null
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          id?: string
          image_url?: string | null
          ingredients?: string | null
          instructions?: string | null
          material_url?: string | null
          name?: string
          notes_status?: string | null
          servings?: string | null
          status?: string | null
          transcript?: string | null
          transcript_status?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      redirect_links: {
        Row: {
          click_count: number
          code: string
          created_at: string
          destination_url: string
          id: string
          last_clicked_at: string | null
          product_name: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          click_count?: number
          code: string
          created_at?: string
          destination_url: string
          id?: string
          last_clicked_at?: string | null
          product_name?: string | null
          source?: string
        }
        Update: {
          click_count?: number
          code?: string
          created_at?: string
          destination_url?: string
          id?: string
          last_clicked_at?: string | null
          product_name?: string | null
          source?: string
        }
        Relationships: []
      }
      shopping_list_items: {
        Row: {
          created_at: string
          id: string
          is_checked: boolean | null
          item_text: string
          recipe_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_checked?: boolean | null
          item_text: string
          recipe_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_checked?: boolean | null
          item_text?: string
          recipe_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_list_items_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      study_reminder_settings: {
        Row: {
          id: string
          inactive_days: number
          is_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          inactive_days?: number
          is_enabled?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          inactive_days?: number
          is_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tom_closing_costs: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string
          deleted_at: string | null
          description: string
          id: string
          month: string
          recognized_in: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          created_by: string
          deleted_at?: string | null
          description: string
          id?: string
          month: string
          recognized_in?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          description?: string
          id?: string
          month?: string
          recognized_in?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tom_closing_costs_recognized_in_fkey"
            columns: ["recognized_in"]
            isOneToOne: false
            referencedRelation: "tom_financial_closings"
            referencedColumns: ["month"]
          },
        ]
      }
      tom_closing_state: {
        Row: {
          id: boolean
          revision: number
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          revision?: number
        }
        Update: {
          id?: boolean
          revision?: number
        }
        Relationships: []
      }
      tom_closing_viewers: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tom_financial_closings: {
        Row: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          base_revision: number
          carried_to?: string | null
          draft_id?: string
          month: string
          paid_at?: string | null
          paid_by?: string | null
          report: NonNullable<Json>
          status?: string
          synced_at?: string
        }
        Update: {
          base_revision?: number
          carried_to?: string | null
          draft_id?: string
          month?: string
          paid_at?: string | null
          paid_by?: string | null
          report?: NonNullable<Json>
          status?: string
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tom_financial_closings_carried_to_fkey"
            columns: ["carried_to"]
            isOneToOne: false
            referencedRelation: "tom_financial_closings"
            referencedColumns: ["month"]
          },
        ]
      }
      tom_recognized_payments: {
        Row: {
          allocation: Json | null
          month: string
          net_cents: number
          payment_id: string
          refund_cents: number
          tax_cents: number
        }
        ComputedFields: never
        Insert: {
          allocation?: Json | null
          month: string
          net_cents: number
          payment_id: string
          refund_cents: number
          tax_cents: number
        }
        Update: {
          allocation?: Json | null
          month?: string
          net_cents?: number
          payment_id?: string
          refund_cents?: number
          tax_cents?: number
        }
        Relationships: []
      }
      tom_wordpress_allocations: {
        Row: {
          basis: string
          denominator: number | null
          needs_review: boolean
          numerator: number | null
          product_id: string
        }
        ComputedFields: never
        Insert: {
          basis: string
          denominator?: number | null
          needs_review?: boolean
          numerator?: number | null
          product_id: string
        }
        Update: {
          basis?: string
          denominator?: number | null
          needs_review?: boolean
          numerator?: number | null
          product_id?: string
        }
        Relationships: []
      }
      tom_wordpress_sales: {
        Row: {
          amount: number
          amount_cents: number | null
          imported_at: string
          item_id: string
          order_date: string
          order_id: string
          product_id: string
          product_name: string
          source_sha256: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_cents?: never
          imported_at?: string
          item_id: string
          order_date: string
          order_id: string
          product_id: string
          product_name: string
          source_sha256: string
        }
        Update: {
          amount?: number
          amount_cents?: never
          imported_at?: string
          item_id?: string
          order_date?: string
          order_id?: string
          product_id?: string
          product_name?: string
          source_sha256?: string
        }
        Relationships: []
      }
      tracking_settings: {
        Row: {
          created_at: string
          facebook_pixel_enabled: boolean
          facebook_pixel_id: string | null
          id: string
          meta_test_event_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          facebook_pixel_enabled?: boolean
          facebook_pixel_id?: string | null
          id?: string
          meta_test_event_code?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          facebook_pixel_enabled?: boolean
          facebook_pixel_id?: string | null
          id?: string
          meta_test_event_code?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      upsell_email_logs: {
        Row: {
          body_html: string | null
          channel: string
          id: string
          sent_at: string | null
          sequence_id: string
          status: string
          step: number
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          body_html?: string | null
          channel?: string
          id?: string
          sent_at?: string | null
          sequence_id: string
          status?: string
          step: number
          subject?: string | null
        }
        Update: {
          body_html?: string | null
          channel?: string
          id?: string
          sent_at?: string | null
          sequence_id?: string
          status?: string
          step?: number
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "upsell_email_logs_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "upsell_sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      upsell_product_rules: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          offer_product_id: string
          offer_product_type: string
          priority: number
          trigger_product_id: string
          trigger_product_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          offer_product_id: string
          offer_product_type: string
          priority?: number
          trigger_product_id: string
          trigger_product_type: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          offer_product_id?: string
          offer_product_type?: string
          priority?: number
          trigger_product_id?: string
          trigger_product_type?: string
        }
        Relationships: []
      }
      upsell_sales_page_cache: {
        Row: {
          checkout_url: string | null
          created_at: string | null
          id: string
          product_id: string
          product_type: string
          scraped_at: string | null
          scraped_content: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          checkout_url?: string | null
          created_at?: string | null
          id?: string
          product_id: string
          product_type: string
          scraped_at?: string | null
          scraped_content?: string | null
          updated_at?: string | null
        }
        Update: {
          checkout_url?: string | null
          created_at?: string | null
          id?: string
          product_id?: string
          product_type?: string
          scraped_at?: string | null
          scraped_content?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      upsell_sequences: {
        Row: {
          ai_generated_body: string | null
          ai_generated_subject: string | null
          created_at: string
          emails_sent: number
          id: string
          last_email_at: string | null
          last_whatsapp_at: string | null
          product_id: string
          product_type: string
          status: string
          trigger_module_id: string | null
          updated_at: string
          user_id: string
          whatsapp_sent: number
        }
        ComputedFields: never
        Insert: {
          ai_generated_body?: string | null
          ai_generated_subject?: string | null
          created_at?: string
          emails_sent?: number
          id?: string
          last_email_at?: string | null
          last_whatsapp_at?: string | null
          product_id: string
          product_type: string
          status?: string
          trigger_module_id?: string | null
          updated_at?: string
          user_id: string
          whatsapp_sent?: number
        }
        Update: {
          ai_generated_body?: string | null
          ai_generated_subject?: string | null
          created_at?: string
          emails_sent?: number
          id?: string
          last_email_at?: string | null
          last_whatsapp_at?: string | null
          product_id?: string
          product_type?: string
          status?: string
          trigger_module_id?: string | null
          updated_at?: string
          user_id?: string
          whatsapp_sent?: number
        }
        Relationships: []
      }
      upsell_settings: {
        Row: {
          cooldown_days: number
          enrollment_days_trigger: number
          id: string
          is_enabled: boolean
          progress_threshold: number
          updated_at: string
          whatsapp_enabled: boolean
          whatsapp_template_name: string
        }
        ComputedFields: never
        Insert: {
          cooldown_days?: number
          enrollment_days_trigger?: number
          id?: string
          is_enabled?: boolean
          progress_threshold?: number
          updated_at?: string
          whatsapp_enabled?: boolean
          whatsapp_template_name?: string
        }
        Update: {
          cooldown_days?: number
          enrollment_days_trigger?: number
          id?: string
          is_enabled?: boolean
          progress_threshold?: number
          updated_at?: string
          whatsapp_enabled?: boolean
          whatsapp_template_name?: string
        }
        Relationships: []
      }
      upsell_unsubscribes: {
        Row: {
          id: string
          unsubscribed_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          unsubscribed_at?: string | null
          user_id: string
        }
        Update: {
          id?: string
          unsubscribed_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_combos: {
        Row: {
          amount: number | null
          combo_id: string
          currency: string | null
          expires_at: string | null
          id: string
          mercadopago_payment_id: string | null
          purchased_at: string
          refund_amount: number | null
          refund_id: string | null
          refunded_at: string | null
          source: string
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          combo_id: string
          currency?: string | null
          expires_at?: string | null
          id?: string
          mercadopago_payment_id?: string | null
          purchased_at?: string
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          source?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number | null
          combo_id?: string
          currency?: string | null
          expires_at?: string | null
          id?: string
          mercadopago_payment_id?: string | null
          purchased_at?: string
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          source?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_combos_combo_id_fkey"
            columns: ["combo_id"]
            isOneToOne: false
            referencedRelation: "combos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_courses: {
        Row: {
          amount: number | null
          course_id: string
          currency: string | null
          expires_at: string | null
          id: string
          mercadopago_payment_id: string | null
          purchased_at: string
          refund_amount: number | null
          refund_id: string | null
          refunded_at: string | null
          source: string
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          course_id: string
          currency?: string | null
          expires_at?: string | null
          id?: string
          mercadopago_payment_id?: string | null
          purchased_at?: string
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          source?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number | null
          course_id?: string
          currency?: string | null
          expires_at?: string | null
          id?: string
          mercadopago_payment_id?: string | null
          purchased_at?: string
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          source?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_ebooks: {
        Row: {
          amount: number | null
          currency: string | null
          ebook_id: string
          expires_at: string | null
          id: string
          mercadopago_payment_id: string | null
          purchased_at: string
          refund_amount: number | null
          refund_id: string | null
          refunded_at: string | null
          source: string
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          currency?: string | null
          ebook_id: string
          expires_at?: string | null
          id?: string
          mercadopago_payment_id?: string | null
          purchased_at?: string
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          source?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number | null
          currency?: string | null
          ebook_id?: string
          expires_at?: string | null
          id?: string
          mercadopago_payment_id?: string | null
          purchased_at?: string
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          source?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_ebooks_ebook_id_fkey"
            columns: ["ebook_id"]
            isOneToOne: false
            referencedRelation: "ebooks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_exclusive_access: {
        Row: {
          created_at: string
          expires_at: string | null
          feature: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          feature?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          feature?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_lifetime_access: {
        Row: {
          granted_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          id?: string
          user_id: string
        }
        Update: {
          granted_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_packages: {
        Row: {
          amount: number | null
          currency: string | null
          expires_at: string | null
          hotmart_transaction_id: string | null
          id: string
          mercadopago_payment_id: string | null
          package_id: string
          purchased_at: string
          refund_amount: number | null
          refund_id: string | null
          refunded_at: string | null
          source: string
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          currency?: string | null
          expires_at?: string | null
          hotmart_transaction_id?: string | null
          id?: string
          mercadopago_payment_id?: string | null
          package_id: string
          purchased_at?: string
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          source?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number | null
          currency?: string | null
          expires_at?: string | null
          hotmart_transaction_id?: string | null
          id?: string
          mercadopago_payment_id?: string | null
          package_id?: string
          purchased_at?: string
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          source?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_packages_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      user_plans: {
        Row: {
          activated_at: string
          created_at: string
          discount_intro_started_at: string | null
          expires_at: string | null
          id: string
          plan: string
          source: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string
          created_at?: string
          discount_intro_started_at?: string | null
          expires_at?: string | null
          id?: string
          plan?: string
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string
          created_at?: string
          discount_intro_started_at?: string | null
          expires_at?: string | null
          id?: string
          plan?: string
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      ux_interactions: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      vip_payments: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          currency: string
          id: string
          metadata: Json | null
          notes: string | null
          paid_at: string | null
          payment_method: string
          period_end: string | null
          period_start: string | null
          refund_amount: number | null
          refund_id: string | null
          refunded_at: string | null
          status: string
          stripe_charge_id: string | null
          stripe_customer_id: string | null
          stripe_invoice_id: string | null
          stripe_payment_intent_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          metadata?: Json | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: string
          period_end?: string | null
          period_start?: string | null
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          status?: string
          stripe_charge_id?: string | null
          stripe_customer_id?: string | null
          stripe_invoice_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          metadata?: Json | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: string
          period_end?: string | null
          period_start?: string | null
          refund_amount?: number | null
          refund_id?: string | null
          refunded_at?: string | null
          status?: string
          stripe_charge_id?: string | null
          stripe_customer_id?: string | null
          stripe_invoice_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vip_renewal_reminders: {
        Row: {
          channel: string
          coupon_code: string | null
          id: string
          sent_at: string
          step: string
          user_id: string
          user_plan_expires_at: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          coupon_code?: string | null
          id?: string
          sent_at?: string
          step: string
          user_id: string
          user_plan_expires_at: string
        }
        Update: {
          channel?: string
          coupon_code?: string | null
          id?: string
          sent_at?: string
          step?: string
          user_id?: string
          user_plan_expires_at?: string
        }
        Relationships: []
      }
      vip_renewal_reminders_sent: {
        Row: {
          expires_at_snapshot: string
          sent_at: string
          template: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at_snapshot: string
          sent_at?: string
          template: string
          user_id: string
        }
        Update: {
          expires_at_snapshot?: string
          sent_at?: string
          template?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_purchase_logs: {
        Row: {
          created_at: string
          error_message: string | null
          gateway: string
          id: string
          payer_email: string | null
          payer_name: string | null
          product_id: string | null
          product_type: string | null
          raw_payload: NonNullable<Json>
          resolved: boolean
          resolved_at: string | null
          resolved_by: string | null
          status: string
          transaction_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          gateway: string
          id?: string
          payer_email?: string | null
          payer_name?: string | null
          product_id?: string | null
          product_type?: string | null
          raw_payload?: NonNullable<Json>
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          gateway?: string
          id?: string
          payer_email?: string | null
          payer_name?: string | null
          product_id?: string | null
          product_type?: string | null
          raw_payload?: NonNullable<Json>
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_agent_settings: {
        Row: {
          agent_templates: Json | null
          auto_reply_delay_seconds: number
          business_context: string
          escalation_keywords: string[]
          id: string
          is_enabled: boolean
          max_messages_per_conversation: number
          system_prompt: string
          updated_at: string
          whatsapp_welcome_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          agent_templates?: Json | null
          auto_reply_delay_seconds?: number
          business_context?: string
          escalation_keywords?: string[]
          id?: string
          is_enabled?: boolean
          max_messages_per_conversation?: number
          system_prompt?: string
          updated_at?: string
          whatsapp_welcome_enabled?: boolean
        }
        Update: {
          agent_templates?: Json | null
          auto_reply_delay_seconds?: number
          business_context?: string
          escalation_keywords?: string[]
          id?: string
          is_enabled?: boolean
          max_messages_per_conversation?: number
          system_prompt?: string
          updated_at?: string
          whatsapp_welcome_enabled?: boolean
        }
        Relationships: []
      }
      whatsapp_conversations: {
        Row: {
          agent_mode: string
          agent_type: string | null
          contact_name: string | null
          created_at: string
          escalated_at: string | null
          escalation_reason: string | null
          id: string
          last_message_at: string | null
          last_message_direction: string | null
          last_message_preview: string | null
          phone: string
          profile_id: string | null
          status: string
          unread_count: number
          updated_at: string
          zapi_connection_id: string | null
        }
        ComputedFields: never
        Insert: {
          agent_mode?: string
          agent_type?: string | null
          contact_name?: string | null
          created_at?: string
          escalated_at?: string | null
          escalation_reason?: string | null
          id?: string
          last_message_at?: string | null
          last_message_direction?: string | null
          last_message_preview?: string | null
          phone: string
          profile_id?: string | null
          status?: string
          unread_count?: number
          updated_at?: string
          zapi_connection_id?: string | null
        }
        Update: {
          agent_mode?: string
          agent_type?: string | null
          contact_name?: string | null
          created_at?: string
          escalated_at?: string | null
          escalation_reason?: string | null
          id?: string
          last_message_at?: string | null
          last_message_direction?: string | null
          last_message_preview?: string | null
          phone?: string
          profile_id?: string | null
          status?: string
          unread_count?: number
          updated_at?: string
          zapi_connection_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_zapi_connection_id_fkey"
            columns: ["zapi_connection_id"]
            isOneToOne: false
            referencedRelation: "zapi_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          content: string | null
          conversation_id: string
          created_at: string
          direction: string
          id: string
          message_type: string
          metadata: Json | null
          status: string
          zapi_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          conversation_id: string
          created_at?: string
          direction?: string
          id?: string
          message_type?: string
          metadata?: Json | null
          status?: string
          zapi_message_id?: string | null
        }
        Update: {
          content?: string | null
          conversation_id?: string
          created_at?: string
          direction?: string
          id?: string
          message_type?: string
          metadata?: Json | null
          status?: string
          zapi_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_send_queue: {
        Row: {
          attempts: number
          context_data: Json | null
          context_type: string
          created_at: string
          error_message: string | null
          id: string
          max_attempts: number
          message: string
          phone: string
          priority: number
          scheduled_at: string
          sent_at: string | null
          status: string
          zapi_connection_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          context_data?: Json | null
          context_type?: string
          created_at?: string
          error_message?: string | null
          id?: string
          max_attempts?: number
          message: string
          phone: string
          priority?: number
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          zapi_connection_id?: string | null
        }
        Update: {
          attempts?: number
          context_data?: Json | null
          context_type?: string
          created_at?: string
          error_message?: string | null
          id?: string
          max_attempts?: number
          message?: string
          phone?: string
          priority?: number
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          zapi_connection_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_send_queue_zapi_connection_id_fkey"
            columns: ["zapi_connection_id"]
            isOneToOne: false
            referencedRelation: "zapi_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_settings: {
        Row: {
          business_hours_end: string | null
          business_hours_start: string | null
          id: string
          is_enabled: boolean
          updated_at: string
          welcome_message: string | null
        }
        ComputedFields: never
        Insert: {
          business_hours_end?: string | null
          business_hours_start?: string | null
          id?: string
          is_enabled?: boolean
          updated_at?: string
          welcome_message?: string | null
        }
        Update: {
          business_hours_end?: string | null
          business_hours_start?: string | null
          id?: string
          is_enabled?: boolean
          updated_at?: string
          welcome_message?: string | null
        }
        Relationships: []
      }
      whatsapp_template_bindings: {
        Row: {
          connection_id: string
          created_at: string
          id: string
          is_active: boolean
          process: string
          template_name: string
          updated_at: string
          variable_map: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          connection_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          process: string
          template_name: string
          updated_at?: string
          variable_map?: NonNullable<Json>
        }
        Update: {
          connection_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          process?: string
          template_name?: string
          updated_at?: string
          variable_map?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_template_bindings_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "zapi_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_templates: {
        Row: {
          category: string
          components: Json | null
          connection_id: string
          created_at: string | null
          id: string
          language: string
          name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          category: string
          components?: Json | null
          connection_id: string
          created_at?: string | null
          id?: string
          language?: string
          name: string
          status?: string
        }
        Update: {
          category?: string
          components?: Json | null
          connection_id?: string
          created_at?: string | null
          id?: string
          language?: string
          name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_templates_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "zapi_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_welcome_queue: {
        Row: {
          created_at: string
          credentials_sent: boolean
          email: string
          full_name: string | null
          id: string
          is_new_user: boolean
          phone: string
          processed: boolean
          product_name: string | null
          scheduled_at: string
          temporary_password: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credentials_sent?: boolean
          email: string
          full_name?: string | null
          id?: string
          is_new_user?: boolean
          phone: string
          processed?: boolean
          product_name?: string | null
          scheduled_at?: string
          temporary_password?: string | null
        }
        Update: {
          created_at?: string
          credentials_sent?: boolean
          email?: string
          full_name?: string | null
          id?: string
          is_new_user?: boolean
          phone?: string
          processed?: boolean
          product_name?: string | null
          scheduled_at?: string
          temporary_password?: string | null
        }
        Relationships: []
      }
      zapi_connections: {
        Row: {
          api_url: string | null
          connection_status: string
          created_at: string
          daily_new_contact_limit: number
          id: string
          instance_id: string | null
          instance_name: string | null
          is_active: boolean
          last_disconnect_reason: string | null
          last_reset_at: string
          last_status_at: string | null
          name: string
          new_contacts_today: number
          phone_number: string
          provider: string
          security_token: string | null
          token: string | null
          updated_at: string
          waba_id: string | null
        }
        ComputedFields: never
        Insert: {
          api_url?: string | null
          connection_status?: string
          created_at?: string
          daily_new_contact_limit?: number
          id?: string
          instance_id?: string | null
          instance_name?: string | null
          is_active?: boolean
          last_disconnect_reason?: string | null
          last_reset_at?: string
          last_status_at?: string | null
          name: string
          new_contacts_today?: number
          phone_number: string
          provider?: string
          security_token?: string | null
          token?: string | null
          updated_at?: string
          waba_id?: string | null
        }
        Update: {
          api_url?: string | null
          connection_status?: string
          created_at?: string
          daily_new_contact_limit?: number
          id?: string
          instance_id?: string | null
          instance_name?: string | null
          is_active?: boolean
          last_disconnect_reason?: string | null
          last_reset_at?: string
          last_status_at?: string | null
          name?: string
          new_contacts_today?: number
          phone_number?: string
          provider?: string
          security_token?: string | null
          token?: string | null
          updated_at?: string
          waba_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ab_increment_conversion: {
        Args: { _page_key: string; _variant: string }
        Returns: undefined
      }
      ab_increment_visit: {
        Args: { _page_key: string; _variant: string }
        Returns: undefined
      }
      admin_catalog20_settings: {
        Args: { p_enabled?: boolean }
        Returns: {
          enabled: boolean
        }[]
      }
      admin_get_ebook_file_url: { Args: { _ebook_id: string }; Returns: string }
      admin_orders: {
        Args: {
          p_from?: string
          p_limit?: number
          p_offset?: number
          p_product_type?: string
          p_search?: string
          p_source?: string
          p_to?: string
        }
        Returns: {
          amount: number
          buyer_email: string
          buyer_name: string
          buyer_phone: string
          currency: string
          external_ref: string
          id: string
          payment_method: string
          product_id: string
          product_name: string
          product_type: string
          purchased_at: string
          refunded_at: string
          source: string
          total_count: number
          user_id: string
        }[]
      }
      black80_active: { Args: Record<PropertyKey, never>; Returns: boolean }
      black80_price: {
        Args: { _base: number; _current: number; _slug: string; _type: string }
        Returns: number
      }
      can_edit: { Args: { _user_id: string }; Returns: boolean }
      can_view_rand_closing: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_view_tom_closing: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      claim_club_guest_checkout: {
        Args: {
          _amount: number
          _email: string
          _hash: string
          _method: string
        }
        Returns: {
          claimed: boolean
          id: string
        }[]
      }
      claim_club_monthly_checkout: {
        Args: { _email: string; _hash: string }
        Returns: {
          claimed: boolean
          id: string
        }[]
      }
      claim_whatsapp_queue_items: {
        Args: { batch_size?: number }
        Returns: {
          attempts: number
          context_data: Json | null
          context_type: string
          created_at: string
          error_message: string | null
          id: string
          max_attempts: number
          message: string
          phone: string
          priority: number
          scheduled_at: string
          sent_at: string | null
          status: string
          zapi_connection_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "whatsapp_send_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_whatsapp_welcome_items: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          credentials_sent: boolean
          email: string
          full_name: string | null
          id: string
          is_new_user: boolean
          phone: string
          processed: boolean
          product_name: string | null
          scheduled_at: string
          temporary_password: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "whatsapp_welcome_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      close_monthly_battle: { Args: { _target_month?: string }; Returns: Json }
      close_yearly_battle: { Args: { _target_year?: number }; Returns: Json }
      clube_public_account_quote: {
        Args: Record<PropertyKey, never>
        Returns: {
          expires_at: string
          price: number
          server_now: string
        }[]
      }
      clube_public_checkout_quote: {
        Args: { _user_id: string }
        Returns: {
          expires_at: string
          price: number
          server_now: string
        }[]
      }
      clube_public_offer: {
        Args: { _new_visit?: boolean; _reveal?: boolean; _token: string }
        Returns: {
          expires_at: string
          price: number
          revealed_at: string
          server_now: string
        }[]
      }
      count_daily_views: { Args: { _user_id: string }; Returns: number }
      count_weekly_views: { Args: { _user_id: string }; Returns: number }
      create_cart_order: {
        Args: {
          _items: Json
          _quote_id: string
          _request_id: string
          _user_id: string
        }
        Returns: string
      }
      delete_favorite_list: {
        Args: { p_collection_id: string }
        Returns: undefined
      }
      ensure_clube_intro_offer: {
        Args: Record<PropertyKey, never>
        Returns: {
          clube_intro_eligible_until: string
          clube_intro_revealed_at: string
        }[]
      }
      fulfill_cart_order: {
        Args: {
          _order_id: string
          _paid_at: string
          _payment_id: string
          _total_cents: number
        }
        Returns: undefined
      }
      get_ab_test_config: {
        Args: { _page_key: string }
        Returns: {
          original_path: string
          page_key: string
          status: string
          traffic_split_pct: number
          variant_path: string
          winner: string
        }[]
      }
      get_access_metrics: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      get_club_ab_purchases: {
        Args: { _since?: string; _until?: string }
        Returns: {
          purchases: number
          variant: string
        }[]
      }
      get_club_feed: {
        Args: { _before?: string; _filter?: string; _limit?: number }
        Returns: {
          author_avatar: string
          author_name: string
          body: string
          comments_count: number
          created_at: string
          id: string
          ingredients: string
          instructions: string
          kind: string
          likes_count: number
          recipe_description: string
          recipe_image: string
          recipe_name: string
          user_id: string
        }[]
      }
      get_club_landing_covers: {
        Args: Record<PropertyKey, never>
        Returns: {
          cover_image_url: string
          recipe_id: string
        }[]
      }
      get_club_points_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          avatar_url: string
          full_name: string
          points: number
          recipes_published: number
          user_id: string
          votes_given: number
          votes_received: number
        }[]
      }
      get_club_purchase_funnel: {
        Args: { _since?: string; _until?: string }
        Returns: number
      }
      get_club_ranking: {
        Args: { _limit?: number; _scope?: string }
        Returns: {
          author_avatar: string
          author_name: string
          created_at: string
          likes_count: number
          recipe_id: string
          recipe_image: string
          recipe_name: string
          user_id: string
        }[]
      }
      get_club_recipe_vote_stats: {
        Args: { _recipe_ids: string[] }
        Returns: {
          avg_rating: number
          my_rating: number
          recipe_id: string
          total_votes: number
        }[]
      }
      get_current_battle_recipe_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_demographics_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_package_recipe_metadata: {
        Args: { p_package_id: string }
        Returns: {
          display_order: number
          id: string
          image_url: string
          name: string
        }[]
      }
      get_page_funnel: {
        Args: { _page_key: string; _since?: string }
        Returns: {
          count: number
          event: string
        }[]
      }
      get_page_funnel_sales: {
        Args: { _product_slug: string; _product_type: string; _since?: string }
        Returns: number
      }
      get_page_funnel_sales_range: {
        Args: {
          _max_amount?: number
          _min_amount?: number
          _product_slug: string
          _product_type: string
          _since?: string
        }
        Returns: number
      }
      get_page_funnel_sales_window: {
        Args: {
          _max_amount?: number
          _min_amount?: number
          _product_slug: string
          _product_type: string
          _since?: string
          _until?: string
        }
        Returns: number
      }
      get_page_funnel_window: {
        Args: { _page_key: string; _since?: string; _until?: string }
        Returns: {
          count: number
          event: string
        }[]
      }
      get_public_tracking_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          facebook_pixel_enabled: boolean
          facebook_pixel_id: string
        }[]
      }
      get_quiz_answer_metrics: {
        Args: { _since?: string }
        Returns: {
          answer: string
          count: number
          question: string
        }[]
      }
      get_quiz_answer_metrics_window: {
        Args: { _since?: string; _until?: string }
        Returns: {
          answer: string
          count: number
          question: string
        }[]
      }
      get_quiz_destination_metrics: {
        Args: { _since?: string; _until?: string }
        Returns: {
          checkout_views: number
          clicks: number
          destination: string
          landing_views: number
        }[]
      }
      get_rand_offer_experiment: {
        Args: { _since?: string; _until?: string }
        Returns: {
          buyers: number
          clicked_checkout: number
          opened_offer: number
          variant: string
          visitors: number
        }[]
      }
      get_retention_metrics: {
        Args: { p_seven_days_ago: string; p_thirty_days_ago: string }
        Returns: Json
      }
      get_study_reminder_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_total_club_members: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_total_students_certified: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_user_plan: { Args: { _user_id: string }; Returns: string }
      get_user_plan_v2: { Args: { _user_id: string }; Returns: string }
      get_ux_metrics: { Args: Record<PropertyKey, never>; Returns: Json }
      get_zapi_credentials: {
        Args: { p_connection_id: string }
        Returns: {
          api_url: string
          instance_id: string
          instance_name: string
          phone_number: string
          provider: string
          security_token: string
          token: string
        }[]
      }
      grant_club_annual_payment: {
        Args: { _paid_at: string; _payment_id: string; _user_id: string }
        Returns: string
      }
      grant_club_monthly_period: {
        Args: { _end: string; _start: string; _user_id: string }
        Returns: undefined
      }
      grant_combo_access: {
        Args: {
          _amount: number
          _combo_id: string
          _currency: string
          _payment_id: string
          _source?: string
          _user_id: string
        }
        Returns: string
      }
      has_ebook_access: {
        Args: { _ebook_id: string; _user_id: string }
        Returns: boolean
      }
      has_exclusive_access: {
        Args: { _feature?: string; _user_id: string }
        Returns: boolean
      }
      has_package_access: {
        Args: { _package_id: string; _user_id: string }
        Returns: boolean
      }
      has_recipe_access: {
        Args: { _recipe_id: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_viewer_access: { Args: { _user_id: string }; Returns: boolean }
      increment_redirect_click: {
        Args: { link_code: string }
        Returns: undefined
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_club_member: { Args: { _user_id: string }; Returns: boolean }
      is_partner: { Args: { _user_id: string }; Returns: boolean }
      issue_course_certificate: {
        Args: { _reference_id: string; _reference_name: string }
        Returns: {
          certificate_type: string
          completed_at: string
          created_at: string
          id: string
          reference_id: string
          reference_name: string
          student_cpf: string | null
          student_name: string | null
          user_id: string
          verification_code: string
          workload_seconds: number
        }
        SetofOptions: {
          from: "*"
          to: "certificates"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_rand_closing_paid: {
        Args: { p_draft_id: string; p_month: string }
        Returns: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        SetofOptions: {
          from: "*"
          to: "rand_financial_closings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_tom_closing_paid: {
        Args: { p_draft_id: string; p_month: string }
        Returns: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tom_financial_closings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      nibo_claim_order: {
        Args: {
          p_amount: number
          p_buyer_email: string
          p_buyer_name: string
          p_currency: string
          p_order_id: string
          p_product_name: string
          p_product_type: string
          p_user_id: string
        }
        Returns: boolean
      }
      nibo_get_order: {
        Args: { p_order_id: string }
        Returns: {
          amount: number
          buyer_email: string
          buyer_name: string
          buyer_phone: string
          currency: string
          external_ref: string
          id: string
          product_id: string
          product_name: string
          product_type: string
          purchased_at: string
          source: string
          user_id: string
        }[]
      }
      ppo_mark_event: {
        Args: { _event: string; _offer_id: string }
        Returns: boolean
      }
      prepare_rand_closing: {
        Args: { p_month: string; p_report: Json; p_revision: number }
        Returns: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        SetofOptions: {
          from: "*"
          to: "rand_financial_closings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      prepare_tom_closing: {
        Args: { p_month: string; p_report: Json; p_revision: number }
        Returns: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tom_financial_closings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      public_black80_campaign: {
        Args: Record<PropertyKey, never>
        Returns: {
          enabled: boolean
          server_now: string
        }[]
      }
      purge_expired_welcome_passwords: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      quiz_admin_answers: {
        Args: { _path?: string; _since?: string; _until?: string }
        Returns: {
          answer: string
          count: number
          path: string
          question: string
        }[]
      }
      quiz_admin_experiment: {
        Args: { _since?: string; _until?: string }
        Returns: {
          count: number
          event: string
          path: string
          product: string
          variant: string
        }[]
      }
      quiz_admin_leads: {
        Args: {
          _offset?: number
          _path?: string
          _product?: string
          _purchased?: boolean
          _since?: string
          _until?: string
        }
        Returns: {
          answers: Json
          attribution: Json
          consent_at: string
          created_at: string
          displayed_price: number
          id: string
          name: string
          path: string
          phone: string
          product: string
          purchased: boolean
        }[]
      }
      quiz_admin_metrics: {
        Args: { _since?: string; _until?: string }
        Returns: {
          count: number
          event: string
          path: string
          product: string
        }[]
      }
      quiz_capture_lead: {
        Args: {
          _consent: boolean
          _hash: string
          _name: string
          _phone: string
          _product: string
        }
        Returns: {
          capi_sent_at: string
          event_id: string
          lead_id: string
        }[]
      }
      quiz_claim_payment: {
        Args: {
          _amount: number
          _hash: string
          _product: string
          _session: string
        }
        Returns: boolean
      }
      quiz_complete: {
        Args: {
          _answers: Json
          _attribution: Json
          _hash: string
          _path: string
          _product: string
        }
        Returns: string
      }
      quiz_quote: {
        Args: { _activate?: boolean; _hash: string; _product: string }
        Returns: {
          active: boolean
          attribution: Json
          expires_at: string
          full_price: number
          path: string
          price: number
          product: string
          recommended: string
          server_now: string
          session_id: string
        }[]
      }
      rand_report_with_costs: {
        Args: { p_month: string; p_report: Json }
        Returns: Json
      }
      rand_timed_offer_quote: {
        Args: { _activate?: boolean; _token?: string; _visitor?: string }
        Returns: {
          expired: boolean
          expires_at: string
          full_price: number
          price: number
          server_now: string
          started_at: string
          token: string
          visitor_id: string
        }[]
      }
      recalc_yearly_winner_stats: {
        Args: { _winner_id: string }
        Returns: undefined
      }
      record_cart_refund: {
        Args: {
          _order_id: string
          _paid_at: string
          _payment_id: string
          _refund_cents: number
        }
        Returns: undefined
      }
      record_engagement_prompt: {
        Args: { _action: string; _prompt: string }
        Returns: undefined
      }
      record_rand_closing_settled: {
        Args: { p_draft_id: string; p_month: string; p_rand_cents: number }
        Returns: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        SetofOptions: {
          from: "*"
          to: "rand_financial_closings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      record_tom_closing_settled: {
        Args: { p_draft_id: string; p_month: string; p_tom_cents: number }
        Returns: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tom_financial_closings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      resolve_redirect_link: { Args: { link_code: string }; Returns: string }
      retrigger_clube_intro_offer: {
        Args: Record<PropertyKey, never>
        Returns: {
          clube_intro_eligible_until: string
          clube_intro_revealed_at: string
        }[]
      }
      save_favorite_to_list: {
        Args: {
          p_collection_id?: string
          p_collection_name?: string
          p_recipe_id: string
        }
        Returns: string
      }
      save_rand_closing_cost: {
        Args: {
          p_amount_cents: number
          p_cost_id?: string
          p_description: string
          p_month: string
          p_remove?: boolean
        }
        Returns: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        SetofOptions: {
          from: "*"
          to: "rand_financial_closings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_tom_closing_cost: {
        Args: {
          p_amount_cents: number
          p_cost_id?: string
          p_description: string
          p_month: string
          p_remove?: boolean
        }
        Returns: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tom_financial_closings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      search_club_recipes: {
        Args: { _limit?: number; _q: string }
        Returns: {
          author_avatar: string
          author_name: string
          comments_count: number
          created_at: string
          description: string
          id: string
          image_url: string
          ingredients: string
          instructions: string
          likes_count: number
          name: string
          user_id: string
        }[]
      }
      search_exclusive_posts: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_published_only?: boolean
          p_term: string
        }
        Returns: {
          characteristics: string[]
          cover_image_url: string
          created_at: string
          description: string
          display_order: number
          id: string
          ingredients: string[]
          instructions: string
          is_published: boolean
          title: string
          total_count: number
          updated_at: string
          youtube_url: string
        }[]
      }
      select_zapi_connection: {
        Args: { p_conversation_id?: string; p_is_new_contact?: boolean }
        Returns: string
      }
      settle_tom_closing_months: {
        Args: { p_items: Json }
        Returns: {
          base_revision: number
          carried_to: string | null
          draft_id: string
          month: string
          paid_at: string | null
          paid_by: string | null
          report: NonNullable<Json>
          status: string
          synced_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "tom_financial_closings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      slugify: { Args: { v: string }; Returns: string }
      start_vip_discount_window: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      tom_monthly_report: { Args: { p_report: Json }; Returns: Json }
      tom_report_with_costs: {
        Args: { p_month: string; p_report: Json }
        Returns: Json
      }
      track_app_daily_access: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      track_funnel_event: {
        Args: {
          _amount_cents?: number
          _event: string
          _metadata?: Json
          _page_key: string
          _session_id: string
          _user_id?: string
        }
        Returns: undefined
      }
      unaccent: { Args: { "": string }; Returns: string }
      validate_certificate: {
        Args: { _code: string; _cpf: string }
        Returns: {
          certificate_type: string
          completed_at: string
          reference_name: string
          student_name: string
          verification_code: string
          workload_seconds: number
        }[]
      }
      view_rand_closings: { Args: Record<PropertyKey, never>; Returns: Json }
      view_tom_closings: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      app_role: "super_admin" | "editor" | "viewer" | "parceiro"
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
      app_role: ["super_admin", "editor", "viewer", "parceiro"],
    },
  },
} as const
