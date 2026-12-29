export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  devhorizon: {
    Tables: {
      questions: {
        Row: {
          id: string;
          talk: string;
          user_id: string;
          name: string;
          body: string;
          at: string;
        };
        Insert: {
          id?: string;
          talk: string;
          user_id: string;
          name: string;
          body: string;
          at?: string;
        };
        Update: {
          id?: string;
          talk?: string;
          user_id?: string;
          name?: string;
          body?: string;
          at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'questions_talk_fkey';
            columns: ['talk'];
            isOneToOne: false;
            referencedRelation: 'talks';
            referencedColumns: ['slug'];
          },
        ];
      };
      speakers: {
        Row: {
          slug: string;
          position: number;
          name_en: string;
          name_ar: string;
          role_en: string;
          role_ar: string;
          company: string;
          bio_en: string;
          bio_ar: string;
          is_featured: boolean;
        };
        Insert: {
          slug: string;
          position: number;
          name_en: string;
          name_ar: string;
          role_en: string;
          role_ar: string;
          company: string;
          bio_en: string;
          bio_ar: string;
          is_featured?: boolean;
        };
        Update: {
          slug?: string;
          position?: number;
          name_en?: string;
          name_ar?: string;
          role_en?: string;
          role_ar?: string;
          company?: string;
          bio_en?: string;
          bio_ar?: string;
          is_featured?: boolean;
        };
        Relationships: [];
      };
      stars: {
        Row: {
          user_id: string;
          talk: string;
        };
        Insert: {
          user_id: string;
          talk: string;
        };
        Update: {
          user_id?: string;
          talk?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'stars_talk_fkey';
            columns: ['talk'];
            isOneToOne: false;
            referencedRelation: 'talks';
            referencedColumns: ['slug'];
          },
        ];
      };
      talks: {
        Row: {
          slug: string;
          speaker: string;
          day: number;
          track: 'keynote' | 'frontend' | 'performance' | 'accessibility' | 'tooling';
          starts_at: string;
          ends_at: string;
          room: string;
          title_en: string;
          title_ar: string;
          description_en: string;
          description_ar: string;
          is_highlight: boolean;
        };
        Insert: {
          slug: string;
          speaker: string;
          day: number;
          track: 'keynote' | 'frontend' | 'performance' | 'accessibility' | 'tooling';
          starts_at: string;
          ends_at: string;
          room: string;
          title_en: string;
          title_ar: string;
          description_en: string;
          description_ar: string;
          is_highlight?: boolean;
        };
        Update: {
          slug?: string;
          speaker?: string;
          day?: number;
          track?: 'keynote' | 'frontend' | 'performance' | 'accessibility' | 'tooling';
          starts_at?: string;
          ends_at?: string;
          room?: string;
          title_en?: string;
          title_ar?: string;
          description_en?: string;
          description_ar?: string;
          is_highlight?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'talks_speaker_fkey';
            columns: ['speaker'];
            isOneToOne: false;
            referencedRelation: 'speakers';
            referencedColumns: ['slug'];
          },
        ];
      };
      tickets: {
        Row: {
          number: number;
          code: string;
          user_id: string;
          name: string;
          role: string;
          created_at: string;
        };
        Insert: {
          number: number;
          code: string;
          user_id: string;
          name: string;
          role: string;
          created_at?: string;
        };
        Update: {
          number?: number;
          code?: string;
          user_id?: string;
          name?: string;
          role?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      votes: {
        Row: {
          question: string;
          user_id: string;
        };
        Insert: {
          question: string;
          user_id: string;
        };
        Update: {
          question?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'votes_question_fkey';
            columns: ['question'];
            isOneToOne: false;
            referencedRelation: 'questions';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      ask: {
        Args: { p_talk: string; p_name: string; p_body: string };
        Returns: undefined;
      };
      claim: {
        Args: { p_name: string; p_role: string };
        Returns: string;
      };
      questions_of: {
        Args: { p_talk: string };
        Returns: {
          id: string;
          name: string;
          body: string;
          votes: number;
          is_voted: boolean;
          is_mine: boolean;
        }[];
      };
      star: {
        Args: { p_talk: string };
        Returns: undefined;
      };
      ticket: {
        Args: { p_code: string };
        Returns: {
          number: number;
          code: string;
          name: string;
          role: string;
        }[];
      };
      tickets_left: {
        Args: never;
        Returns: number;
      };
      unask: {
        Args: { p_question: string };
        Returns: undefined;
      };
      vote: {
        Args: { p_question: string };
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
