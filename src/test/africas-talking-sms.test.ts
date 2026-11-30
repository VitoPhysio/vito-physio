import { describe, expect, it } from "vitest";
import {
  buildAfricaTalkingForm,
  isAfricaTalkingAccepted,
  readAuthSmsDetails,
  unwrapSupabaseHookSecret,
} from "../../supabase/functions/_shared/africas-talking-sms";

describe("Africa's Talking SMS hook helpers", () => {
  it("unwraps the Supabase hook secret prefix", () => {
    expect(unwrapSupabaseHookSecret("v1,whsec_c2VjcmV0")).toBe("c2VjcmV0");
    expect(unwrapSupabaseHookSecret("c2VjcmV0")).toBe("c2VjcmV0");
    expect(() => unwrapSupabaseHookSecret(" ")).toThrow(/empty/i);
  });

  it("prefers the requested SMS phone and accepts the Supabase user phone fallback", () => {
    expect(
      readAuthSmsDetails({
        user: { phone: "+256772111222" },
        sms: { phone: "256772333444", otp: "123456" },
      }),
    ).toEqual({ phone: "+256772333444", otp: "123456" });
    expect(
      readAuthSmsDetails({ user: { phone: "+256772111222" }, sms: { otp: "654321" } }),
    ).toEqual({
      phone: "+256772111222",
      otp: "654321",
    });
  });

  it("rejects malformed phone numbers and codes", () => {
    expect(() =>
      readAuthSmsDetails({ user: { phone: "0772123456" }, sms: { otp: "123456" } }),
    ).toThrow();
    expect(() =>
      readAuthSmsDetails({ user: { phone: "+256772123456" }, sms: { otp: "12x456" } }),
    ).toThrow();
    expect(() =>
      readAuthSmsDetails({ user: { phone: "+256772123456" }, sms: { otp: "123456789" } }),
    ).toThrow();
  });

  it("uses the shared default sender by omitting the optional from field", () => {
    const form = buildAfricaTalkingForm("vito-prod", "+256772123456", "123456");
    expect(form.get("username")).toBe("vito-prod");
    expect(form.get("to")).toBe("+256772123456");
    expect(form.get("message")).toContain("123456");
    expect(form.has("from")).toBe(false);
    expect(form.has("senderId")).toBe(false);
  });

  it.each([100, 101, 102])("accepts Africa's Talking status %i", (statusCode) => {
    expect(isAfricaTalkingAccepted({ SMSMessageData: { Recipients: [{ statusCode }] } })).toBe(
      true,
    );
  });

  it("rejects provider error statuses and malformed response shapes", () => {
    expect(isAfricaTalkingAccepted({ SMSMessageData: { Recipients: [{ statusCode: 405 }] } })).toBe(
      false,
    );
    expect(isAfricaTalkingAccepted({ SMSMessageData: { Recipients: [] } })).toBe(false);
    expect(isAfricaTalkingAccepted(null)).toBe(false);
  });
});
