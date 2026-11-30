export interface AuthSmsPayload {
  user?: { phone?: unknown };
  sms?: { phone?: unknown; otp?: unknown };
}

export interface AuthSmsDetails {
  phone: string;
  otp: string;
}

export function unwrapSupabaseHookSecret(value: string): string {
  const secret = value.trim().replace(/^v1,whsec_/, "");
  if (!secret) throw new Error("Supabase Send SMS Hook secret is empty.");
  return secret;
}

export function readAuthSmsDetails(payload: unknown): AuthSmsDetails {
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid Supabase SMS hook payload.");
  }

  const event = payload as AuthSmsPayload;
  const rawPhone = event.sms?.phone ?? event.user?.phone;
  const rawOtp = event.sms?.otp;
  const phone = typeof rawPhone === "string" ? rawPhone.trim() : "";
  const normalizedPhone = phone.startsWith("+") ? phone : `+${phone}`;
  const otp = typeof rawOtp === "string" ? rawOtp.trim() : "";

  if (!/^\+[1-9]\d{6,14}$/.test(normalizedPhone) || !/^\d{4,8}$/.test(otp)) {
    throw new Error("Invalid phone number or verification code in Supabase hook payload.");
  }

  return { phone: normalizedPhone, otp };
}

export function buildAfricaTalkingForm(
  username: string,
  phone: string,
  otp: string,
): URLSearchParams {
  const form = new URLSearchParams();
  form.set("username", username);
  form.set("to", phone);
  form.set("message", `Your VITO Physio verification code is ${otp}. Do not share this code.`);
  // Leave `from` unset to use Africa's Talking's shared AFRICASTKNG sender.
  return form;
}

export function isAfricaTalkingAccepted(responseBody: unknown): boolean {
  if (!responseBody || typeof responseBody !== "object") return false;

  const smsMessageData = (responseBody as Record<string, unknown>)["SMSMessageData"];
  if (!smsMessageData || typeof smsMessageData !== "object") return false;

  const recipients = (smsMessageData as Record<string, unknown>)["Recipients"];
  if (!Array.isArray(recipients) || recipients.length !== 1) return false;

  const statusCode = Number((recipients[0] as Record<string, unknown> | null)?.["statusCode"]);
  return [100, 101, 102].includes(statusCode);
}
