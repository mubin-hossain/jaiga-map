export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          display_name: string | null
          avatar_url: string | null
          bio: string | null
          trust_score: number
          is_verified: boolean
          is_moderator: boolean
          is_banned: boolean
          signal_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          display_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          trust_score?: number
          is_verified?: boolean
          is_moderator?: boolean
          is_banned?: boolean
          signal_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          display_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          trust_score?: number
          is_verified?: boolean
          is_moderator?: boolean
          is_banned?: boolean
          signal_count?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      signals: {
        Row: {
          id: string
          user_id: string | null
          cluster_id: string | null
          category: Database['public']['Enums']['signal_category']
          intensity: number
          description: string | null
          location: string
          location_label: string | null
          status: Database['public']['Enums']['signal_status']
          trust_weight: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          cluster_id?: string | null
          category: Database['public']['Enums']['signal_category']
          intensity: number
          description?: string | null
          location: string
          location_label?: string | null
          status?: Database['public']['Enums']['signal_status']
          trust_weight?: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          cluster_id?: string | null
          category?: Database['public']['Enums']['signal_category']
          intensity?: number
          description?: string | null
          location?: string
          location_label?: string | null
          status?: Database['public']['Enums']['signal_status']
          trust_weight?: number
          created_at?: string
        }
        Relationships: []
      }
      clusters: {
        Row: {
          id: string
          area_id: string | null
          center: string
          boundary: string | null
          safety_score: number | null
          safety_level: Database['public']['Enums']['safety_level']
          signal_count: number
          contributor_count: number
          dominant_category: Database['public']['Enums']['signal_category'] | null
          last_signal_at: string | null
          computed_at: string
          created_at: string
          consensus_weight: number
          confidence_level: 'very_low' | 'low' | 'medium' | 'high' | 'very_high'
        }
        Insert: {
          id?: string
          area_id?: string | null
          center: string
          boundary?: string | null
          safety_score?: number | null
          safety_level?: Database['public']['Enums']['safety_level']
          signal_count?: number
          contributor_count?: number
          dominant_category?: Database['public']['Enums']['signal_category'] | null
          last_signal_at?: string | null
          computed_at?: string
          created_at?: string
          consensus_weight?: number
          confidence_level?: 'very_low' | 'low' | 'medium' | 'high' | 'very_high'
        }
        Update: {
          id?: string
          area_id?: string | null
          center?: string
          boundary?: string | null
          safety_score?: number | null
          safety_level?: Database['public']['Enums']['safety_level']
          signal_count?: number
          contributor_count?: number
          dominant_category?: Database['public']['Enums']['signal_category'] | null
          last_signal_at?: string | null
          computed_at?: string
          created_at?: string
          consensus_weight?: number
          confidence_level?: 'very_low' | 'low' | 'medium' | 'high' | 'very_high'
        }
        Relationships: []
      }
      areas: {
        Row: {
          id: string
          name: string
          slug: string
          city: string
          country: string
          boundary: string | null
          center: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          city: string
          country?: string
          boundary?: string | null
          center?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          city?: string
          country?: string
          boundary?: string | null
          center?: string | null
          created_at?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          id: string
          reporter_id: string | null
          signal_id: string
          reason: Database['public']['Enums']['report_reason']
          description: string | null
          status: Database['public']['Enums']['report_status']
          reviewed_by: string | null
          reviewed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          reporter_id?: string | null
          signal_id: string
          reason: Database['public']['Enums']['report_reason']
          description?: string | null
          status?: Database['public']['Enums']['report_status']
          reviewed_by?: string | null
          reviewed_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          reporter_id?: string | null
          signal_id?: string
          reason?: Database['public']['Enums']['report_reason']
          description?: string | null
          status?: Database['public']['Enums']['report_status']
          reviewed_by?: string | null
          reviewed_at?: string | null
          created_at?: string
        }
        Relationships: []
      }
      trust_events: {
        Row: {
          id: string
          user_id: string
          event_type: Database['public']['Enums']['trust_event_type']
          delta: number
          score_before: number
          score_after: number
          reference_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          event_type: Database['public']['Enums']['trust_event_type']
          delta: number
          score_before: number
          score_after: number
          reference_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          event_type?: Database['public']['Enums']['trust_event_type']
          delta?: number
          score_before?: number
          score_after?: number
          reference_id?: string | null
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_trust_delta: {
        Args: {
          p_user_id: string
          p_event_type: string
          p_delta: number
          p_reference: string | null
        }
        Returns: undefined
      }
      check_duplicate_signal: {
        Args: {
          p_user_id: string
          p_location: string
          p_category: string
        }
        Returns: boolean
      }
      check_signal_rate_limit: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      check_report_rate_limit: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      recompute_cluster_score: {
        Args: { p_cluster_id: string }
        Returns: undefined
      }
      find_or_create_cluster_for_signal: {
        Args: { p_location: string }
        Returns: string
      }
    }
    Enums: {
      signal_category:
        | 'poor_lighting'
        | 'harassment'
        | 'unsafe_infrastructure'
        | 'theft_risk'
        | 'traffic_danger'
        | 'overcrowding'
        | 'other'
      signal_status: 'active' | 'under_review' | 'removed' | 'expired'
      safety_level: 'safe' | 'caution' | 'alert' | 'unknown'
      report_reason:
        | 'false_information'
        | 'targets_individual'
        | 'hate_speech'
        | 'spam'
        | 'off_topic'
        | 'other'
      report_status: 'pending' | 'reviewed_dismissed' | 'reviewed_actioned'
      trust_event_type:
        | 'account_created'
        | 'email_verified'
        | 'signal_validated'
        | 'signal_removed'
        | 'report_filed_valid'
        | 'report_filed_dismissed'
        | 'manual_adjustment'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
