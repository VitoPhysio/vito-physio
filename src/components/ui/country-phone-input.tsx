import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

const COUNTRIES = [
  { code: "256", name: "Uganda" },
  { code: "254", name: "Kenya" },
  { code: "255", name: "Tanzania" },
  { code: "250", name: "Rwanda" },
  { code: "257", name: "Burundi" },
  { code: "211", name: "South Sudan" },
  { code: "20", name: "Egypt" },
  { code: "212", name: "Morocco" },
  { code: "213", name: "Algeria" },
  { code: "220", name: "The Gambia" },
  { code: "221", name: "Senegal" },
  { code: "222", name: "Mauritania" },
  { code: "223", name: "Mali" },
  { code: "224", name: "Guinea" },
  { code: "225", name: "Côte d’Ivoire" },
  { code: "227", name: "Niger" },
  { code: "228", name: "Togo" },
  { code: "231", name: "Liberia" },
  { code: "232", name: "Sierra Leone" },
  { code: "237", name: "Cameroon" },
  { code: "241", name: "Gabon" },
  { code: "244", name: "Angola" },
  { code: "249", name: "Sudan" },
  { code: "243", name: "DR Congo" },
  { code: "251", name: "Ethiopia" },
  { code: "252", name: "Somalia" },
  { code: "258", name: "Mozambique" },
  { code: "260", name: "Zambia" },
  { code: "263", name: "Zimbabwe" },
  { code: "264", name: "Namibia" },
  { code: "265", name: "Malawi" },
  { code: "267", name: "Botswana" },
  { code: "351", name: "Portugal" },
  { code: "353", name: "Ireland" },
  { code: "358", name: "Finland" },
  { code: "33", name: "France" },
  { code: "34", name: "Spain" },
  { code: "39", name: "Italy" },
  { code: "49", name: "Germany" },
  { code: "61", name: "Australia" },
  { code: "62", name: "Indonesia" },
  { code: "63", name: "Philippines" },
  { code: "65", name: "Singapore" },
  { code: "81", name: "Japan" },
  { code: "82", name: "South Korea" },
  { code: "86", name: "China" },
  { code: "90", name: "Türkiye" },
  { code: "92", name: "Pakistan" },
  { code: "966", name: "Saudi Arabia" },
  { code: "974", name: "Qatar" },
  { code: "233", name: "Ghana" },
  { code: "234", name: "Nigeria" },
  { code: "27", name: "South Africa" },
  { code: "44", name: "United Kingdom" },
  { code: "1", name: "United States / Canada" },
  { code: "91", name: "India" },
  { code: "971", name: "United Arab Emirates" },
] as const;

function splitPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const match = [...COUNTRIES]
    .sort((a, b) => b.code.length - a.code.length)
    .find(({ code }) => digits.startsWith(code));
  if (value.trim().startsWith("+") && match) {
    return { countryCode: match.code, nationalNumber: digits.slice(match.code.length).replace(/^0+/, "") };
  }
  if (match && digits.startsWith(match.code) && digits.length > match.code.length + 6) {
    return { countryCode: match.code, nationalNumber: digits.slice(match.code.length).replace(/^0+/, "") };
  }
  return { countryCode: "256", nationalNumber: digits.replace(/^0+/, "") };
}

function normalizePhoneNumber(countryCode: string, nationalNumber: string) {
  const digits = nationalNumber.replace(/\D/g, "").replace(/^0+/, "");
  return digits ? `+${countryCode}${digits}` : "";
}

export function CountryPhoneInput({
  id,
  name,
  value,
  defaultValue,
  onChange,
  required = false,
  disabled = false,
  maxLength = 18,
  className,
}: {
  id: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  maxLength?: number;
  className?: string;
}) {
  const initial = splitPhone(value ?? defaultValue ?? "");
  const initialRef = useRef(initial);
  const [countryCode, setCountryCode] = useState(initial.countryCode);
  const [nationalNumber, setNationalNumber] = useState(initial.nationalNumber);

  useEffect(() => {
    if (value === undefined) return;
    const parsed = splitPhone(value);
    setCountryCode(parsed.countryCode);
    setNationalNumber(parsed.nationalNumber);
  }, [value]);

  useEffect(() => {
    if (value !== undefined) return;
    const form = document.getElementById(id)?.closest("form");
    if (!form) return;
    const reset = () => {
      setCountryCode(initialRef.current.countryCode);
      setNationalNumber(initialRef.current.nationalNumber);
    };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [id, value]);

  function update(nextCode: string, nextNumber: string) {
    setCountryCode(nextCode);
    setNationalNumber(nextNumber);
    onChange?.(normalizePhoneNumber(nextCode, nextNumber));
  }

  const fullNumber = normalizePhoneNumber(countryCode, nationalNumber);
  return (
    <div className={className}>
      <div className="flex gap-2">
        <select
          aria-label="Country calling code"
          className="h-10 max-w-[48%] rounded-md border border-input bg-background px-2 text-sm"
          value={countryCode}
          disabled={disabled}
          onChange={(event) => update(event.target.value, nationalNumber)}
        >
          {COUNTRIES.map((country, index) => (
            <option key={`${country.code}-${country.name}-${index}`} value={country.code}>
              +{country.code} · {country.name}
            </option>
          ))}
          {!COUNTRIES.some((country) => country.code === countryCode) && (
            <option value={countryCode}>+{countryCode} · Current</option>
          )}
        </select>
        <Input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={nationalNumber}
          onChange={(event) => update(countryCode, event.target.value.replace(/\D/g, ""))}
          required={required}
          disabled={disabled}
          maxLength={maxLength}
          placeholder="700 000 000"
          aria-label="Phone number"
        />
      </div>
      {name && <input type="hidden" name={name} value={fullNumber} />}
      <p className="mt-1 text-xs text-muted-foreground">
        Country code included: {fullNumber || `+${countryCode} …`}
      </p>
    </div>
  );
}
