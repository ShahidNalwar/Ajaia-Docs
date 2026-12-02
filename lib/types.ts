import type { JSONContent } from "@tiptap/react";
import type { Role } from "@/lib/permissions";

export interface DocumentRecord {
  id: string;
  owner_id: string;
  title: string;
  content: JSONContent;
  updated_at: string;
  created_at: string;
}

export interface DashboardDocument {
  id: string;
  title: string;
  updated_at: string;
  owner_name: string;
  role: Exclude<Role, null>;
}
