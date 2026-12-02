export type Role = "owner" | "editor" | "viewer" | null;
export type Action = "read" | "write" | "share" | "delete";

export function can(role: Role, action: Action): boolean {
  if (role === "owner") return true;
  if (role === "editor") return action === "read" || action === "write";
  return role === "viewer" && action === "read";
}

export function getRole(userId: string, ownerId: string, sharedRole?: "editor" | "viewer" | null): Role {
  return userId === ownerId ? "owner" : sharedRole ?? null;
}
