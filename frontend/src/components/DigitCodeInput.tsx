import { useRef } from "react";

interface DigitCodeInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

export function DigitCodeInput({ id, label, value, onChange, hint }: DigitCodeInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  function updateDigit(index: number, rawValue: string) {
    const digits = rawValue.replace(/\D/g, "");
    const next = value.padEnd(6, " ").slice(0, 6).split("");
    if (!digits) {
      next[index] = " ";
      onChange(next.join(""));
      return;
    }

    const acceptedDigits = digits.slice(0, 6 - index).split("");
    acceptedDigits.forEach((digit, offset) => {
      next[index + offset] = digit;
    });
    onChange(next.join(""));
    refs.current[Math.min(index + digits.length, 5)]?.focus();
  }

  return <div className="field digit-code-field">
    <span>{label}</span>
    <div className="digit-code-inputs" role="group" aria-label={label}>
      {Array.from({ length: 6 }, (_, index) => (
        <input
          key={`${id}-${index}`}
          ref={(input) => { refs.current[index] = input; }}
          id={`${id}-${index + 1}`}
          className="digit-code-input"
          aria-label={`Chiffre ${index + 1} sur 6`}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          inputMode="numeric"
          maxLength={6}
          pattern="[0-9]*"
          required
          type="text"
          value={value[index]?.trim() ?? ""}
          onChange={(event) => updateDigit(index, event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Backspace" && !value[index]?.trim() && index > 0) {
              refs.current[index - 1]?.focus();
            }
          }}
          onPaste={(event) => {
            const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6 - index);
            if (!digits) return;
            event.preventDefault();
            updateDigit(index, digits);
          }}
        />
      ))}
    </div>
    {hint && <small className="field-hint">{hint}</small>}
  </div>;
}
