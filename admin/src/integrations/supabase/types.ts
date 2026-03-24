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
      driving_lessons: {
        Row: {
          id: string
          customer_id: string
          lesson_date: string
          lesson_time: string
          duration_minutes: number
          instructor_name: string | null
          lesson_type: Database["public"]["Enums"]["lesson_type"]
          status: Database["public"]["Enums"]["lesson_status"]
          notes: string | null
          created_by: string | null
          created_at: string | null
        }
        Insert: {
          id?: string
          customer_id: string
          lesson_date: string
          lesson_time: string
          duration_minutes?: number
          instructor_name?: string | null
          lesson_type?: Database["public"]["Enums"]["lesson_type"]
          status?: Database["public"]["Enums"]["lesson_status"]
          notes?: string | null
          created_by?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string
          customer_id?: string
          lesson_date?: string
          lesson_time?: string
          duration_minutes?: number
          instructor_name?: string | null
          lesson_type?: Database["public"]["Enums"]["lesson_type"]
          status?: Database["public"]["Enums"]["lesson_status"]
          notes?: string | null
          created_by?: string | null
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "driving_lessons_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_logs: {
        Row: {
          id: string
          lesson_id: string | null
          customer_id: string | null
          phone_number: string
          message: string
          status: string
          provider_response: string | null
          sent_at: string | null
          created_by: string | null
          created_at: string | null
        }
        Insert: {
          id?: string
          lesson_id?: string | null
          customer_id?: string | null
          phone_number: string
          message: string
          status?: string
          provider_response?: string | null
          sent_at?: string | null
          created_by?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string
          lesson_id?: string | null
          customer_id?: string | null
          phone_number?: string
          message?: string
          status?: string
          provider_response?: string | null
          sent_at?: string | null
          created_by?: string | null
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sms_logs_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "driving_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sms_logs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_settings: {
        Row: {
          id: string
          usercode: string
          password: string
          msgheader: string
          message_template: string
          is_active: boolean | null
          updated_by: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          usercode: string
          password: string
          msgheader: string
          message_template?: string
          is_active?: boolean | null
          updated_by?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          usercode?: string
          password?: string
          msgheader?: string
          message_template?: string
          is_active?: boolean | null
          updated_by?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      customer_payments: {
        Row: {
          amount: number
          created_at: string | null
          created_by: string | null
          customer_id: string
          id: string
          notes: string | null
          payment_date: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          created_by?: string | null
          customer_id: string
          id?: string
          notes?: string | null
          payment_date?: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          created_by?: string | null
          customer_id?: string
          id?: string
          notes?: string | null
          payment_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          additional_document: string | null
          additional_notes: string | null
          address: string | null
          advance_payment: number
          completed_lessons: number
          created_at: string | null
          created_by: string | null
          full_name: string
          id: string
          is_active: boolean | null
          license_type: string
          nationality: string
          passport_number: string | null
          password_hash: string | null
          phone_number: string
          registration_date: string
          remaining_balance: number | null
          total_lessons: number
          total_price: number
          updated_at: string | null
          username: string | null
        }
        Insert: {
          additional_document?: string | null
          additional_notes?: string | null
          address?: string | null
          advance_payment?: number
          completed_lessons?: number
          created_at?: string | null
          created_by?: string | null
          full_name: string
          id?: string
          is_active?: boolean | null
          license_type: string
          nationality: string
          passport_number?: string | null
          password_hash?: string | null
          phone_number: string
          registration_date?: string
          remaining_balance?: number | null
          total_lessons?: number
          total_price: number
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          additional_document?: string | null
          additional_notes?: string | null
          address?: string | null
          advance_payment?: number
          completed_lessons?: number
          created_at?: string | null
          created_by?: string | null
          full_name?: string
          id?: string
          is_active?: boolean | null
          license_type?: string
          nationality?: string
          passport_number?: string | null
          password_hash?: string | null
          phone_number?: string
          registration_date?: string
          remaining_balance?: number | null
          total_lessons?: number
          total_price?: number
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      instructors: {
        Row: {
          id: string
          full_name: string
          phone_number: string | null
          email: string | null
          is_active: boolean
          created_at: string | null
        }
        Insert: {
          id?: string
          full_name: string
          phone_number?: string | null
          email?: string | null
          is_active?: boolean
          created_at?: string | null
        }
        Update: {
          id?: string
          full_name?: string
          phone_number?: string | null
          email?: string | null
          is_active?: boolean
          created_at?: string | null
        }
        Relationships: []
      }
      installments: {
        Row: {
          id: string
          payment_plan_id: string
          customer_id: string
          amount: number
          due_date: string
          paid_date: string | null
          is_paid: boolean
          created_at: string | null
        }
        Insert: {
          id?: string
          payment_plan_id: string
          customer_id: string
          amount: number
          due_date: string
          paid_date?: string | null
          is_paid?: boolean
          created_at?: string | null
        }
        Update: {
          id?: string
          payment_plan_id?: string
          customer_id?: string
          amount?: number
          due_date?: string
          paid_date?: string | null
          is_paid?: boolean
          created_at?: string | null
        }
        Relationships: []
      }
      payment_plans: {
        Row: {
          id: string
          customer_id: string
          total_amount: number
          installment_count: number
          paid_count: number
          created_at: string | null
        }
        Insert: {
          id?: string
          customer_id: string
          total_amount: number
          installment_count: number
          paid_count?: number
          created_at?: string | null
        }
        Update: {
          id?: string
          customer_id?: string
          total_amount?: number
          installment_count?: number
          paid_count?: number
          created_at?: string | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          category: string | null
          created_at: string | null
          created_by: string | null
          description: string
          id: string
          transaction_date: string
          type: string
        }
        Insert: {
          amount: number
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description: string
          id?: string
          transaction_date?: string
          type: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string
          id?: string
          transaction_date?: string
          type?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      lesson_status: "scheduled" | "completed" | "cancelled" | "no_show"
      lesson_type: "practical" | "theory"
      license_type: "araba" | "kamyon" | "otobus" | "motor" | "ceviri" | "diger"
      user_role: "admin" | "staff" | "instructor" | "patron"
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
  public: {
    Enums: {
      lesson_status: ["scheduled", "completed", "cancelled"],
      lesson_type: ["practical", "theory"],
      license_type: ["araba", "kamyon", "otobus", "motor", "ceviri","diger"],
      user_role: ["mudur", "patron", "calisan"],
    },
  },
} as const
