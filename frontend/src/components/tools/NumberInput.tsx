import { useState, type InputHTMLAttributes } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max'> {
  value: number;
  min: number;
  max: number;
  /** Called with a whole number between min and max. */
  onValue: (value: number) => void;
}

/**
 * Whole-number box that people can empty and type in freely. A number below the minimum is not used
 * while typing ("2" on the way to "20"); the box goes back to a valid number when it loses focus.
 */
export default function NumberInput({ value, min, max, onValue, onBlur, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      value={draft ?? value}
      onChange={(e) => {
        const n = Math.round(e.target.valueAsNumber);
        setDraft(e.target.value);
        if (n >= min) onValue(Math.min(max, n));
      }}
      onBlur={(e) => {
        const n = Math.round(e.target.valueAsNumber);
        setDraft(null);
        if (n < min) onValue(min);
        onBlur?.(e);
      }}
    />
  );
}
