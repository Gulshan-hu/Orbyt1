// Hand-written to match supabase/migrations/20261122112700_orbyt_schema.sql exactly.
// `npx supabase gen types typescript --remote=... --schema orbyt` needs the live DB
// connection string as a CLI arg, which isn't automatable here for credential-exposure
// reasons - run `node scripts/gen-types.mjs` yourself to regenerate and diff against
// this file if the schema changes.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  orbyt: {
    Tables: {
      users: {
        Row: {
          user_id: number;
          first_name: string;
          last_name: string;
          email: string;
          auth_id: string | null;
          university: string | null;
          major: string | null;
          avatar_url: string | null;
          role: string;
          is_blocked: boolean;
          created_at: string;
        };
        Insert: {
          user_id?: number;
          first_name: string;
          last_name: string;
          email: string;
          auth_id?: string | null;
          university?: string | null;
          major?: string | null;
          avatar_url?: string | null;
          role?: string;
          is_blocked?: boolean;
          created_at?: string;
        };
        Update: {
          user_id?: number;
          first_name?: string;
          last_name?: string;
          email?: string;
          auth_id?: string | null;
          university?: string | null;
          major?: string | null;
          avatar_url?: string | null;
          role?: string;
          is_blocked?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      skills: {
        Row: {
          skill_id: number;
          skill_name: string;
          category: string;
        };
        Insert: {
          skill_id?: number;
          skill_name: string;
          category?: string;
        };
        Update: {
          skill_id?: number;
          skill_name?: string;
          category?: string;
        };
        Relationships: [];
      };
      user_skills: {
        Row: {
          user_id: number;
          skill_id: number;
        };
        Insert: {
          user_id: number;
          skill_id: number;
        };
        Update: {
          user_id?: number;
          skill_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "fk_user_skills_user";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "fk_user_skills_skill";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["skill_id"];
          },
        ];
      };
      projects: {
        Row: {
          project_id: number;
          captain_id: number;
          title: string;
          description: string;
          link: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          project_id?: number;
          captain_id: number;
          title: string;
          description: string;
          link?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: number;
          captain_id?: number;
          title?: string;
          description?: string;
          link?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_projects_captain";
            columns: ["captain_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
        ];
      };
      project_skills: {
        Row: {
          project_id: number;
          skill_id: number;
          skill_type: string;
        };
        Insert: {
          project_id: number;
          skill_id: number;
          skill_type: string;
        };
        Update: {
          project_id?: number;
          skill_id?: number;
          skill_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_project_skills_proj";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["project_id"];
          },
          {
            foreignKeyName: "fk_project_skills_skill";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["skill_id"];
          },
        ];
      };
      project_members: {
        Row: {
          project_id: number;
          user_id: number;
          member_role: string;
          joined_at: string;
        };
        Insert: {
          project_id: number;
          user_id: number;
          member_role?: string;
          joined_at?: string;
        };
        Update: {
          project_id?: number;
          user_id?: number;
          member_role?: string;
          joined_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_project_members_proj";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["project_id"];
          },
          {
            foreignKeyName: "fk_project_members_user";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
        ];
      };
      connections: {
        Row: {
          connection_id: number;
          sender_id: number;
          receiver_id: number;
          project_id: number | null;
          message: string | null;
          status: string;
          created_at: string;
          responded_at: string | null;
        };
        Insert: {
          connection_id?: number;
          sender_id: number;
          receiver_id: number;
          project_id?: number | null;
          message?: string | null;
          status?: string;
          created_at?: string;
          responded_at?: string | null;
        };
        Update: {
          connection_id?: number;
          sender_id?: number;
          receiver_id?: number;
          project_id?: number | null;
          message?: string | null;
          status?: string;
          created_at?: string;
          responded_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_connections_sender";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "fk_connections_receiver";
            columns: ["receiver_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "fk_connections_project";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["project_id"];
          },
        ];
      };
      ratings: {
        Row: {
          rating_id: number;
          rater_id: number;
          rated_user_id: number;
          project_id: number;
          overall_stars: number;
          communication: number;
          punctuality: number;
          technical_skill: number;
          teamwork: number;
          comment: string;
          created_at: string;
        };
        Insert: {
          rating_id?: number;
          rater_id: number;
          rated_user_id: number;
          project_id: number;
          overall_stars: number;
          communication: number;
          punctuality: number;
          technical_skill: number;
          teamwork: number;
          comment: string;
          created_at?: string;
        };
        Update: {
          rating_id?: number;
          rater_id?: number;
          rated_user_id?: number;
          project_id?: number;
          overall_stars?: number;
          communication?: number;
          punctuality?: number;
          technical_skill?: number;
          teamwork?: number;
          comment?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_ratings_rater";
            columns: ["rater_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "fk_ratings_rated";
            columns: ["rated_user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "fk_ratings_project";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["project_id"];
          },
        ];
      };
      project_reviews: {
        Row: {
          review_id: number;
          project_id: number;
          reviewer_id: number;
          stars: number;
          comment: string | null;
          created_at: string;
        };
        Insert: {
          review_id?: number;
          project_id: number;
          reviewer_id: number;
          stars: number;
          comment?: string | null;
          created_at?: string;
        };
        Update: {
          review_id?: number;
          project_id?: number;
          reviewer_id?: number;
          stars?: number;
          comment?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_project_reviews_proj";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["project_id"];
          },
          {
            foreignKeyName: "fk_project_reviews_user";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
        ];
      };
      notifications: {
        Row: {
          notification_id: number;
          user_id: number;
          type: string;
          content: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          notification_id?: number;
          user_id: number;
          type: string;
          content: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          notification_id?: number;
          user_id?: number;
          type?: string;
          content?: string;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_notifications_user";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
        ];
      };
      tasks: {
        Row: {
          task_id: number;
          project_id: number;
          title: string;
          description: string | null;
          status: string;
          priority: string;
          assignee_id: number | null;
          created_by: number | null;
          due_date: string | null;
          position: number;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          task_id?: number;
          project_id: number;
          title: string;
          description?: string | null;
          status?: string;
          priority?: string;
          assignee_id?: number | null;
          created_by?: number | null;
          due_date?: string | null;
          position: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          task_id?: number;
          project_id?: number;
          title?: string;
          description?: string | null;
          status?: string;
          priority?: string;
          assignee_id?: number | null;
          created_by?: number | null;
          due_date?: string | null;
          position?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_tasks_project";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["project_id"];
          },
          {
            foreignKeyName: "fk_tasks_created_by";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "fk_tasks_assignee_is_member";
            columns: ["project_id", "assignee_id"];
            isOneToOne: false;
            referencedRelation: "project_members";
            referencedColumns: ["project_id", "user_id"];
          },
        ];
      };
      task_activity: {
        Row: {
          activity_id: number;
          project_id: number;
          task_id: number;
          task_title: string;
          actor_id: number | null;
          action: string;
          from_value: string | null;
          to_value: string | null;
          created_at: string;
        };
        Insert: {
          activity_id?: number;
          project_id: number;
          task_id: number;
          task_title: string;
          actor_id?: number | null;
          action: string;
          from_value?: string | null;
          to_value?: string | null;
          created_at?: string;
        };
        Update: {
          activity_id?: number;
          project_id?: number;
          task_id?: number;
          task_title?: string;
          actor_id?: number | null;
          action?: string;
          from_value?: string | null;
          to_value?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_task_activity_project";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["project_id"];
          },
          {
            foreignKeyName: "fk_task_activity_actor";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["user_id"];
          },
        ];
      };
    };
    Views: {
      v_user_avg_rating: {
        Row: {
          user_id: number;
          first_name: string;
          last_name: string;
          rating_count: number;
          avg_overall: number | null;
          avg_communication: number | null;
          avg_punctuality: number | null;
          avg_technical: number | null;
          avg_teamwork: number | null;
        };
        Relationships: [];
      };
      v_showcase: {
        Row: {
          project_id: number;
          title: string;
          description: string;
          link: string | null;
          captain_name: string;
          team_members: string | null;
          skills: string | null;
          avg_review: number | null;
        };
        Relationships: [];
      };
      v_friends: {
        Row: {
          user_id_1: number;
          user_id_2: number;
        };
        Relationships: [];
      };
      v_match_scores: {
        Row: {
          user_id: number;
          project_id: number;
          title: string;
          matched_skills: number;
          needed_skills: number;
          match_score: number | null;
        };
        Relationships: [];
      };
      v_platform_stats: {
        Row: {
          total_users: number;
          total_projects: number;
          total_connections: number;
          total_ratings: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      [_ in never]: never;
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

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "orbyt">];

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
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
  orbyt: {
    Enums: {},
  },
} as const;
