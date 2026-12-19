import { describe, expect, it } from "vitest";
import { PROFESSIONAL_CATEGORIES, professionalCategoryInput } from "@/lib/professional-category";
import { validateProfessionalCategory } from "@/lib/member-profile";

describe("clinician professional categories", () => {
  it.each(PROFESSIONAL_CATEGORIES)("accepts %s for signup and existing clinician settings", (category) => {
    expect(professionalCategoryInput.parse(category)).toBe(category);
    expect(validateProfessionalCategory(["clinical_professional"], category)).toBe(category);
    expect(validateProfessionalCategory(["clinical_supervisor"], category)).toBe(category);
  });
  it("requires a category for clinician registration", () => {
    expect(professionalCategoryInput.safeParse("").success).toBe(false);
    expect(professionalCategoryInput.safeParse(undefined).success).toBe(false);
  });
  it("requires a category when an existing clinician saves their profile", () => {
    expect(() => validateProfessionalCategory(["clinical_professional"], undefined)).toThrow();
  });
  it("rejects unknown categories", () => {
    expect(professionalCategoryInput.safeParse("super_admin").success).toBe(false);
  });
  it("does not let non-clinicians assign a category or change roles", () => {
    expect(() => validateProfessionalCategory(["coach"], "Physiotherapist")).toThrow();
    expect(validateProfessionalCategory(["coach"], undefined)).toBeUndefined();
  });
});