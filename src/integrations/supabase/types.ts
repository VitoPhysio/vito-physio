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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      analytics_thresholds: {
        Row: {
          days: number
          key: string
          label: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          days: number
          key: string
          label: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          days?: number
          key?: string
          label?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      appointments: {
        Row: {
          appointment_code: string
          athlete_id: string
          created_at: string
          created_by: string | null
          id: string
          injury_id: string | null
          location: string | null
          purpose: string | null
          scheduled_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_code?: string
          athlete_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id?: string | null
          location?: string | null
          purpose?: string | null
          scheduled_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          appointment_code?: string
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id?: string | null
          location?: string | null
          purpose?: string | null
          scheduled_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          assessment_code: string
          assessment_date: string | null
          assessment_type: string | null
          athlete_id: string
          balance: string | null
          clinical_impression: string | null
          created_at: string
          created_by: string | null
          follow_up_date: string | null
          functional_tests: string | null
          history: string | null
          id: string
          injury_id: string
          mechanism: string | null
          observation: string | null
          pain: string | null
          plan: string | null
          presenting_complaint: string | null
          range_of_motion: string | null
          red_flags: string | null
          referral_recommendation: string | null
          sport_specific_findings: string | null
          strength: string | null
          symptoms: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment_code?: string
          assessment_date?: string | null
          assessment_type?: string | null
          athlete_id: string
          balance?: string | null
          clinical_impression?: string | null
          created_at?: string
          created_by?: string | null
          follow_up_date?: string | null
          functional_tests?: string | null
          history?: string | null
          id?: string
          injury_id: string
          mechanism?: string | null
          observation?: string | null
          pain?: string | null
          plan?: string | null
          presenting_complaint?: string | null
          range_of_motion?: string | null
          red_flags?: string | null
          referral_recommendation?: string | null
          sport_specific_findings?: string | null
          strength?: string | null
          symptoms?: string | null
          updated_at?: string
        }
        Update: {
          assessment_code?: string
          assessment_date?: string | null
          assessment_type?: string | null
          athlete_id?: string
          balance?: string | null
          clinical_impression?: string | null
          created_at?: string
          created_by?: string | null
          follow_up_date?: string | null
          functional_tests?: string | null
          history?: string | null
          id?: string
          injury_id?: string
          mechanism?: string | null
          observation?: string | null
          pain?: string | null
          plan?: string | null
          presenting_complaint?: string | null
          range_of_motion?: string | null
          red_flags?: string | null
          referral_recommendation?: string | null
          sport_specific_findings?: string | null
          strength?: string | null
          symptoms?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessments_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_achievements: {
        Row: {
          achieved_on: string | null
          category: string
          created_at: string
          detail: string | null
          id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achieved_on?: string | null
          category?: string
          created_at?: string
          detail?: string | null
          id?: string
          title: string
          user_id: string
        }
        Update: {
          achieved_on?: string | null
          category?: string
          created_at?: string
          detail?: string | null
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_exposures: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          hours: number
          id: string
          notes: string | null
          session_date: string
          session_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          hours: number
          id?: string
          notes?: string | null
          session_date: string
          session_type?: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          hours?: number
          id?: string
          notes?: string | null
          session_date?: string
          session_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_exposures_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_guardians: {
        Row: {
          athlete_id: string
          created_at: string
          id: string
          relationship: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          id?: string
          relationship?: string | null
          user_id: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          id?: string
          relationship?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_guardians_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      athletes: {
        Row: {
          athlete_code: string
          athlete_number: string | null
          competition_level: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          first_name: string
          gender: string | null
          id: string
          phone: string | null
          photo_path: string | null
          school_id: string | null
          self_registered: boolean
          sport: string | null
          surname: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_code?: string
          athlete_number?: string | null
          competition_level?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          first_name: string
          gender?: string | null
          id?: string
          phone?: string | null
          photo_path?: string | null
          school_id?: string | null
          self_registered?: boolean
          sport?: string | null
          surname: string
          updated_at?: string
        }
        Update: {
          athlete_code?: string
          athlete_number?: string | null
          competition_level?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          first_name?: string
          gender?: string | null
          id?: string
          phone?: string | null
          photo_path?: string | null
          school_id?: string | null
          self_registered?: boolean
          sport?: string | null
          surname?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athletes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_articles: {
        Row: {
          author_id: string
          author_name: string
          category: string
          content_markdown: string
          cover_image_url: string | null
          created_at: string
          excerpt: string
          id: string
          published_at: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string
          category?: string
          content_markdown?: string
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          published_at?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          author_name?: string
          category?: string
          content_markdown?: string
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          published_at?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      care_requests: {
        Row: {
          appointment_id: string | null
          athlete_id: string
          created_at: string
          handled_by: string | null
          id: string
          kind: string
          message: string
          preferred_date: string | null
          requester_id: string
          response: string | null
          school_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          athlete_id: string
          created_at?: string
          handled_by?: string | null
          id?: string
          kind?: string
          message: string
          preferred_date?: string | null
          requester_id: string
          response?: string | null
          school_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          appointment_id?: string | null
          athlete_id?: string
          created_at?: string
          handled_by?: string | null
          id?: string
          kind?: string
          message?: string
          preferred_date?: string | null
          requester_id?: string
          response?: string | null
          school_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_requests_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_requests_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_requests_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_notes: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          id: string
          injury_id: string
          note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id: string
          note: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id?: string
          note?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinical_notes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_notes_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      communications: {
        Row: {
          athlete_id: string | null
          audience: string | null
          batch_id: string | null
          body: string
          created_at: string
          id: string
          kind: string | null
          recipient_id: string | null
          school_id: string | null
          sender_id: string
          subject: string | null
          team_id: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_id?: string | null
          audience?: string | null
          batch_id?: string | null
          body: string
          created_at?: string
          id?: string
          kind?: string | null
          recipient_id?: string | null
          school_id?: string | null
          sender_id: string
          subject?: string | null
          team_id?: string | null
        }
        Update: {
          athlete_id?: string | null
          audience?: string | null
          batch_id?: string | null
          body?: string
          created_at?: string
          id?: string
          kind?: string | null
          recipient_id?: string | null
          school_id?: string | null
          sender_id?: string
          subject?: string | null
          team_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "communications_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communications_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communications_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "institution_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      community_activity: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          kind?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_activity_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_profiles: {
        Row: {
          bio: string | null
          country: string | null
          cover_path: string | null
          created_at: string
          discoverable: boolean
          district: string | null
          gallery_paths: string[]
          headline: string | null
          interests: string[]
          position: string | null
          professional_category: string | null
          school_id: string | null
          school_name: string | null
          skills: string[]
          sport: string | null
          team: string | null
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          country?: string | null
          cover_path?: string | null
          created_at?: string
          discoverable?: boolean
          district?: string | null
          gallery_paths?: string[]
          headline?: string | null
          interests?: string[]
          position?: string | null
          professional_category?: string | null
          school_id?: string | null
          school_name?: string | null
          skills?: string[]
          sport?: string | null
          team?: string | null
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          bio?: string | null
          country?: string | null
          cover_path?: string | null
          created_at?: string
          discoverable?: boolean
          district?: string | null
          gallery_paths?: string[]
          headline?: string | null
          interests?: string[]
          position?: string | null
          professional_category?: string | null
          school_id?: string | null
          school_name?: string | null
          skills?: string[]
          sport?: string | null
          team?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_profiles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      connections: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          responded_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "connections_addressee_id_fkey"
            columns: ["addressee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_requests: {
        Row: {
          athlete_id: string
          created_at: string
          id: string
          requester_email: string
          requester_name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          id?: string
          requester_email: string
          requester_name: string
          status?: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          id?: string
          requester_email?: string
          requester_name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_requests_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      consultation_requests: {
        Row: {
          accepted_mode: string | null
          assigned_to: string | null
          claimed_at: string | null
          completed_at: string | null
          contact_name: string
          created_at: string
          email: string
          id: string
          meeting_details: string | null
          message: string
          organisation_type: string
          phone: string | null
          preferred_details: string | null
          preferred_mode: string
          requester_user_id: string | null
          scheduled_at: string | null
          status: string
          updated_at: string
          whatsapp_updates_opt_in: boolean
        }
        ComputedFields: never
        Insert: {
          accepted_mode?: string | null
          assigned_to?: string | null
          claimed_at?: string | null
          completed_at?: string | null
          contact_name: string
          created_at?: string
          email: string
          id?: string
          meeting_details?: string | null
          message: string
          organisation_type?: string
          phone?: string | null
          preferred_details?: string | null
          preferred_mode?: string
          requester_user_id?: string | null
          scheduled_at?: string | null
          status?: string
          updated_at?: string
          whatsapp_updates_opt_in?: boolean
        }
        Update: {
          accepted_mode?: string | null
          assigned_to?: string | null
          claimed_at?: string | null
          completed_at?: string | null
          contact_name?: string
          created_at?: string
          email?: string
          id?: string
          meeting_details?: string | null
          message?: string
          organisation_type?: string
          phone?: string | null
          preferred_details?: string | null
          preferred_mode?: string
          requester_user_id?: string | null
          scheduled_at?: string | null
          status?: string
          updated_at?: string
          whatsapp_updates_opt_in?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "consultation_requests_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultation_requests_requester_user_id_fkey"
            columns: ["requester_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          joined_at: string
          last_read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string
          last_read_at?: string | null
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          last_read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          kind: string
          last_message_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          last_message_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          last_message_at?: string
        }
        Relationships: []
      }
      course_completions: {
        Row: {
          attempt_id: string | null
          badge_name: string
          completed_at: string
          course_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id?: string | null
          badge_name: string
          completed_at?: string
          course_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempt_id?: string | null
          badge_name?: string
          completed_at?: string
          course_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_completions_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "game_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_completions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lesson_progress: {
        Row: {
          completed_at: string
          created_at: string
          lesson_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          created_at?: string
          lesson_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string
          created_at?: string
          lesson_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_lesson_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lessons: {
        Row: {
          content: string
          created_at: string
          duration_minutes: number | null
          id: string
          key_points: string[]
          media_kind: string | null
          media_path: string | null
          module_id: string
          references_text: string | null
          resource_path: string | null
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          key_points?: string[]
          media_kind?: string | null
          media_path?: string | null
          module_id: string
          references_text?: string | null
          resource_path?: string | null
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          key_points?: string[]
          media_kind?: string | null
          media_path?: string | null
          module_id?: string
          references_text?: string | null
          resource_path?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          description: string
          id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          description?: string
          id?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string
          id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          author_name: string | null
          category: string
          clinical_reviewer_id: string | null
          clinical_reviewer_name: string | null
          cover_path: string | null
          created_at: string
          created_by: string | null
          description: string
          difficulty: string
          final_game_id: string | null
          health_related: boolean
          id: string
          next_review_at: string | null
          pass_mark: number
          published_at: string | null
          references_text: string | null
          reviewed_at: string | null
          slug: string
          status: string
          summary: string
          title: string
          updated_at: string
          version: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          category: string
          clinical_reviewer_id?: string | null
          clinical_reviewer_name?: string | null
          cover_path?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          difficulty?: string
          final_game_id?: string | null
          health_related?: boolean
          id?: string
          next_review_at?: string | null
          pass_mark?: number
          published_at?: string | null
          references_text?: string | null
          reviewed_at?: string | null
          slug: string
          status?: string
          summary: string
          title: string
          updated_at?: string
          version?: string
          xp_reward?: number
        }
        Update: {
          author_name?: string | null
          category?: string
          clinical_reviewer_id?: string | null
          clinical_reviewer_name?: string | null
          cover_path?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          difficulty?: string
          final_game_id?: string | null
          health_related?: boolean
          id?: string
          next_review_at?: string | null
          pass_mark?: number
          published_at?: string | null
          references_text?: string | null
          reviewed_at?: string | null
          slug?: string
          status?: string
          summary?: string
          title?: string
          updated_at?: string
          version?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "courses_clinical_reviewer_id_fkey"
            columns: ["clinical_reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_final_game_id_fkey"
            columns: ["final_game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_logs: {
        Row: {
          channel: string
          consultation_request_id: string | null
          created_at: string
          error_message: string | null
          id: string
          provider_message_id: string | null
          recipient_user_id: string | null
          source: string
          status: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          consultation_request_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          provider_message_id?: string | null
          recipient_user_id?: string | null
          source?: string
          status: string
          subject?: string | null
        }
        Update: {
          channel?: string
          consultation_request_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          provider_message_id?: string | null
          recipient_user_id?: string | null
          source?: string
          status?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_logs_consultation_request_id_fkey"
            columns: ["consultation_request_id"]
            isOneToOne: false
            referencedRelation: "consultation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          file_size: number | null
          id: string
          injury_id: string | null
          storage_path: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          file_size?: number | null
          id?: string
          injury_id?: string | null
          storage_path: string
          title: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          file_size?: number | null
          id?: string
          injury_id?: string | null
          storage_path?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          frequency: string | null
          id: string
          injury_id: string
          instructions: string | null
          name: string
          plan_id: string | null
          reps: string | null
          sets: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          frequency?: string | null
          id?: string
          injury_id: string
          instructions?: string | null
          name: string
          plan_id?: string | null
          reps?: string | null
          sets?: number | null
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          frequency?: string | null
          id?: string
          injury_id?: string
          instructions?: string | null
          name?: string
          plan_id?: string | null
          reps?: string | null
          sets?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercises_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercises_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercises_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "rehabilitation_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_ups: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          findings: string | null
          id: string
          injury_id: string
          next_steps: string | null
          pain_score: number | null
          progress: string | null
          review_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          findings?: string | null
          id?: string
          injury_id: string
          next_steps?: string | null
          pain_score?: number | null
          progress?: string | null
          review_date: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          findings?: string | null
          id?: string
          injury_id?: string
          next_steps?: string | null
          pain_score?: number | null
          progress?: string | null
          review_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      game_admin_roles: {
        Row: {
          created_at: string
          created_by: string | null
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_admin_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_attempts: {
        Row: {
          answers: NonNullable<Json>
          base_xp: number
          bonus_xp: number
          challenge_id: string | null
          completed_at: string
          course_id: string | null
          created_at: string
          game_id: string
          id: string
          max_score: number
          percentage: number
          score: number
          updated_at: string
          user_id: string
          xp_earned: number
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          base_xp?: number
          bonus_xp?: number
          challenge_id?: string | null
          completed_at?: string
          course_id?: string | null
          created_at?: string
          game_id: string
          id?: string
          max_score: number
          percentage: number
          score: number
          updated_at?: string
          user_id: string
          xp_earned?: number
        }
        Update: {
          answers?: NonNullable<Json>
          base_xp?: number
          bonus_xp?: number
          challenge_id?: string | null
          completed_at?: string
          course_id?: string | null
          created_at?: string
          game_id?: string
          id?: string
          max_score?: number
          percentage?: number
          score?: number
          updated_at?: string
          user_id?: string
          xp_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_attempts_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "game_challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_attempts_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_attempts_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_challenges: {
        Row: {
          challenge_date: string
          created_at: string
          created_by: string | null
          game_id: string
          id: string
          status: string
          updated_at: string
          xp_bonus: number
        }
        ComputedFields: never
        Insert: {
          challenge_date: string
          created_at?: string
          created_by?: string | null
          game_id: string
          id?: string
          status?: string
          updated_at?: string
          xp_bonus?: number
        }
        Update: {
          challenge_date?: string
          created_at?: string
          created_by?: string | null
          game_id?: string
          id?: string
          status?: string
          updated_at?: string
          xp_bonus?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_challenges_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_questions: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          explanation: string
          game_id: string
          id: string
          media_path: string | null
          points: number
          prompt: string
          question_type: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          explanation?: string
          game_id: string
          id?: string
          media_path?: string | null
          points?: number
          prompt: string
          question_type: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          explanation?: string
          game_id?: string
          id?: string
          media_path?: string | null
          points?: number
          prompt?: string
          question_type?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_questions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_sessions: {
        Row: {
          completed_at: string | null
          created_at: string
          expires_at: string
          game_id: string
          id: string
          started_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          expires_at: string
          game_id: string
          id?: string
          started_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          expires_at?: string
          game_id?: string
          id?: string
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_sessions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          author_name: string | null
          category: string
          clinical_reviewer_id: string | null
          clinical_reviewer_name: string | null
          cover_path: string | null
          created_at: string
          created_by: string | null
          description: string
          difficulty: string
          game_type: string
          health_related: boolean
          id: string
          instructions: string
          next_review_at: string | null
          published_at: string | null
          references_text: string | null
          reviewed_at: string | null
          slug: string
          status: string
          time_limit_seconds: number | null
          title: string
          updated_at: string
          version: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          category: string
          clinical_reviewer_id?: string | null
          clinical_reviewer_name?: string | null
          cover_path?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          difficulty?: string
          game_type: string
          health_related?: boolean
          id?: string
          instructions: string
          next_review_at?: string | null
          published_at?: string | null
          references_text?: string | null
          reviewed_at?: string | null
          slug: string
          status?: string
          time_limit_seconds?: number | null
          title: string
          updated_at?: string
          version?: string
          xp_reward?: number
        }
        Update: {
          author_name?: string | null
          category?: string
          clinical_reviewer_id?: string | null
          clinical_reviewer_name?: string | null
          cover_path?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          difficulty?: string
          game_type?: string
          health_related?: boolean
          id?: string
          instructions?: string
          next_review_at?: string | null
          published_at?: string | null
          references_text?: string | null
          reviewed_at?: string | null
          slug?: string
          status?: string
          time_limit_seconds?: number | null
          title?: string
          updated_at?: string
          version?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "games_clinical_reviewer_id_fkey"
            columns: ["clinical_reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      injuries: {
        Row: {
          activity_context: string | null
          athlete_id: string
          body_region: string
          created_at: string
          created_by: string | null
          days_lost: number | null
          id: string
          injury_code: string
          injury_date: string | null
          injury_type: string | null
          is_recurrence: boolean | null
          mechanism: string | null
          mechanism_category: string | null
          notes: string | null
          onset_type: string | null
          pain_score: number | null
          previous_injury_id: string | null
          reported_at: string | null
          resolved_at: string | null
          severity: string | null
          sport_context: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activity_context?: string | null
          athlete_id: string
          body_region: string
          created_at?: string
          created_by?: string | null
          days_lost?: number | null
          id?: string
          injury_code?: string
          injury_date?: string | null
          injury_type?: string | null
          is_recurrence?: boolean | null
          mechanism?: string | null
          mechanism_category?: string | null
          notes?: string | null
          onset_type?: string | null
          pain_score?: number | null
          previous_injury_id?: string | null
          reported_at?: string | null
          resolved_at?: string | null
          severity?: string | null
          sport_context?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          activity_context?: string | null
          athlete_id?: string
          body_region?: string
          created_at?: string
          created_by?: string | null
          days_lost?: number | null
          id?: string
          injury_code?: string
          injury_date?: string | null
          injury_type?: string | null
          is_recurrence?: boolean | null
          mechanism?: string | null
          mechanism_category?: string | null
          notes?: string | null
          onset_type?: string | null
          pain_score?: number | null
          previous_injury_id?: string | null
          reported_at?: string | null
          resolved_at?: string | null
          severity?: string | null
          sport_context?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "injuries_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "injuries_previous_injury_id_fkey"
            columns: ["previous_injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_pattern_reviews: {
        Row: {
          created_at: string
          id: string
          note: string
          pattern_key: string
          reviewed_by: string
          school_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note: string
          pattern_key: string
          reviewed_by: string
          school_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string
          pattern_key?: string
          reviewed_by?: string
          school_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_pattern_reviews_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_team_athletes: {
        Row: {
          added_by: string | null
          athlete_id: string
          created_at: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          athlete_id: string
          created_at?: string
          team_id: string
        }
        Update: {
          added_by?: string | null
          athlete_id?: string
          created_at?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_team_athletes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_team_athletes_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "institution_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_teams: {
        Row: {
          coach_id: string | null
          created_at: string
          created_by: string | null
          id: string
          kind: string
          name: string
          school_id: string
          sport: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coach_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          name: string
          school_id: string
          sport?: string | null
          updated_at?: string
        }
        Update: {
          coach_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          name?: string
          school_id?: string
          sport?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_teams_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_teams_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      message_hidden: {
        Row: {
          created_at: string
          hidden_at: string
          message_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hidden_at?: string
          message_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          hidden_at?: string
          message_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_hidden_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_push_deliveries: {
        Row: {
          attempt_count: number
          created_at: string
          device_token_id: string
          id: string
          last_error: string | null
          message_id: string
          next_attempt_at: string
          provider_message_id: string | null
          recipient_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          created_at?: string
          device_token_id: string
          id?: string
          last_error?: string | null
          message_id: string
          next_attempt_at?: string
          provider_message_id?: string | null
          recipient_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          device_token_id?: string
          id?: string
          last_error?: string | null
          message_id?: string
          next_attempt_at?: string
          provider_message_id?: string | null
          recipient_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_push_deliveries_device_token_id_fkey"
            columns: ["device_token_id"]
            isOneToOne: false
            referencedRelation: "user_device_tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_push_deliveries_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          message_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          message_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          message_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attachment_content_type: string | null
          attachment_name: string | null
          attachment_path: string | null
          attachment_size: number | null
          body: string
          consultation_request_id: string | null
          conversation_id: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          reply_to_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_content_type?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          body: string
          consultation_request_id?: string | null
          conversation_id: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          reply_to_id?: string | null
          sender_id: string
        }
        Update: {
          attachment_content_type?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          body?: string
          consultation_request_id?: string | null
          conversation_id?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          reply_to_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_consultation_request_id_fkey"
            columns: ["consultation_request_id"]
            isOneToOne: false
            referencedRelation: "consultation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_deliveries: {
        Row: {
          attempt_count: number
          created_at: string
          device_token_id: string | null
          id: string
          last_error: string | null
          next_attempt_at: string | null
          notification_id: string
          provider_message_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          created_at?: string
          device_token_id?: string | null
          id?: string
          last_error?: string | null
          next_attempt_at?: string | null
          notification_id: string
          provider_message_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          device_token_id?: string | null
          id?: string
          last_error?: string | null
          next_attempt_at?: string | null
          notification_id?: string
          provider_message_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_deliveries_device_token_id_fkey"
            columns: ["device_token_id"]
            isOneToOne: false
            referencedRelation: "user_device_tokens"
            referencedColumns: ["id"]
          },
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
          appointments_enabled: boolean
          comments_enabled: boolean
          followers_enabled: boolean
          mentions_enabled: boolean
          message_preview_enabled: boolean
          messages_enabled: boolean
          push_enabled: boolean
          reactions_enabled: boolean
          rehabilitation_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          appointments_enabled?: boolean
          comments_enabled?: boolean
          followers_enabled?: boolean
          mentions_enabled?: boolean
          message_preview_enabled?: boolean
          messages_enabled?: boolean
          push_enabled?: boolean
          reactions_enabled?: boolean
          rehabilitation_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          appointments_enabled?: boolean
          comments_enabled?: boolean
          followers_enabled?: boolean
          mentions_enabled?: boolean
          message_preview_enabled?: boolean
          messages_enabled?: boolean
          push_enabled?: boolean
          reactions_enabled?: boolean
          rehabilitation_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_avatar_path: string | null
          actor_id: string | null
          actor_name: string | null
          body: string
          category: string
          consultation_request_id: string | null
          created_at: string
          data: NonNullable<Json>
          id: string
          kind: string
          path: string | null
          read_at: string | null
          source_id: string | null
          source_type: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_avatar_path?: string | null
          actor_id?: string | null
          actor_name?: string | null
          body: string
          category?: string
          consultation_request_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          kind?: string
          path?: string | null
          read_at?: string | null
          source_id?: string | null
          source_type?: string | null
          title: string
          user_id: string
        }
        Update: {
          actor_avatar_path?: string | null
          actor_id?: string | null
          actor_name?: string | null
          body?: string
          category?: string
          consultation_request_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          kind?: string
          path?: string | null
          read_at?: string | null
          source_id?: string | null
          source_type?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_consultation_request_id_fkey"
            columns: ["consultation_request_id"]
            isOneToOne: false
            referencedRelation: "consultation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          contact: string | null
          created_at: string
          created_by: string
          deadline: string | null
          description: string | null
          id: string
          kind: string
          location: string | null
          organisation_id: string | null
          organiser: string | null
          published: boolean
          sport: string | null
          starts_on: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact?: string | null
          created_at?: string
          created_by?: string
          deadline?: string | null
          description?: string | null
          id?: string
          kind: string
          location?: string | null
          organisation_id?: string | null
          organiser?: string | null
          published?: boolean
          sport?: string | null
          starts_on?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          contact?: string | null
          created_at?: string
          created_by?: string
          deadline?: string | null
          description?: string | null
          id?: string
          kind?: string
          location?: string | null
          organisation_id?: string | null
          organiser?: string | null
          published?: boolean
          sport?: string | null
          starts_on?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      org_join_requests: {
        Row: {
          created_at: string
          handled_by: string | null
          id: string
          role: string
          school_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handled_by?: string | null
          id?: string
          role?: string
          school_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          handled_by?: string | null
          id?: string
          role?: string
          school_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_join_requests_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_join_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_code: string
          avatar_path: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          requested_role: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_code?: string
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          requested_role?: string | null
          updated_at?: string
        }
        Update: {
          account_code?: string
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          requested_role?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      recovery_updates: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          id: string
          injury_id: string
          notes: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id: string
          notes?: string | null
          status: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id?: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recovery_updates_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recovery_updates_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          athlete_id: string
          consent_at: string | null
          consent_by: string | null
          consent_method: string | null
          consent_name: string | null
          consent_status: string
          created_at: string
          created_by: string | null
          feedback: string | null
          feedback_at: string | null
          id: string
          injury_id: string | null
          priority: string | null
          professional_id: string | null
          purpose: string | null
          reason: string | null
          referral_code: string
          referred_to: string
          requested_by: string | null
          school_id: string | null
          shared_scopes: string[]
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          consent_at?: string | null
          consent_by?: string | null
          consent_method?: string | null
          consent_name?: string | null
          consent_status?: string
          created_at?: string
          created_by?: string | null
          feedback?: string | null
          feedback_at?: string | null
          id?: string
          injury_id?: string | null
          priority?: string | null
          professional_id?: string | null
          purpose?: string | null
          reason?: string | null
          referral_code?: string
          referred_to: string
          requested_by?: string | null
          school_id?: string | null
          shared_scopes?: string[]
          status?: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          consent_at?: string | null
          consent_by?: string | null
          consent_method?: string | null
          consent_name?: string | null
          consent_status?: string
          created_at?: string
          created_by?: string | null
          feedback?: string | null
          feedback_at?: string | null
          id?: string
          injury_id?: string | null
          priority?: string | null
          professional_id?: string | null
          purpose?: string | null
          reason?: string | null
          referral_code?: string
          referred_to?: string
          requested_by?: string | null
          school_id?: string | null
          shared_scopes?: string[]
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      rehabilitation_plans: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          goals: string | null
          id: string
          injury_id: string
          notes: string | null
          phase: string | null
          plan_code: string
          start_date: string | null
          target_return_date: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          goals?: string | null
          id?: string
          injury_id: string
          notes?: string | null
          phase?: string | null
          plan_code?: string
          start_date?: string | null
          target_return_date?: string | null
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          goals?: string | null
          id?: string
          injury_id?: string
          notes?: string | null
          phase?: string | null
          plan_code?: string
          start_date?: string | null
          target_return_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rehabilitation_plans_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rehabilitation_plans_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      school_users: {
        Row: {
          created_at: string
          id: string
          role: string
          school_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: string
          school_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          school_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_users_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          district: string | null
          id: string
          intake_notes: string | null
          location: string | null
          logo_path: string | null
          name: string
          school_code: string
          school_type: string
          self_registered: boolean
          sports: string[]
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          district?: string | null
          id?: string
          intake_notes?: string | null
          location?: string | null
          logo_path?: string | null
          name: string
          school_code?: string
          school_type?: string
          self_registered?: boolean
          sports?: string[]
          updated_at?: string
          verification_status?: string
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          district?: string | null
          id?: string
          intake_notes?: string | null
          location?: string | null
          logo_path?: string | null
          name?: string
          school_code?: string
          school_type?: string
          self_registered?: boolean
          sports?: string[]
          updated_at?: string
          verification_status?: string
        }
        Relationships: []
      }
      sensitive_access_log: {
        Row: {
          action: string
          actor_id: string | null
          athlete_id: string | null
          created_at: string
          detail: NonNullable<Json>
          id: string
          referral_id: string | null
          school_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          athlete_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          referral_id?: string | null
          school_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          athlete_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          referral_id?: string | null
          school_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sensitive_access_log_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sensitive_access_log_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "referrals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sensitive_access_log_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      social_comment_reactions: {
        Row: {
          comment_id: string
          created_at: string
          emoji: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          emoji: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          emoji?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_comment_reactions_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "social_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_comment_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      social_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          parent_comment_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_comments_parent_same_post"
            columns: ["parent_comment_id", "post_id"]
            isOneToOne: false
            referencedRelation: "social_comments"
            referencedColumns: ["id", "post_id"]
          },
          {
            foreignKeyName: "social_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      social_follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      social_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      social_posts: {
        Row: {
          author_id: string
          body: string | null
          created_at: string
          id: string
          media_path: string | null
          parent_post_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body?: string | null
          created_at?: string
          id?: string
          media_path?: string | null
          parent_post_id?: string | null
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string | null
          created_at?: string
          id?: string
          media_path?: string | null
          parent_post_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_posts_parent_post_id_fkey"
            columns: ["parent_post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      social_shares: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_shares_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_shares_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_device_tokens: {
        Row: {
          created_at: string
          disabled_at: string | null
          id: string
          last_seen_at: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          disabled_at?: string | null
          id?: string
          last_seen_at?: string
          platform?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          disabled_at?: string | null
          id?: string
          last_seen_at?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_device_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      add_social_comment: {
        Args: { _body: string; _post_id: string }
        Returns: string
      }
      apply_referral_consent: {
        Args: {
          _by: string
          _granted: boolean
          _method: string
          _name: string
          _referral: string
        }
        Returns: undefined
      }
      can_access_message: {
        Args: { _message_id: string; _user_id?: string }
        Returns: boolean
      }
      can_read_communication: {
        Args: {
          _c: Omit<
            Database["public"]["Tables"]["communications"]["Row"],
            Database["public"]["Tables"]["communications"]["ComputedFields"]
          >
          _user: string
        }
        Returns: boolean
      }
      can_view_athlete: {
        Args: { _athlete: string; _user: string }
        Returns: boolean
      }
      can_view_member: {
        Args: { _owner: string; _viewer: string }
        Returns: boolean
      }
      can_view_photo: {
        Args: { _created: string; _name: string }
        Returns: boolean
      }
      can_write_blog: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_consultation_request: { Args: { _id: string }; Returns: boolean }
      close_consultation_request: { Args: { _id: string }; Returns: boolean }
      complete_consultation_request: { Args: { _id: string }; Returns: boolean }
      confirm_consultation_meeting: {
        Args: {
          _accepted_mode: string
          _id: string
          _meeting_details: string
          _scheduled_at: string
        }
        Returns: boolean
      }
      conversation_unread_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          conversation_id: string
          unread: number
        }[]
      }
      create_direct_conversation: {
        Args: { _other_user: string }
        Returns: string
      }
      create_notification: {
        Args: {
          _actor_id: string
          _body: string
          _category: string
          _path: string
          _source_id: string
          _source_type: string
          _title: string
          _user_id: string
        }
        Returns: undefined
      }
      create_social_post: {
        Args: { _body?: string; _media_path?: string; _parent_post_id?: string }
        Returns: string
      }
      create_workspace_conversation: {
        Args: { _other_user: string }
        Returns: string
      }
      delete_message_for_everyone: {
        Args: { _message_id: string }
        Returns: undefined
      }
      discover_members: {
        Args: { _q?: string; _role?: string; _school?: string; _sport?: string }
        Returns: string[]
      }
      discover_schools: {
        Args: { _q?: string }
        Returns: {
          id: string
          location: string
          logo_path: string
          member_count: number
          name: string
          school_type: string
          sports: string[]
        }[]
      }
      ensure_direct_conversation: {
        Args: { _a: string; _b: string }
        Returns: string
      }
      ensure_workspace_conversation: {
        Args: { _a: string; _b: string }
        Returns: string
      }
      games_admin_analytics: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_courses: number
          attempts: number
          average_score: number
          participants: number
          published_games: number
        }[]
      }
      games_can_admin: { Args: { _user_id: string }; Returns: boolean }
      games_can_analyse: { Args: { _user_id: string }; Returns: boolean }
      games_can_content: { Args: { _user_id: string }; Returns: boolean }
      games_can_review: { Args: { _user_id: string }; Returns: boolean }
      games_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          display_alias: string
          total_xp: number
          user_id: string
        }[]
      }
      games_my_progress: {
        Args: Record<PropertyKey, never>
        Returns: {
          completed_games: number
          total_xp: number
        }[]
      }
      get_member_cards: {
        Args: { _ids: string[] }
        Returns: {
          avatar_path: string
          cover_path: string
          full_name: string
          headline: string
          id: string
          position: string
          role: string
          school: string
          school_id: string
          school_verified: boolean
          sport: string
          team: string
          visibility: string
        }[]
      }
      get_messaging_member_profile: {
        Args: { _user_id: string }
        Returns: {
          avatar_path: string
          cover_path: string
          full_name: string
          headline: string
          id: string
          position: string
          role: string
          school: string
          school_id: string
          school_verified: boolean
          sport: string
          team: string
          visibility: string
        }[]
      }
      get_sender_names: {
        Args: { _ids: string[] }
        Returns: {
          full_name: string
          id: string
          is_admin: boolean
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      institution_activity: { Args: { _school: string }; Returns: Json }
      institution_add_pattern_review: {
        Args: {
          _note: string
          _pattern_key: string
          _school: string
          _status: string
        }
        Returns: string
      }
      institution_athlete_profile: {
        Args: { _athlete: string; _school: string }
        Returns: Json
      }
      institution_athletes: {
        Args: { _school: string }
        Returns: {
          active_injuries: number
          athlete_code: string
          coaches: string[]
          competition_level: string
          created_at: string
          date_of_birth: string
          first_name: string
          gender: string
          has_account: boolean
          id: string
          phone: string
          photo_path: string
          rehab_phase: string
          sport: string
          surname: string
          team_ids: string[]
          teams: string[]
          total_injuries: number
        }[]
      }
      institution_audit_log: {
        Args: { _school: string }
        Returns: {
          action: string
          actor_name: string
          athlete_name: string
          created_at: string
          id: string
          referral_code: string
        }[]
      }
      institution_can_see_athlete: {
        Args: { _athlete: string; _school: string; _user: string }
        Returns: boolean
      }
      institution_cancel_referral: {
        Args: { _referral: string }
        Returns: undefined
      }
      institution_communications: {
        Args: { _school: string }
        Returns: {
          batch_id: string
          body: string
          created_at: string
          kind: string
          mine: boolean
          recipients: number
          sender_name: string
          subject: string
          target: string
        }[]
      }
      institution_contacts: {
        Args: { _school: string }
        Returns: {
          avatar_path: string
          detail: string
          full_name: string
          relation: string
          user_id: string
        }[]
      }
      institution_create_referral: {
        Args: {
          _athlete: string
          _injury: string
          _priority: string
          _professional: string
          _purpose: string
          _reason: string
          _school: string
          _scopes: string[]
        }
        Returns: string
      }
      institution_delete_team: { Args: { _team: string }; Returns: undefined }
      institution_injury_records: {
        Args: { _school: string }
        Returns: {
          activity_context: string
          assessed: boolean
          athlete_id: string
          athlete_name: string
          body_region: string
          created_at: string
          date_of_birth: string
          days_lost: number
          gender: string
          id: string
          injury_code: string
          injury_date: string
          injury_type: string
          is_recurrence: boolean
          last_review_date: string
          mechanism_category: string
          onset_type: string
          rehab_phase: string
          resolved_at: string
          severity: string
          sport: string
          status: string
          target_return_date: string
          team_ids: string[]
        }[]
      }
      institution_join_requests: {
        Args: { _school: string }
        Returns: {
          created_at: string
          email: string
          full_name: string
          id: string
          role: string
          status: string
          user_id: string
        }[]
      }
      institution_members: {
        Args: { _school: string }
        Returns: {
          avatar_path: string
          email: string
          full_name: string
          joined_at: string
          role: string
          status: string
          user_id: string
        }[]
      }
      institution_overview: { Args: { _school: string }; Returns: Json }
      institution_pattern_reviews_list: {
        Args: { _school: string }
        Returns: {
          created_at: string
          id: string
          note: string
          pattern_key: string
          reviewer_is_professional: boolean
          reviewer_name: string
          status: string
        }[]
      }
      institution_record_consent: {
        Args: {
          _consenter: string
          _granted: boolean
          _method: string
          _referral: string
          _relationship: string
        }
        Returns: undefined
      }
      institution_referrals: {
        Args: { _school: string }
        Returns: {
          athlete_id: string
          athlete_name: string
          consent_method: string
          consent_name: string
          consent_status: string
          created_at: string
          feedback: string
          id: string
          mine: boolean
          priority: string
          professional_name: string
          purpose: string
          reason: string
          referral_code: string
          requested_by_name: string
          scopes: string[]
          status: string
          updated_at: string
        }[]
      }
      institution_register_athletes: {
        Args: { _rows: Json; _school: string }
        Returns: Json
      }
      institution_report_injury: {
        Args: {
          _activity_context: string
          _athlete: string
          _body_region: string
          _injury_date: string
          _injury_type: string
          _mechanism: string
          _notes: string
          _school: string
          _severity: string
        }
        Returns: string
      }
      institution_respond_care_request: {
        Args: { _id: string; _response: string; _status: string }
        Returns: undefined
      }
      institution_role: {
        Args: { _school: string; _user: string }
        Returns: string
      }
      institution_save_team: {
        Args: {
          _coach: string
          _kind: string
          _name: string
          _school: string
          _sport: string
          _team: string
        }
        Returns: string
      }
      institution_send_message: {
        Args: {
          _athlete: string
          _body: string
          _kind: string
          _school: string
          _subject: string
          _target: string
          _team: string
        }
        Returns: Json
      }
      institution_set_team_athletes: {
        Args: { _athletes: string[]; _team: string }
        Returns: number
      }
      institution_teams_list: {
        Args: { _school: string }
        Returns: {
          athlete_ids: string[]
          coach_id: string
          coach_name: string
          id: string
          kind: string
          name: string
          sport: string
        }[]
      }
      institution_update_athlete: {
        Args: {
          _athlete: string
          _competition_level: string
          _gender: string
          _phone: string
          _school: string
          _sport: string
        }
        Returns: undefined
      }
      is_blog_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_connected: { Args: { _a: string; _b: string }; Returns: boolean }
      is_conversation_participant: {
        Args: { _conversation_id: string; _user_id?: string }
        Returns: boolean
      }
      is_discoverable_member: { Args: { _u: string }; Returns: boolean }
      is_institution_admin: {
        Args: { _school: string; _user: string }
        Returns: boolean
      }
      is_institution_member: {
        Args: { _school: string; _user: string }
        Returns: boolean
      }
      is_valid_photo_path: { Args: { _p: string }; Returns: boolean }
      is_vito_staff: { Args: { _user_id: string }; Returns: boolean }
      list_messaging_users: {
        Args: { _query?: string }
        Returns: {
          avatar_path: string
          full_name: string
          id: string
          role: string
        }[]
      }
      list_professionals: {
        Args: { _district?: string; _q?: string; _specialty?: string }
        Returns: {
          avatar_path: string
          district: string
          full_name: string
          headline: string
          id: string
          specialty: string
        }[]
      }
      list_public_organisations: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          name: string
          school_type: string
        }[]
      }
      list_social_comment_threads: {
        Args: { _limit?: number; _offset?: number; _post_id: string }
        Returns: {
          author_avatar_path: string
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: string
          my_reaction: string
          parent_comment_id: string
          reactions: Json
        }[]
      }
      list_social_comments: {
        Args: { _post_id: string }
        Returns: {
          author_avatar_path: string
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: string
        }[]
      }
      list_social_posts: {
        Args: {
          _limit?: number
          _offset?: number
          _profile_id?: string
          _tab?: string
        }
        Returns: {
          author_avatar_path: string
          author_id: string
          author_name: string
          author_role: string
          body: string
          comments_count: number
          created_at: string
          id: string
          liked: boolean
          likes_count: number
          media_path: string
          parent_post_id: string
          shared: boolean
          shares_count: number
        }[]
      }
      log_sensitive_access: {
        Args: {
          _action: string
          _actor: string
          _athlete: string
          _detail: Json
          _referral: string
          _school: string
        }
        Returns: undefined
      }
      mark_all_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_conversation_read: {
        Args: { _conversation_id: string }
        Returns: undefined
      }
      message_unread_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      my_athlete_schools: {
        Args: Record<PropertyKey, never>
        Returns: {
          athlete_id: string
          logo_path: string
          name: string
          school_id: string
          school_type: string
        }[]
      }
      my_institutions: {
        Args: Record<PropertyKey, never>
        Returns: {
          district: string
          id: string
          location: string
          logo_path: string
          name: string
          role: string
          school_type: string
          verification_status: string
        }[]
      }
      notification_badge_count: { Args: { _user_id: string }; Returns: number }
      notification_preference_enabled: {
        Args: { _category: string; _user_id: string }
        Returns: boolean
      }
      open_consultation_conversation: { Args: { _id: string }; Returns: string }
      professional_referral_detail: {
        Args: { _referral: string }
        Returns: Json
      }
      professional_referrals: {
        Args: Record<PropertyKey, never>
        Returns: {
          athlete_name: string
          consent_status: string
          created_at: string
          feedback: string
          id: string
          institution: string
          priority: string
          purpose: string
          reason: string
          referral_code: string
          scopes: string[]
          status: string
        }[]
      }
      professional_update_referral: {
        Args: { _feedback: string; _referral: string; _status: string }
        Returns: undefined
      }
      referral_consent_details: { Args: { _referral: string }; Returns: Json }
      register_institution: {
        Args: {
          _district: string
          _email: string
          _location: string
          _logo_path: string
          _name: string
          _notes: string
          _phone: string
          _sports: string[]
          _type: string
        }
        Returns: string
      }
      reply_social_comment: {
        Args: { _body: string; _parent_comment_id: string; _post_id: string }
        Returns: string
      }
      request_institution_membership: {
        Args: { _role: string; _school: string }
        Returns: string
      }
      respond_referral_consent: {
        Args: { _approve: boolean; _referral: string }
        Returns: undefined
      }
      review_join_request: {
        Args: { _approve: boolean; _request: string }
        Returns: undefined
      }
      save_athlete_profile: {
        Args: {
          p_bio: string
          p_country: string
          p_date_of_birth: string
          p_discoverable: boolean
          p_district: string
          p_first_name: string
          p_full_name: string
          p_headline: string
          p_interests: string[]
          p_phone: string
          p_position: string
          p_school_name: string
          p_skills: string[]
          p_sport: string
          p_surname: string
          p_team: string
          p_user_id: string
          p_visibility: string
        }
        Returns: undefined
      }
      search_institutions: {
        Args: { _q?: string }
        Returns: {
          admin_name: string
          district: string
          id: string
          is_member: boolean
          location: string
          logo_path: string
          my_request_status: string
          name: string
          school_type: string
          verification_status: string
        }[]
      }
      set_institution_member_role: {
        Args: { _role: string; _school: string; _status: string; _user: string }
        Returns: undefined
      }
      share_social_post: { Args: { _post_id: string }; Returns: number }
      social_can_view_profile: {
        Args: { _owner: string; _viewer: string }
        Returns: boolean
      }
      social_profile_summary: {
        Args: { _user_id: string }
        Returns: {
          avatar_path: string
          bio: string
          country: string
          cover_path: string
          district: string
          followers_count: number
          following_count: number
          full_name: string
          headline: string
          interests: string[]
          is_following: boolean
          player_position: string
          posts_count: number
          role: string
          school_name: string
          skills: string[]
          sport: string
          team: string
          user_id: string
        }[]
      }
      sync_institution_admin_identity: {
        Args: { _user: string }
        Returns: undefined
      }
      toggle_social_comment_reaction: {
        Args: { _comment_id: string; _emoji: string }
        Returns: undefined
      }
      toggle_social_follow: { Args: { _following: string }; Returns: boolean }
      toggle_social_like: { Args: { _post_id: string }; Returns: boolean }
      update_institution_profile: {
        Args: {
          _district: string
          _email: string
          _location: string
          _logo_path: string
          _name: string
          _phone: string
          _school: string
          _sports: string[]
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "vito_admin"
        | "clinical_professional"
        | "clinical_supervisor"
        | "school_admin"
        | "coach"
        | "athlete"
        | "parent"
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
      app_role: [
        "super_admin",
        "vito_admin",
        "clinical_professional",
        "clinical_supervisor",
        "school_admin",
        "coach",
        "athlete",
        "parent",
      ],
    },
  },
} as const
