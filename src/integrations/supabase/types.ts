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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      advance_payment_setting_events: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          new_value: Json | null
          old_value: Json | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
        }
        Relationships: []
      }
      advance_payment_settings: {
        Row: {
          enabled: boolean
          id: boolean
          tiers: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: boolean
          tiers: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          enabled?: boolean
          id?: boolean
          tiers?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_number: string
          account_title: string
          bank_name: string
          created_at: string
          iban: string | null
          id: string
          instructions: string
          is_active: boolean
        }
        ComputedFields: never
        Insert: {
          account_number: string
          account_title: string
          bank_name: string
          created_at?: string
          iban?: string | null
          id?: string
          instructions?: string
          is_active?: boolean
        }
        Update: {
          account_number?: string
          account_title?: string
          bank_name?: string
          created_at?: string
          iban?: string | null
          id?: string
          instructions?: string
          is_active?: boolean
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          email_status: string
          id: string
          message: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          email_status?: string
          id: string
          message: string
          name: string
          phone: string
        }
        Update: {
          created_at?: string
          email?: string
          email_status?: string
          id?: string
          message?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      item_pickups: {
        Row: {
          actual_paid_pkr: number | null
          created_at: string | null
          id: string
          not_available: boolean
          order_item_id: string
          picked_at: string | null
          pickup_proof_name: string | null
          pickup_proof_url: string | null
          proof_files: NonNullable<Json>
          receipt_name: string | null
          receipt_url: string | null
          rider_id: string
          unavailable_reason: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          actual_paid_pkr?: number | null
          created_at?: string | null
          id?: string
          not_available?: boolean
          order_item_id: string
          picked_at?: string | null
          pickup_proof_name?: string | null
          pickup_proof_url?: string | null
          proof_files?: NonNullable<Json>
          receipt_name?: string | null
          receipt_url?: string | null
          rider_id: string
          unavailable_reason?: string | null
          updated_at?: string | null
        }
        Update: {
          actual_paid_pkr?: number | null
          created_at?: string | null
          id?: string
          not_available?: boolean
          order_item_id?: string
          picked_at?: string | null
          pickup_proof_name?: string | null
          pickup_proof_url?: string | null
          proof_files?: NonNullable<Json>
          receipt_name?: string | null
          receipt_url?: string | null
          rider_id?: string
          unavailable_reason?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "item_pickups_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_deliveries: {
        Row: {
          channel: string
          created_at: string
          dedupe_key: string | null
          error: string | null
          event_type: string | null
          id: string
          notification_id: string | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          dedupe_key?: string | null
          error?: string | null
          event_type?: string | null
          id?: string
          notification_id?: string | null
          status: string
          user_id?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          dedupe_key?: string | null
          error?: string | null
          event_type?: string | null
          id?: string
          notification_id?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_deliveries_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          categories: NonNullable<Json>
          created_at: string
          in_app_enabled: boolean
          push_enabled: boolean
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          categories?: NonNullable<Json>
          created_at?: string
          in_app_enabled?: boolean
          push_enabled?: boolean
          updated_at?: string
          user_id: string
          whatsapp_enabled?: boolean
        }
        Update: {
          categories?: NonNullable<Json>
          created_at?: string
          in_app_enabled?: boolean
          push_enabled?: boolean
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string | null
          dedupe_key: string | null
          event_type: string | null
          id: string
          is_read: boolean | null
          link_url: string | null
          message: string
          metadata: NonNullable<Json>
          order_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dedupe_key?: string | null
          event_type?: string | null
          id?: string
          is_read?: boolean | null
          link_url?: string | null
          message: string
          metadata?: NonNullable<Json>
          order_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          dedupe_key?: string | null
          event_type?: string | null
          id?: string
          is_read?: boolean | null
          link_url?: string | null
          message?: string
          metadata?: NonNullable<Json>
          order_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_order"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      operating_cities: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      order_assignments: {
        Row: {
          assigned_at: string | null
          assigned_by: string
          id: string
          order_id: string
          rider_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          assigned_by: string
          id?: string
          order_id: string
          rider_id: string
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string
          id?: string
          order_id?: string
          rider_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_assignments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_assignments_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_attachments: {
        Row: {
          created_at: string | null
          file_name: string
          file_url: string
          id: string
          order_id: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          file_name: string
          file_url: string
          id?: string
          order_id: string
          uploaded_by: string
        }
        Update: {
          created_at?: string | null
          file_name?: string
          file_url?: string
          id?: string
          order_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_attachments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_drafts: {
        Row: {
          address_entered: boolean
          campaign: string | null
          created_at: string
          current_step: number
          delivery_from_city: string | null
          delivery_type: string | null
          device: string
          events: NonNullable<Json>
          furthest_step: number
          id: string
          is_ad: boolean
          item_count: number
          items: NonNullable<Json>
          order_id: string | null
          platform: string
          shopping_bill_pkr: number
          source: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address_entered?: boolean
          campaign?: string | null
          created_at?: string
          current_step?: number
          delivery_from_city?: string | null
          delivery_type?: string | null
          device?: string
          events?: NonNullable<Json>
          furthest_step?: number
          id: string
          is_ad?: boolean
          item_count?: number
          items?: NonNullable<Json>
          order_id?: string | null
          platform?: string
          shopping_bill_pkr?: number
          source?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address_entered?: boolean
          campaign?: string | null
          created_at?: string
          current_step?: number
          delivery_from_city?: string | null
          delivery_type?: string | null
          device?: string
          events?: NonNullable<Json>
          furthest_step?: number
          id?: string
          is_ad?: boolean
          item_count?: number
          items?: NonNullable<Json>
          order_id?: string | null
          platform?: string
          shopping_bill_pkr?: number
          source?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      order_expense_receipts: {
        Row: {
          created_at: string
          file_name: string
          file_url: string
          id: string
          order_id: string
          rider_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_url: string
          id?: string
          order_id: string
          rider_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_url?: string
          id?: string
          order_id?: string
          rider_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_expense_receipts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_expense_receipts_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_financial_events: {
        Row: {
          actor_id: string | null
          created_at: string
          event_type: string
          id: string
          new_value: Json | null
          note: string | null
          old_value: Json | null
          order_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          new_value?: Json | null
          note?: string | null
          old_value?: Json | null
          order_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          new_value?: Json | null
          note?: string | null
          old_value?: Json | null
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_financial_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          approval_status: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          id: string
          image_url: string | null
          item_data: NonNullable<Json>
          item_type: string
          manager_feedback: string | null
          manager_price_pkr: number | null
          order_id: string
          pickup_latitude: number | null
          pickup_longitude: number | null
        }
        ComputedFields: never
        Insert: {
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          item_data: NonNullable<Json>
          item_type: string
          manager_feedback?: string | null
          manager_price_pkr?: number | null
          order_id: string
          pickup_latitude?: number | null
          pickup_longitude?: number | null
        }
        Update: {
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          item_data?: NonNullable<Json>
          item_type?: string
          manager_feedback?: string | null
          manager_price_pkr?: number | null
          order_id?: string
          pickup_latitude?: number | null
          pickup_longitude?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_payment_proofs: {
        Row: {
          created_at: string
          file_name: string
          file_url: string
          id: string
          order_id: string
          payment_method: string | null
          payment_type: string
          review_status: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          submitted_amount_pkr: number | null
          transaction_reference: string | null
          uploaded_by: string
          verified_amount_pkr: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_url: string
          id?: string
          order_id: string
          payment_method?: string | null
          payment_type?: string
          review_status?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          submitted_amount_pkr?: number | null
          transaction_reference?: string | null
          uploaded_by: string
          verified_amount_pkr?: number | null
        }
        Update: {
          created_at?: string
          file_name?: string
          file_url?: string
          id?: string
          order_id?: string
          payment_method?: string | null
          payment_type?: string
          review_status?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          submitted_amount_pkr?: number | null
          transaction_reference?: string | null
          uploaded_by?: string
          verified_amount_pkr?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_payment_proofs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_settlement_obligations: {
        Row: {
          amount_pkr: number
          completed_at: string | null
          components: NonNullable<Json>
          created_at: string
          id: string
          kind: string
          method: string | null
          order_id: string
          proof_path: string | null
          reason: string | null
          reference: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_pkr: number
          completed_at?: string | null
          components?: NonNullable<Json>
          created_at?: string
          id?: string
          kind: string
          method?: string | null
          order_id: string
          proof_path?: string | null
          reason?: string | null
          reference?: string | null
          status?: string
        }
        Update: {
          amount_pkr?: number
          completed_at?: string | null
          components?: NonNullable<Json>
          created_at?: string
          id?: string
          kind?: string
          method?: string | null
          order_id?: string
          proof_path?: string | null
          reason?: string | null
          reference?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_settlement_obligations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          id: string
          order_id: string
          status: string
          timestamp: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          order_id: string
          status: string
          timestamp?: string | null
        }
        Update: {
          id?: string
          order_id?: string
          status?: string
          timestamp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          additional_charges: number | null
          advance_override_at: string | null
          advance_override_by: string | null
          advance_override_percent: number | null
          advance_override_reason: string | null
          advance_percent: number | null
          advance_required_pkr: number | null
          advance_tier_label: string | null
          agreed_amount_pkr: number | null
          charges_description: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string | null
          customer_balance_pkr: number | null
          customer_submitted_amount_pkr: number
          delivered_at: string | null
          delivery_address: string
          delivery_charges: number
          delivery_charges_set_at: string | null
          delivery_charges_set_by: string | null
          delivery_from_city: string | null
          delivery_latitude: number | null
          delivery_longitude: number | null
          delivery_override_at: string | null
          delivery_override_by: string | null
          delivery_override_reason: string | null
          delivery_payment_confirmed_at: string | null
          delivery_payment_confirmed_by: string | null
          delivery_payment_proof_name: string | null
          delivery_payment_proof_url: string | null
          delivery_payment_status: string
          delivery_payment_submitted_at: string | null
          delivery_proof_name: string | null
          delivery_proof_url: string | null
          delivery_type: string
          expense_notes: string | null
          expense_rejection_reason: string | null
          expense_status: string | null
          expense_submitted_at: string | null
          expense_submitted_by: string | null
          expense_verified_at: string | null
          expense_verified_by: string | null
          id: string
          manager_feedback: string | null
          order_total_pkr: number | null
          paid_amount_pkr: number
          payment_confirmed_at: string | null
          payment_confirmed_by: string | null
          payment_proof_name: string | null
          payment_proof_url: string | null
          payment_rejection_reason: string | null
          payment_stage: string | null
          payment_status: string | null
          payment_submitted_at: string | null
          payment_verification: string
          payment_verified_at: string | null
          payment_verified_by: string | null
          pricing_initial_payable_pkr: number | null
          pricing_mechanism_name: string | null
          pricing_mechanism_type: string | null
          pricing_service_charge_pkr: number | null
          pricing_shopping_bill_pkr: number | null
          pricing_tier_label: string | null
          ready_for_delivery_at: string | null
          ready_for_delivery_by: string | null
          refund_account_bank: string | null
          refund_account_number: string | null
          refund_account_title: string | null
          refund_completed_at: string | null
          refund_completed_by: string | null
          refund_method: string | null
          refund_notes: string | null
          refund_proof_name: string | null
          refund_proof_url: string | null
          refund_reference: string | null
          refund_status: string
          shopping_expense_pkr: number | null
          status: string
          total_weight_kg: number | null
          user_id: string
          derive_payment_stage: string | null
        }
        ComputedFields: "derive_payment_stage"
        Insert: {
          additional_charges?: number | null
          advance_override_at?: string | null
          advance_override_by?: string | null
          advance_override_percent?: number | null
          advance_override_reason?: string | null
          advance_percent?: number | null
          advance_required_pkr?: number | null
          advance_tier_label?: string | null
          agreed_amount_pkr?: number | null
          charges_description?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          customer_balance_pkr?: number | null
          customer_submitted_amount_pkr?: number
          delivered_at?: string | null
          delivery_address: string
          delivery_charges?: number
          delivery_charges_set_at?: string | null
          delivery_charges_set_by?: string | null
          delivery_from_city?: string | null
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          delivery_override_at?: string | null
          delivery_override_by?: string | null
          delivery_override_reason?: string | null
          delivery_payment_confirmed_at?: string | null
          delivery_payment_confirmed_by?: string | null
          delivery_payment_proof_name?: string | null
          delivery_payment_proof_url?: string | null
          delivery_payment_status?: string
          delivery_payment_submitted_at?: string | null
          delivery_proof_name?: string | null
          delivery_proof_url?: string | null
          delivery_type?: string
          expense_notes?: string | null
          expense_rejection_reason?: string | null
          expense_status?: string | null
          expense_submitted_at?: string | null
          expense_submitted_by?: string | null
          expense_verified_at?: string | null
          expense_verified_by?: string | null
          id?: string
          manager_feedback?: string | null
          order_total_pkr?: number | null
          paid_amount_pkr?: number
          payment_confirmed_at?: string | null
          payment_confirmed_by?: string | null
          payment_proof_name?: string | null
          payment_proof_url?: string | null
          payment_rejection_reason?: string | null
          payment_stage?: string | null
          payment_status?: string | null
          payment_submitted_at?: string | null
          payment_verification?: string
          payment_verified_at?: string | null
          payment_verified_by?: string | null
          pricing_initial_payable_pkr?: number | null
          pricing_mechanism_name?: string | null
          pricing_mechanism_type?: string | null
          pricing_service_charge_pkr?: number | null
          pricing_shopping_bill_pkr?: number | null
          pricing_tier_label?: string | null
          ready_for_delivery_at?: string | null
          ready_for_delivery_by?: string | null
          refund_account_bank?: string | null
          refund_account_number?: string | null
          refund_account_title?: string | null
          refund_completed_at?: string | null
          refund_completed_by?: string | null
          refund_method?: string | null
          refund_notes?: string | null
          refund_proof_name?: string | null
          refund_proof_url?: string | null
          refund_reference?: string | null
          refund_status?: string
          shopping_expense_pkr?: number | null
          status?: string
          total_weight_kg?: number | null
          user_id: string
        }
        Update: {
          additional_charges?: number | null
          advance_override_at?: string | null
          advance_override_by?: string | null
          advance_override_percent?: number | null
          advance_override_reason?: string | null
          advance_percent?: number | null
          advance_required_pkr?: number | null
          advance_tier_label?: string | null
          agreed_amount_pkr?: number | null
          charges_description?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          customer_balance_pkr?: number | null
          customer_submitted_amount_pkr?: number
          delivered_at?: string | null
          delivery_address?: string
          delivery_charges?: number
          delivery_charges_set_at?: string | null
          delivery_charges_set_by?: string | null
          delivery_from_city?: string | null
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          delivery_override_at?: string | null
          delivery_override_by?: string | null
          delivery_override_reason?: string | null
          delivery_payment_confirmed_at?: string | null
          delivery_payment_confirmed_by?: string | null
          delivery_payment_proof_name?: string | null
          delivery_payment_proof_url?: string | null
          delivery_payment_status?: string
          delivery_payment_submitted_at?: string | null
          delivery_proof_name?: string | null
          delivery_proof_url?: string | null
          delivery_type?: string
          expense_notes?: string | null
          expense_rejection_reason?: string | null
          expense_status?: string | null
          expense_submitted_at?: string | null
          expense_submitted_by?: string | null
          expense_verified_at?: string | null
          expense_verified_by?: string | null
          id?: string
          manager_feedback?: string | null
          order_total_pkr?: number | null
          paid_amount_pkr?: number
          payment_confirmed_at?: string | null
          payment_confirmed_by?: string | null
          payment_proof_name?: string | null
          payment_proof_url?: string | null
          payment_rejection_reason?: string | null
          payment_stage?: string | null
          payment_status?: string | null
          payment_submitted_at?: string | null
          payment_verification?: string
          payment_verified_at?: string | null
          payment_verified_by?: string | null
          pricing_initial_payable_pkr?: number | null
          pricing_mechanism_name?: string | null
          pricing_mechanism_type?: string | null
          pricing_service_charge_pkr?: number | null
          pricing_shopping_bill_pkr?: number | null
          pricing_tier_label?: string | null
          ready_for_delivery_at?: string | null
          ready_for_delivery_by?: string | null
          refund_account_bank?: string | null
          refund_account_number?: string | null
          refund_account_title?: string | null
          refund_completed_at?: string | null
          refund_completed_by?: string | null
          refund_method?: string | null
          refund_notes?: string | null
          refund_proof_name?: string | null
          refund_proof_url?: string | null
          refund_reference?: string | null
          refund_status?: string
          shopping_expense_pkr?: number | null
          status?: string
          total_weight_kg?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      pricing_bundles: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          items_allowed: number
          name: string
          price: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          items_allowed: number
          name: string
          price: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          items_allowed?: number
          name?: string
          price?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      pricing_mechanisms: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          id: string
          is_active: boolean
          mechanism_type: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          mechanism_type: string
          name: string
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          mechanism_type?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string | null
          full_name: string
          id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          full_name: string
          id: string
          phone: string
        }
        Update: {
          created_at?: string | null
          email?: string | null
          full_name?: string
          id?: string
          phone?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string | null
          created_at: string
          device_label: string | null
          endpoint: string
          id: string
          last_seen_at: string
          p256dh: string | null
          platform: string
          revoked_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth?: string | null
          created_at?: string
          device_label?: string | null
          endpoint: string
          id?: string
          last_seen_at?: string
          p256dh?: string | null
          platform: string
          revoked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string | null
          created_at?: string
          device_label?: string | null
          endpoint?: string
          id?: string
          last_seen_at?: string
          p256dh?: string | null
          platform?: string
          revoked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rider_locations: {
        Row: {
          id: string
          latitude: number
          longitude: number
          rider_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          latitude: number
          longitude: number
          rider_id: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          latitude?: number
          longitude?: number
          rider_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      rider_reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_id: string
          id: string
          order_id: string
          rating: number
          rider_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          customer_id: string
          id?: string
          order_id: string
          rating: number
          rider_id: string
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          order_id?: string
          rating?: number
          rider_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rider_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          created_at: string | null
          id: string
          permission_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          permission_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string | null
          id?: string
          permission_id?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
        ]
      }
      site_events: {
        Row: {
          campaign: string | null
          content: string | null
          country: string | null
          created_at: string
          detail: string | null
          device: string
          event_type: string
          id: number
          is_ad: boolean
          path: string
          placement: string | null
          platform: string
          referrer_host: string | null
          source: string
          value_ms: number | null
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          campaign?: string | null
          content?: string | null
          country?: string | null
          created_at?: string
          detail?: string | null
          device?: string
          event_type: string
          id?: never
          is_ad?: boolean
          path: string
          placement?: string | null
          platform?: string
          referrer_host?: string | null
          source?: string
          value_ms?: number | null
          visit_id: string
        }
        Update: {
          campaign?: string | null
          content?: string | null
          country?: string | null
          created_at?: string
          detail?: string | null
          device?: string
          event_type?: string
          id?: never
          is_ad?: boolean
          path?: string
          placement?: string | null
          platform?: string
          referrer_host?: string | null
          source?: string
          value_ms?: number | null
          visit_id?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_details: {
        Row: {
          alternative_contact: string | null
          cnic_number: string | null
          created_at: string | null
          id: string
          id_card_name: string | null
          id_card_url: string | null
          permanent_address: string | null
          updated_at: string | null
          user_id: string
          utility_bill_name: string | null
          utility_bill_url: string | null
        }
        ComputedFields: never
        Insert: {
          alternative_contact?: string | null
          cnic_number?: string | null
          created_at?: string | null
          id?: string
          id_card_name?: string | null
          id_card_url?: string | null
          permanent_address?: string | null
          updated_at?: string | null
          user_id: string
          utility_bill_name?: string | null
          utility_bill_url?: string | null
        }
        Update: {
          alternative_contact?: string | null
          cnic_number?: string | null
          created_at?: string | null
          id?: string
          id_card_name?: string | null
          id_card_url?: string | null
          permanent_address?: string | null
          updated_at?: string | null
          user_id?: string
          utility_bill_name?: string | null
          utility_bill_url?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_contacts: {
        Row: {
          created_at: string
          last_inbound_at: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_inbound_at?: string
          phone: string
        }
        Update: {
          created_at?: string
          last_inbound_at?: string
          phone?: string
        }
        Relationships: []
      }
      whatsapp_conversations: {
        Row: {
          created_at: string
          customer_user_id: string | null
          display_name: string | null
          id: string
          last_inbound_at: string | null
          last_message_at: string
          last_message_preview: string | null
          phone: string
          unread_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_user_id?: string | null
          display_name?: string | null
          id?: string
          last_inbound_at?: string | null
          last_message_at?: string
          last_message_preview?: string | null
          phone: string
          unread_count?: number
        }
        Update: {
          created_at?: string
          customer_user_id?: string | null
          display_name?: string | null
          id?: string
          last_inbound_at?: string | null
          last_message_at?: string
          last_message_preview?: string | null
          phone?: string
          unread_count?: number
        }
        Relationships: []
      }
      whatsapp_events: {
        Row: {
          attempts: number
          created_at: string
          customer_id: string | null
          event_id: string
          event_type: string
          last_error: string | null
          message_id: string | null
          next_attempt_at: string | null
          order_id: string | null
          send_status: string
          template_name: string | null
          template_params: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          customer_id?: string | null
          event_id: string
          event_type: string
          last_error?: string | null
          message_id?: string | null
          next_attempt_at?: string | null
          order_id?: string | null
          send_status?: string
          template_name?: string | null
          template_params?: Json | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          customer_id?: string | null
          event_id?: string
          event_type?: string
          last_error?: string | null
          message_id?: string | null
          next_attempt_at?: string | null
          order_id?: string | null
          send_status?: string
          template_name?: string | null
          template_params?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_events_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          body: string | null
          conversation_id: string
          created_at: string
          direction: string
          error: string | null
          id: string
          media_filename: string | null
          media_id: string | null
          media_mime: string | null
          msg_type: string
          sent_by: string | null
          status: string
          status_updated_at: string | null
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          conversation_id: string
          created_at?: string
          direction: string
          error?: string | null
          id?: string
          media_filename?: string | null
          media_id?: string | null
          media_mime?: string | null
          msg_type?: string
          sent_by?: string | null
          status?: string
          status_updated_at?: string | null
          wa_message_id?: string | null
        }
        Update: {
          body?: string | null
          conversation_id?: string
          created_at?: string
          direction?: string
          error?: string | null
          id?: string
          media_filename?: string | null
          media_id?: string | null
          media_mime?: string | null
          msg_type?: string
          sent_by?: string | null
          status?: string
          status_updated_at?: string | null
          wa_message_id?: string | null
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_delete_order: { Args: { p_order_id: string }; Returns: undefined }
      admin_override_advance: {
        Args: { p_order_id: string; p_percent: number; p_reason: string }
        Returns: undefined
      }
      admin_override_delivery: {
        Args: { p_order_id: string; p_reason: string }
        Returns: undefined
      }
      admin_save_user_details: {
        Args: {
          p_address: string
          p_alternative: string
          p_bill_name: string
          p_bill_url: string
          p_cnic: string
          p_full_name: string
          p_id_name: string
          p_id_url: string
          p_phone: string
          p_user_id: string
        }
        Returns: undefined
      }
      advance_for_amount: {
        Args: { p_amount: number; p_tiers: Json }
        Returns: Json
      }
      assign_admin_created_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: undefined
      }
      calculate_advance: { Args: { p_amount: number }; Returns: Json }
      calculate_order_pricing: {
        Args: { p_item_count: number; p_shopping_bill_pkr: number }
        Returns: Json
      }
      can_read_legacy_pickup_proof: {
        Args: { p_path: string }
        Returns: boolean
      }
      can_read_order_attachment: { Args: { p_path: string }; Returns: boolean }
      check_signup_contact: {
        Args: { p_email: string; p_phone: string }
        Returns: Json
      }
      claim_settlement_whatsapp: {
        Args: { p_order: string }
        Returns: {
          attempts: number
          created_at: string
          customer_id: string | null
          event_id: string
          event_type: string
          last_error: string | null
          message_id: string | null
          next_attempt_at: string | null
          order_id: string | null
          send_status: string
          template_name: string | null
          template_params: Json | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "whatsapp_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      derive_payment_stage: {
        Args: {
          o: Omit<
            Database["public"]["Tables"]["orders"]["Row"],
            Database["public"]["Tables"]["orders"]["ComputedFields"]
          >
        }
        Returns: string
      }
      get_customer_ids_for_rider_orders: {
        Args: { _rider_id: string }
        Returns: string[]
      }
      get_public_advance_payment_settings: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_rider_ids_for_user_orders: {
        Args: { _user_id: string }
        Returns: string[]
      }
      get_rider_ratings: {
        Args: { p_rider_ids: string[] }
        Returns: {
          avg_rating: number
          review_count: number
          rider_id: string
        }[]
      }
      get_site_insights: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      log_order_draft: {
        Args: {
          p_address_entered?: boolean
          p_campaign?: string
          p_delivery_from_city?: string
          p_delivery_type?: string
          p_device?: string
          p_draft_id: string
          p_events?: Json
          p_is_ad?: boolean
          p_items: Json
          p_order_id?: string
          p_platform?: string
          p_shopping_bill_pkr: number
          p_source?: string
          p_step: number
        }
        Returns: undefined
      }
      manager_cancel_order: { Args: { p_order_id: string }; Returns: undefined }
      mark_ready_for_delivery: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      normalize_profile_phone: { Args: { raw: string }; Returns: string }
      order_settlement_total: {
        Args: { p_bundle: number; p_delivery: number; p_goods: number }
        Returns: number
      }
      place_order_with_pricing: {
        Args: {
          p_delivery_address: string
          p_delivery_from_city: string
          p_delivery_latitude: number
          p_delivery_longitude: number
          p_delivery_type: string
          p_items: Json
        }
        Returns: {
          additional_charges: number | null
          advance_override_at: string | null
          advance_override_by: string | null
          advance_override_percent: number | null
          advance_override_reason: string | null
          advance_percent: number | null
          advance_required_pkr: number | null
          advance_tier_label: string | null
          agreed_amount_pkr: number | null
          charges_description: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string | null
          customer_balance_pkr: number | null
          customer_submitted_amount_pkr: number
          delivered_at: string | null
          delivery_address: string
          delivery_charges: number
          delivery_charges_set_at: string | null
          delivery_charges_set_by: string | null
          delivery_from_city: string | null
          delivery_latitude: number | null
          delivery_longitude: number | null
          delivery_override_at: string | null
          delivery_override_by: string | null
          delivery_override_reason: string | null
          delivery_payment_confirmed_at: string | null
          delivery_payment_confirmed_by: string | null
          delivery_payment_proof_name: string | null
          delivery_payment_proof_url: string | null
          delivery_payment_status: string
          delivery_payment_submitted_at: string | null
          delivery_proof_name: string | null
          delivery_proof_url: string | null
          delivery_type: string
          expense_notes: string | null
          expense_rejection_reason: string | null
          expense_status: string | null
          expense_submitted_at: string | null
          expense_submitted_by: string | null
          expense_verified_at: string | null
          expense_verified_by: string | null
          id: string
          manager_feedback: string | null
          order_total_pkr: number | null
          paid_amount_pkr: number
          payment_confirmed_at: string | null
          payment_confirmed_by: string | null
          payment_proof_name: string | null
          payment_proof_url: string | null
          payment_rejection_reason: string | null
          payment_stage: string | null
          payment_status: string | null
          payment_submitted_at: string | null
          payment_verification: string
          payment_verified_at: string | null
          payment_verified_by: string | null
          pricing_initial_payable_pkr: number | null
          pricing_mechanism_name: string | null
          pricing_mechanism_type: string | null
          pricing_service_charge_pkr: number | null
          pricing_shopping_bill_pkr: number | null
          pricing_tier_label: string | null
          ready_for_delivery_at: string | null
          ready_for_delivery_by: string | null
          refund_account_bank: string | null
          refund_account_number: string | null
          refund_account_title: string | null
          refund_completed_at: string | null
          refund_completed_by: string | null
          refund_method: string | null
          refund_notes: string | null
          refund_proof_name: string | null
          refund_proof_url: string | null
          refund_reference: string | null
          refund_status: string
          shopping_expense_pkr: number | null
          status: string
          total_weight_kg: number | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pricing_item_line_total: { Args: { p_item_data: Json }; Returns: number }
      queue_review_whatsapp: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      queue_settlement_whatsapp: {
        Args: {
          p_key: string
          p_order: string
          p_params: Json
          p_template: string
        }
        Returns: undefined
      }
      record_site_event: {
        Args: {
          p_campaign?: string
          p_content?: string
          p_country?: string
          p_detail?: string
          p_device?: string
          p_event_type: string
          p_is_ad?: boolean
          p_path: string
          p_placement?: string
          p_platform?: string
          p_referrer_host?: string
          p_source?: string
          p_value_ms?: number
          p_visit_id: string
        }
        Returns: undefined
      }
      reopen_shopping_expense: {
        Args: { p_order_id: string; p_reason?: string }
        Returns: undefined
      }
      review_order_item: {
        Args: {
          p_feedback: string
          p_item_id: string
          p_manager_price: number
          p_status: string
        }
        Returns: undefined
      }
      rider_assigned_to_order: {
        Args: { _order_id: string; _rider_id: string }
        Returns: boolean
      }
      save_refund_account: {
        Args: {
          p_bank: string
          p_number: string
          p_order_id: string
          p_title: string
        }
        Returns: undefined
      }
      submit_customer_payment: {
        Args: {
          p_amount: number
          p_file_name: string
          p_file_path: string
          p_method?: string
          p_order_id: string
          p_reference?: string
        }
        Returns: undefined
      }
      submit_item_pickup: {
        Args: {
          p_amount: number
          p_item_id: string
          p_not_available?: boolean
          p_proofs: Json
          p_reason?: string
        }
        Returns: boolean
      }
      submit_item_purchase: {
        Args: {
          p_amount: number
          p_item_id: string
          p_pickup_name: string
          p_pickup_path: string
          p_receipt_name: string
          p_receipt_path: string
        }
        Returns: boolean
      }
      submit_rider_review: {
        Args: { p_comment: string; p_order_id: string; p_rating: number }
        Returns: undefined
      }
      submit_shopping_expense: {
        Args: { p_amount: number; p_notes?: string; p_order_id: string }
        Returns: undefined
      }
      switch_pricing_mechanism: {
        Args: { p_mechanism_type: string }
        Returns: {
          config: NonNullable<Json>
          created_at: string
          id: string
          is_active: boolean
          mechanism_type: string
          name: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "pricing_mechanisms"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_advance_payment_settings: {
        Args: { p_enabled: boolean; p_tiers: Json }
        Returns: {
          enabled: boolean
          id: boolean
          tiers: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "advance_payment_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_order_status: {
        Args: { p_new_status: string; p_order_id: string }
        Returns: undefined
      }
      update_pricing_mechanism: {
        Args: { p_config: Json; p_mechanism_type: string; p_name: string }
        Returns: {
          config: NonNullable<Json>
          created_at: string
          id: string
          is_active: boolean
          mechanism_type: string
          name: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "pricing_mechanisms"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_refund_status: {
        Args: {
          p_method?: string
          p_notes?: string
          p_order_id: string
          p_proof_name?: string
          p_proof_url?: string
          p_reference?: string
          p_status: string
        }
        Returns: undefined
      }
      user_owns_order: {
        Args: { _order_id: string; _user_id: string }
        Returns: boolean
      }
      validate_advance_tiers: { Args: { p_tiers: Json }; Returns: undefined }
      validate_pricing_configuration: {
        Args: { p_config: Json; p_mechanism_type: string }
        Returns: undefined
      }
      verify_order_payment: {
        Args: {
          p_approved: boolean
          p_order_id: string
          p_paid_amount: number
          p_reason: string
        }
        Returns: undefined
      }
      verify_shopping_expense: {
        Args: { p_approved: boolean; p_order_id: string; p_reason?: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user" | "rider" | "customer" | "manager"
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
      app_role: ["admin", "user", "rider", "customer", "manager"],
    },
  },
} as const
