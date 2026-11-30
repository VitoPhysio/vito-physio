import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";
import {
  buildAfricaTalkingForm,
  isAfricaTalkingAccepted,
  readAuthSmsDetails,
  unwrapSupabaseHookSecret,
} from "../_shared/africas-talking-sms.ts";

const json = (status: number, body: Record<string, unknown> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const failure = (status: number, code: string) => {
  // Never log the hook payload, OTP, phone number, credentials, or provider response body.
  console.error(`[send-sms] ${code}`);
  return json(status, {
    error: {
      http_code: status,
      message: "We could not send your verification code. Please try again shortly.",
    },
  });
};

Deno.serve(async (request) => {
  if (request.method !== "POST") return failure(405, "method_not_allowed");

  const username = Deno.env.get("AFRICASTALKING_USERNAME")?.trim() ?? "";
  const apiKey = Deno.env.get("AFRICASTALKING_API_KEY")?.trim() ?? "";
  const configuredHookSecret = Deno.env.get("SEND_SMS_HOOK_SECRETS")?.trim() ?? "";
  if (!username || !apiKey || !configuredHookSecret) {
    return failure(500, "required_secrets_missing");
  }

  let hookSecret: string;
  try {
    hookSecret = unwrapSupabaseHookSecret(configuredHookSecret);
  } catch {
    return failure(500, "hook_secret_invalid");
  }

  const rawPayload = await request.text();
  let event: unknown;
  try {
    event = new Webhook(hookSecret).verify(rawPayload, Object.fromEntries(request.headers));
  } catch {
    return failure(401, "hook_signature_invalid");
  }

  let phone: string;
  let otp: string;
  try {
    ({ phone, otp } = readAuthSmsDetails(event));
  } catch {
    return failure(400, "hook_payload_invalid");
  }

  const body = buildAfricaTalkingForm(username, phone, otp);
  let providerResponse: Response;
  try {
    providerResponse = await fetch("https://api.africastalking.com/version1/messaging", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
        apiKey,
      },
      body,
      signal: AbortSignal.timeout(3800),
    });
  } catch {
    return failure(503, "provider_request_failed");
  }

  if (!providerResponse.ok) {
    return failure(502, `provider_http_${providerResponse.status}`);
  }

  let providerBody: unknown;
  try {
    providerBody = await providerResponse.json();
  } catch {
    return failure(502, "provider_response_invalid");
  }

  if (!isAfricaTalkingAccepted(providerBody)) {
    return failure(502, "provider_did_not_accept_message");
  }

  return json(200);
});
