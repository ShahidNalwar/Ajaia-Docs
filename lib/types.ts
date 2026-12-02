import type { Role } from "@/lib/permissions";
import type { DocumentRow } from "@/lib/supabase/database.types";

export type DocumentRecord = DocumentRow;

export interface DashboardDocument {
  id: string;
  title: string;
  updated_at: string;
  owner_name: string;
  role: Exclude<Role, null>;
}
