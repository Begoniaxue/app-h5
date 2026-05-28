import React from 'react';
import { formatAmountInput, unformatAmountInput, parseAmountInput } from '../utils';

interface AmountInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  placeholder?: string;
}

export const AmountInput: React.FC<AmountInputProps> = ({
  value,
  onChange,
  error,
  placeholder = '0.00',
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    const unformatted = unformatAmountInput(inputValue);
    const parsed = parseAmountInput(unformatted);
    onChange(parsed);
  };

  const displayValue = formatAmountInput(value);

  return (
    <div className="w-full">
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-700">¥</span>
        <input
          type="text"
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder}
          className="w-full h-16 pl-12 pr-4 text-3xl font-bold text-right bg-transparent border-none outline-none"
        />
      </div>
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
};
