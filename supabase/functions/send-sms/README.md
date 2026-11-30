# Africa’s Talking SMS for Supabase Auth

This Edge Function is the HTTP target for Supabase Auth’s **Send SMS Hook**. Supabase generates and verifies the OTP; the function verifies the signed hook, then sends one SMS through Africa’s Talking. It uses the production legacy endpoint and omits the optional `from` field so Africa’s Talking uses its shared `AFRICASTKNG` sender. It does not use Twilio or send WhatsApp OTPs.

## Required Edge Function secrets

Set these in Supabase Edge Function secrets, not in source control or the client app:

- `AFRICASTALKING_USERNAME`: the live Africa’s Talking app username.
- `AFRICASTALKING_API_KEY`: the live Africa’s Talking API key.
- `SEND_SMS_HOOK_SECRETS`: the exact secret created for the Supabase HTTP Send SMS Hook, including its `v1,whsec_` prefix.

Example shape only (replace placeholders in the protected Supabase secret interface):

```sh
supabase secrets set AFRICASTALKING_USERNAME="<live-username>" AFRICASTALKING_API_KEY="<live-api-key>" SEND_SMS_HOOK_SECRETS="v1,whsec_<hook-secret>"
```

## Deploy and connect

1. Deploy `send-sms` to the intended Supabase project.
2. Add an HTTP **Send SMS Hook** in Supabase Authentication → Hooks, using `https://<project-ref>.supabase.co/functions/v1/send-sms`.
3. Copy the generated hook secret into the Edge Function secret `SEND_SMS_HOOK_SECRETS`.
4. Add the Africa’s Talking username and API key through Supabase’s protected Edge Function secret settings.
5. Enable Phone authentication only after the hook and required secrets are configured. Leave WhatsApp OTP off; the app’s separate WhatsApp consultation button is unrelated and remains available.
6. Before production OTP delivery, confirm Uganda delivery using the shared sender with Africa’s Talking and set Supabase Auth rate limits/CAPTCHA to reduce SMS abuse. Do not test by sending a code unless an operator has explicitly approved the real SMS and its charge.

The shared sender avoids registering a custom branded sender ID, but Africa’s Talking/carrier policies may affect production delivery. Its published Uganda basic-tier prices are UGX 25 per Airtel local SMS, UGX 27 per MTN local SMS, and UGX 35 for other listed telcos. These are usage charges; branded sender IDs have separate operator costs.
