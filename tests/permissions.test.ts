import { describe, expect, it } from "vitest";
import { can, getRole, type Action, type Role } from "@/lib/permissions";

describe("document permissions", () => {
  const actions: Action[] = ["read", "write", "share", "delete"];
  it.each<[Role, boolean[]]>([
    ["owner", [true, true, true, true]],
    ["editor", [true, true, false, false]],
    ["viewer", [true, false, false, false]],
    [null, [false, false, false, false]],
  ])("%s gets exactly the intended capabilities", (role, expected) => {
    expect(actions.map((action) => can(role, action))).toEqual(expected);
  });
  it("ownership takes precedence over a share", () => {
    expect(getRole("alice", "alice", "viewer")).toBe("owner");
    expect(getRole("bob", "alice", "editor")).toBe("editor");
    expect(getRole("carol", "alice")).toBeNull();
  });
});
