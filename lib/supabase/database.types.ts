import type { JSONContent } from "@tiptap/react";

export type ProfileRow = {
  id: string;
  email: string;
  display_name: string;
};

export type DocumentRow = {
  id: string;
  owner_id: string;
  title: string;
  content: JSONContent;
  created_at: string;
  updated_at: string;
};

export type ShareRow = {
  id: string;
  document_id: string;
  user_id: string;
  role: "editor" | "viewer";
  created_at: string;
};

// Hand-maintained to match 001_init.sql; regenerate from Supabase for schema changes.
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: ProfileRow;
        Update: Partial<ProfileRow>;
        Relationships: [];
      };
      documents: {
        Row: DocumentRow;
        Insert: Pick<DocumentRow, "owner_id"> & Partial<Omit<DocumentRow, "owner_id">>;
        Update: Partial<DocumentRow>;
        Relationships: [];
      };
      document_shares: {
        Row: ShareRow;
        Insert: Pick<ShareRow, "document_id" | "user_id" | "role"> & Partial<Pick<ShareRow, "id" | "created_at">>;
        Update: Partial<ShareRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_doc_owner: { Args: { doc_id: string }; Returns: boolean };
      doc_role: { Args: { doc_id: string }; Returns: "editor" | "viewer" | null };
      can_read_profile: { Args: { profile_id: string }; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
