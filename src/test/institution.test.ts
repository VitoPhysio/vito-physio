import { describe, expect, it } from "vitest";
import {
  canEnterInstitutionWorkspace,
  institutionPermissions,
  normalizeSection,
  parseSports,
  orderByLastOpened,
  groupMembers,
  assignableCoaches,
  pickInitialInstitution,
} from "@/lib/institution";

describe("Institution workspace rules", () => {
  it("lets administrators and coaches enter the institution workspace", () => {
    expect(canEnterInstitutionWorkspace(["school_admin"])).toBe(true);
    expect(canEnterInstitutionWorkspace(["coach"])).toBe(true);
  });

  it("keeps athletes and parents out of the institution workspace", () => {
    expect(canEnterInstitutionWorkspace(["athlete"])).toBe(false);
    expect(canEnterInstitutionWorkspace(["parent"])).toBe(false);
  });

  it("gives only institution administrators management permissions", () => {
    expect(institutionPermissions("school_admin").reviewRequests).toBe(true);
    expect(institutionPermissions("coach").reviewRequests).toBe(false);
    expect(institutionPermissions("coach").editProfile).toBe(false);
    expect(institutionPermissions("coach").viewOverview).toBe(true);
    expect(institutionPermissions(null).viewOverview).toBe(false);
  });

  it("opens a single institution directly but lets multi-institution users choose", () => {
    expect(pickInitialInstitution(["a"])).toBe("a");
    expect(pickInitialInstitution(["a", "b"])).toBeNull();
    expect(pickInitialInstitution([])).toBeNull();
  });

  it("lists the last-opened institution first", () => {
    expect(orderByLastOpened([{ id: "a" }, { id: "b" }], "b").map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("removes duplicate and empty sports", () => {
    expect(parseSports("Football, football ,  Netball,,")).toEqual(["Football", "Netball"]);
  });

  it("falls back to the overview for unknown sections", () => {
    expect(normalizeSection("settings")).toBe("settings");
    expect(normalizeSection("hack")).toBe("overview");
  });

  const people = [
    { user_id: "a", role: "school_admin", status: "active" },
    { user_id: "c", role: "coach", status: "active" },
    { user_id: "s", role: "coach", status: "suspended" },
  ];

  it("lists administrators, coaches and suspended members apart", () => {
    const groups = groupMembers(people);
    expect(groups.map((g) => [g.key, g.members.map((m) => m.user_id)])).toEqual([
      ["administrators", ["a"]],
      ["coaches", ["c"]],
      ["suspended", ["s"]],
    ]);
    expect(groupMembers(people.slice(0, 2)).map((g) => g.key)).toEqual(["administrators", "coaches"]);
  });

  it("offers only active coaches for a team, keeping the coach it already has", () => {
    expect(assignableCoaches(people).map((m) => m.user_id)).toEqual(["c"]);
    expect(assignableCoaches(people, "a").map((m) => m.user_id)).toEqual(["a", "c"]);
  });
});
