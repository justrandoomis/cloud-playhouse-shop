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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      banners: {
        Row: {
          coupon_code: string | null
          created_at: string
          id: string
          image_url: string
          is_active: boolean
          link_product_id: string | null
          link_type: string | null
          link_url: string | null
          sort_order: number
          subtitle: string | null
          title: string
          updated_at: string
        }
        Insert: {
          coupon_code?: string | null
          created_at?: string
          id?: string
          image_url: string
          is_active?: boolean
          link_product_id?: string | null
          link_type?: string | null
          link_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          coupon_code?: string | null
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          link_product_id?: string | null
          link_type?: string | null
          link_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      bundles: {
        Row: {
          bundle_price: number
          created_at: string
          id: string
          image_url: string
          is_active: boolean
          product_ids: string[]
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          bundle_price?: number
          created_at?: string
          id?: string
          image_url: string
          is_active?: boolean
          product_ids?: string[]
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          bundle_price?: number
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          product_ids?: string[]
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          name: string
          name_en: string | null
          name_ku: string | null
          sort_order: number | null
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          name: string
          name_en?: string | null
          name_ku?: string | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          name?: string
          name_en?: string | null
          name_ku?: string | null
          sort_order?: number | null
        }
        Relationships: []
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          discount: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number | null
          min_order: number | null
          type: string
          updated_at: string
          used_count: number
        }
        Insert: {
          code: string
          created_at?: string
          discount: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          min_order?: number | null
          type?: string
          updated_at?: string
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          min_order?: number | null
          type?: string
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          phone: string
          province: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          phone: string
          province?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          province?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      delivery_prices: {
        Row: {
          created_at: string
          id: string
          is_exception: boolean | null
          price: number
          province: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_exception?: boolean | null
          price?: number
          province: string
        }
        Update: {
          created_at?: string
          id?: string
          is_exception?: boolean | null
          price?: number
          province?: string
        }
        Relationships: []
      }
      delivery_tiers: {
        Row: {
          created_at: string
          delivery_price: number
          id: string
          min_order_value: number
        }
        Insert: {
          created_at?: string
          delivery_price?: number
          id?: string
          min_order_value?: number
        }
        Update: {
          created_at?: string
          delivery_price?: number
          id?: string
          min_order_value?: number
        }
        Relationships: []
      }
      discount_tiers: {
        Row: {
          created_at: string
          discount_fixed: number
          discount_percentage: number
          id: string
          is_active: boolean
          min_order_value: number
        }
        Insert: {
          created_at?: string
          discount_fixed?: number
          discount_percentage?: number
          id?: string
          is_active?: boolean
          min_order_value?: number
        }
        Update: {
          created_at?: string
          discount_fixed?: number
          discount_percentage?: number
          id?: string
          is_active?: boolean
          min_order_value?: number
        }
        Relationships: []
      }
      global_chat_messages: {
        Row: {
          avatar_url: string | null
          created_at: string
          edited_at: string | null
          id: string
          is_pinned: boolean
          media_type: string | null
          media_url: string | null
          message: string | null
          user_id: string
          user_name: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          edited_at?: string | null
          id?: string
          is_pinned?: boolean
          media_type?: string | null
          media_url?: string | null
          message?: string | null
          user_id: string
          user_name?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          edited_at?: string | null
          id?: string
          is_pinned?: boolean
          media_type?: string | null
          media_url?: string | null
          message?: string | null
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      instagram_follows: {
        Row: {
          confirmed_at: string
          id: string
          user_id: string
        }
        Insert: {
          confirmed_at?: string
          id?: string
          user_id: string
        }
        Update: {
          confirmed_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      manual_invoices: {
        Row: {
          created_at: string
          customer_address: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          discount: number
          id: string
          invoice_number: string
          items: Json
          notes: string | null
          subtotal: number
          total: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_address?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          discount?: number
          id?: string
          invoice_number: string
          items?: Json
          notes?: string | null
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_address?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          discount?: number
          id?: string
          invoice_number?: string
          items?: Json
          notes?: string | null
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "manual_invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      music_tracks: {
        Row: {
          created_at: string
          file_url: string
          id: string
          is_active: boolean | null
          sort_order: number | null
          title: string
        }
        Insert: {
          created_at?: string
          file_url: string
          id?: string
          is_active?: boolean | null
          sort_order?: number | null
          title: string
        }
        Update: {
          created_at?: string
          file_url?: string
          id?: string
          is_active?: boolean | null
          sort_order?: number | null
          title?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_read?: boolean
          message: string
          title: string
          type?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string
          customer_address: string
          customer_name: string
          customer_phone: string
          delivery_price: number
          extra_costs: Json
          id: string
          items: Json
          notes: string | null
          order_number: string
          province: string
          status: string
          total_cost: number
          total_price: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          customer_address: string
          customer_name: string
          customer_phone: string
          delivery_price?: number
          extra_costs?: Json
          id?: string
          items: Json
          notes?: string | null
          order_number: string
          province: string
          status?: string
          total_cost: number
          total_price: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          customer_address?: string
          customer_name?: string
          customer_phone?: string
          delivery_price?: number
          extra_costs?: Json
          id?: string
          items?: Json
          notes?: string | null
          order_number?: string
          province?: string
          status?: string
          total_cost?: number
          total_price?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      period_expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          expense_date: string
          id: string
          updated_at: string
        }
        Insert: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      preorders: {
        Row: {
          admin_notes: string | null
          created_at: string
          customer_address: string
          customer_name: string
          customer_phone: string
          delivery_price: number
          id: string
          notes: string | null
          order_number: string
          product_id: string
          product_snapshot: Json
          province: string
          quantity: number
          status: string
          total_price: number
          unit_price: number
          updated_at: string
          user_id: string
          variant_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          customer_address: string
          customer_name: string
          customer_phone: string
          delivery_price?: number
          id?: string
          notes?: string | null
          order_number: string
          product_id: string
          product_snapshot?: Json
          province: string
          quantity?: number
          status?: string
          total_price?: number
          unit_price?: number
          updated_at?: string
          user_id: string
          variant_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          customer_address?: string
          customer_name?: string
          customer_phone?: string
          delivery_price?: number
          id?: string
          notes?: string | null
          order_number?: string
          product_id?: string
          product_snapshot?: Json
          province?: string
          quantity?: number
          status?: string
          total_price?: number
          unit_price?: number
          updated_at?: string
          user_id?: string
          variant_id?: string | null
        }
        Relationships: []
      }
      product_reviews: {
        Row: {
          admin_note: string | null
          content: string
          created_at: string
          id: string
          images: Json | null
          order_id: string
          product_id: string
          rating: number
          reward_claimed: boolean | null
          reward_type: string | null
          status: string
          updated_at: string
          user_id: string
          video_url: string | null
        }
        Insert: {
          admin_note?: string | null
          content: string
          created_at?: string
          id?: string
          images?: Json | null
          order_id: string
          product_id: string
          rating: number
          reward_claimed?: boolean | null
          reward_type?: string | null
          status?: string
          updated_at?: string
          user_id: string
          video_url?: string | null
        }
        Update: {
          admin_note?: string | null
          content?: string
          created_at?: string
          id?: string
          images?: Json | null
          order_id?: string
          product_id?: string
          rating?: number
          reward_claimed?: boolean | null
          reward_type?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_public"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          barcode: string | null
          category: string
          cost: number
          created_at: string
          deal_type: string | null
          description: string | null
          description_en: string | null
          description_ku: string | null
          id: string
          image: string | null
          images: Json | null
          is_hidden: boolean
          name: string
          name_en: string | null
          name_ku: string | null
          preorder_enabled: boolean
          price: number
          shelf_code: string | null
          stock: number | null
          updated_at: string
          variants: Json | null
          video_url: string | null
        }
        Insert: {
          barcode?: string | null
          category: string
          cost: number
          created_at?: string
          deal_type?: string | null
          description?: string | null
          description_en?: string | null
          description_ku?: string | null
          id?: string
          image?: string | null
          images?: Json | null
          is_hidden?: boolean
          name: string
          name_en?: string | null
          name_ku?: string | null
          preorder_enabled?: boolean
          price: number
          shelf_code?: string | null
          stock?: number | null
          updated_at?: string
          variants?: Json | null
          video_url?: string | null
        }
        Update: {
          barcode?: string | null
          category?: string
          cost?: number
          created_at?: string
          deal_type?: string | null
          description?: string | null
          description_en?: string | null
          description_ku?: string | null
          id?: string
          image?: string | null
          images?: Json | null
          is_hidden?: boolean
          name?: string
          name_en?: string | null
          name_ku?: string | null
          preorder_enabled?: boolean
          price?: number
          shelf_code?: string | null
          stock?: number | null
          updated_at?: string
          variants?: Json | null
          video_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          created_at: string
          discount_percentage: number
          ends_at: string | null
          id: string
          is_active: boolean
          name: string
          ribbon_color: string | null
          ribbon_text: string | null
          scope_type: string
          scope_values: string[] | null
          starts_at: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          discount_percentage?: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          name: string
          ribbon_color?: string | null
          ribbon_text?: string | null
          scope_type?: string
          scope_values?: string[] | null
          starts_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          discount_percentage?: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          name?: string
          ribbon_color?: string | null
          ribbon_text?: string | null
          scope_type?: string
          scope_values?: string[] | null
          starts_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      purchase_items: {
        Row: {
          created_at: string
          id: string
          product_id: string | null
          product_name: string
          purchase_id: string
          quantity: number
          total_cost: number
          unit_cost: number
        }
        Insert: {
          created_at?: string
          id?: string
          product_id?: string | null
          product_name: string
          purchase_id: string
          quantity?: number
          total_cost?: number
          unit_cost?: number
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string | null
          product_name?: string
          purchase_id?: string
          quantity?: number
          total_cost?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_items_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          purchase_date: string
          supplier_name: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          purchase_date?: string
          supplier_name: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          purchase_date?: string
          supplier_name?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      reels_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          likes_count: number
          parent_id: string | null
          product_id: string
          updated_at: string
          user_id: string | null
          user_name: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          likes_count?: number
          parent_id?: string | null
          product_id: string
          updated_at?: string
          user_id?: string | null
          user_name?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          likes_count?: number
          parent_id?: string | null
          product_id?: string
          updated_at?: string
          user_id?: string | null
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "reels_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      reels_likes: {
        Row: {
          comment_id: string | null
          created_at: string
          id: string
          product_id: string | null
          user_id: string
        }
        Insert: {
          comment_id?: string | null
          created_at?: string
          id?: string
          product_id?: string | null
          user_id: string
        }
        Update: {
          comment_id?: string | null
          created_at?: string
          id?: string
          product_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "reels_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      review_rewards: {
        Row: {
          created_at: string
          description: string | null
          description_ar: string | null
          discount_fixed: number | null
          discount_percentage: number | null
          gift_product_id: string | null
          id: string
          is_active: boolean | null
          reward_key: string
          reward_type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          description_ar?: string | null
          discount_fixed?: number | null
          discount_percentage?: number | null
          gift_product_id?: string | null
          id?: string
          is_active?: boolean | null
          reward_key: string
          reward_type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          description_ar?: string | null
          discount_fixed?: number | null
          discount_percentage?: number | null
          gift_product_id?: string | null
          id?: string
          is_active?: boolean | null
          reward_key?: string
          reward_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_rewards_gift_product_id_fkey"
            columns: ["gift_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_rewards_gift_product_id_fkey"
            columns: ["gift_product_id"]
            isOneToOne: false
            referencedRelation: "products_public"
            referencedColumns: ["id"]
          },
        ]
      }
      special_orders: {
        Row: {
          advance_payment: number
          created_at: string
          customer_id: string | null
          customer_name: string
          customer_phone: string
          description: string | null
          estimated_value: number
          expected_delivery_date: string | null
          id: string
          notes: string | null
          order_date: string
          order_number: string
          reference_link: string | null
          status: string
          updated_at: string
        }
        Insert: {
          advance_payment?: number
          created_at?: string
          customer_id?: string | null
          customer_name: string
          customer_phone: string
          description?: string | null
          estimated_value?: number
          expected_delivery_date?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          order_number: string
          reference_link?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          advance_payment?: number
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string
          description?: string | null
          estimated_value?: number
          expected_delivery_date?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          order_number?: string
          reference_link?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "special_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          is_from_admin: boolean
          is_read: boolean
          message: string
          user_id: string | null
          user_name: string | null
          user_phone: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_from_admin?: boolean
          is_read?: boolean
          message: string
          user_id?: string | null
          user_name?: string | null
          user_phone?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_from_admin?: boolean
          is_read?: boolean
          message?: string
          user_id?: string | null
          user_name?: string | null
          user_phone?: string | null
        }
        Relationships: []
      }
      user_addresses: {
        Row: {
          created_at: string
          full_address: string | null
          id: string
          is_default: boolean | null
          name: string
          nearest_landmark: string | null
          phone: string
          province: string
          user_id: string
        }
        Insert: {
          created_at?: string
          full_address?: string | null
          id?: string
          is_default?: boolean | null
          name: string
          nearest_landmark?: string | null
          phone: string
          province: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_address?: string | null
          id?: string
          is_default?: boolean | null
          name?: string
          nearest_landmark?: string | null
          phone?: string
          province?: string
          user_id?: string
        }
        Relationships: []
      }
      user_reward_claims: {
        Row: {
          coupon_code: string | null
          created_at: string
          gift_product_id: string | null
          id: string
          is_used: boolean | null
          review_id: string
          reward_id: string
          user_id: string
        }
        Insert: {
          coupon_code?: string | null
          created_at?: string
          gift_product_id?: string | null
          id?: string
          is_used?: boolean | null
          review_id: string
          reward_id: string
          user_id: string
        }
        Update: {
          coupon_code?: string | null
          created_at?: string
          gift_product_id?: string | null
          id?: string
          is_used?: boolean | null
          review_id?: string
          reward_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_reward_claims_gift_product_id_fkey"
            columns: ["gift_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_reward_claims_gift_product_id_fkey"
            columns: ["gift_product_id"]
            isOneToOne: false
            referencedRelation: "products_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_reward_claims_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: true
            referencedRelation: "product_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_reward_claims_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "review_rewards"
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
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
      products_public: {
        Row: {
          barcode: string | null
          category: string | null
          created_at: string | null
          deal_type: string | null
          description: string | null
          description_en: string | null
          description_ku: string | null
          id: string | null
          image: string | null
          images: Json | null
          name: string | null
          name_en: string | null
          name_ku: string | null
          preorder_enabled: boolean | null
          price: number | null
          stock: number | null
          updated_at: string | null
          variants: Json | null
          video_url: string | null
        }
        Insert: {
          barcode?: string | null
          category?: string | null
          created_at?: string | null
          deal_type?: string | null
          description?: string | null
          description_en?: string | null
          description_ku?: string | null
          id?: string | null
          image?: string | null
          images?: Json | null
          name?: string | null
          name_en?: string | null
          name_ku?: string | null
          preorder_enabled?: boolean | null
          price?: number | null
          stock?: number | null
          updated_at?: string | null
          variants?: Json | null
          video_url?: string | null
        }
        Update: {
          barcode?: string | null
          category?: string | null
          created_at?: string | null
          deal_type?: string | null
          description?: string | null
          description_en?: string | null
          description_ku?: string | null
          id?: string | null
          image?: string | null
          images?: Json | null
          name?: string | null
          name_en?: string | null
          name_ku?: string | null
          preorder_enabled?: boolean | null
          price?: number | null
          stock?: number | null
          updated_at?: string | null
          variants?: Json | null
          video_url?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      cancel_user_order: {
        Args: { p_order_number: string }
        Returns: undefined
      }
      cancel_user_preorder: {
        Args: { p_order_number: string }
        Returns: undefined
      }
      create_preorder: {
        Args: {
          p_customer_address: string
          p_customer_name: string
          p_customer_phone: string
          p_notes: string
          p_product_id: string
          p_province: string
          p_quantity: number
          p_variant_id: string
        }
        Returns: {
          order_number: string
          total_price: number
        }[]
      }
      deduct_stock: {
        Args: {
          p_product_id: string
          p_quantity: number
          p_variant_id?: string
        }
        Returns: undefined
      }
      generate_invoice_number: { Args: never; Returns: string }
      generate_preorder_number: { Args: never; Returns: string }
      generate_special_order_number: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_coupon_usage: {
        Args: { coupon_code: string }
        Returns: undefined
      }
      restore_stock: {
        Args: {
          p_product_id: string
          p_quantity: number
          p_variant_id?: string
        }
        Returns: undefined
      }
      validate_coupon: {
        Args: { p_code: string; p_total: number }
        Returns: {
          code: string
          discount: number
          is_valid: boolean
          message: string
          type: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
