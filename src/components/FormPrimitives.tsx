import { AlertCircle, Check } from 'lucide-react';
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

interface FieldWrapperProps {
  number?: string;
  label: string;
  required?: boolean;
  helper?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export function FieldWrapper({
  number,
  label,
  required,
  helper,
  error,
  htmlFor,
  children,
  className = '',
}: FieldWrapperProps) {
  return (
    <div className={`space-y-2 ${className}`}>
      <label
        htmlFor={htmlFor}
        className="block text-[15px] font-medium text-[#0A0A0C] leading-snug"
      >
        {number && (
          <span className="font-mono text-xs text-[#AE0A09] mr-2 tabular-nums">
            {number}.
          </span>
        )}
        <span>{label}</span>
        {required && (
          <span className="text-[#AE0A09] ml-1" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {helper && (
        <p className="text-xs text-zinc-500 leading-relaxed">{helper}</p>
      )}
      {error && (
        <p
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-[#AE0A09] pt-0.5"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function TextInput({ hasError, className = '', ...props }: TextInputProps) {
  return (
    <input
      {...props}
      className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#0A0A0C] placeholder:text-zinc-400 bg-white border transition-colors duration-150 focus:outline-none focus:ring-2 ${
        hasError
          ? 'border-[#AE0A09] focus:border-[#AE0A09] focus:ring-[#AE0A09]/15'
          : 'border-zinc-300 hover:border-zinc-400 focus:border-[#0A0A0C] focus:ring-[#AE0A09]/12'
      } ${className}`}
    />
  );
}

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export function TextArea({ hasError, className = '', ...props }: TextAreaProps) {
  return (
    <textarea
      {...props}
      className={`w-full px-3.5 py-3 text-sm text-[#0A0A0C] placeholder:text-zinc-400 bg-white border transition-colors duration-150 resize-y leading-relaxed focus:outline-none focus:ring-2 ${
        hasError
          ? 'border-[#AE0A09] focus:border-[#AE0A09] focus:ring-[#AE0A09]/15'
          : 'border-zinc-300 hover:border-zinc-400 focus:border-[#0A0A0C] focus:ring-[#AE0A09]/12'
      } ${className}`}
    />
  );
}

interface CheckboxGridProps {
  name: string;
  options: readonly string[];
  selected: string[];
  onChange: (next: string[]) => void;
  columns?: 1 | 2;
  hasError?: boolean;
}

export function CheckboxGrid({
  name,
  options,
  selected,
  onChange,
  columns = 2,
  hasError,
}: CheckboxGridProps) {
  const toggle = (option: string) => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  return (
    <fieldset className={`grid gap-2.5 ${columns === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
      <legend className="sr-only">{name}</legend>
      {options.map((option) => {
        const checked = selected.includes(option);
        return (
          <label
            key={option}
            className={`group flex items-start gap-3 px-3.5 py-3 min-h-[44px] border cursor-pointer transition-colors duration-150 select-none ${
              checked
                ? 'border-[#AE0A09] bg-[#AE0A09]/[0.035] text-[#0A0A0C]'
                : hasError
                  ? 'border-[#AE0A09]/45 bg-white hover:border-[#AE0A09]'
                  : 'border-zinc-200 bg-white hover:border-zinc-400 text-zinc-700'
            }`}
          >
            <input
              type="checkbox"
              name={name}
              value={option}
              checked={checked}
              onChange={() => toggle(option)}
              className="sr-only peer"
            />
            <span
              aria-hidden="true"
              className={`mt-0.5 w-4 h-4 shrink-0 border flex items-center justify-center transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-[#AE0A09] peer-focus-visible:ring-offset-1 ${
                checked
                  ? 'bg-[#AE0A09] border-[#AE0A09] text-white'
                  : 'border-zinc-300 bg-white group-hover:border-zinc-500'
              }`}
            >
              {checked && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
            <span className="text-sm leading-snug">{option}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

interface RadioGroupProps {
  name: string;
  options: readonly string[];
  value: string;
  onChange: (next: string) => void;
  layout?: 'row' | 'grid' | 'stack';
  hasError?: boolean;
}

export function RadioGroup({
  name,
  options,
  value,
  onChange,
  layout = 'row',
  hasError,
}: RadioGroupProps) {
  const layoutClass =
    layout === 'stack'
      ? 'grid grid-cols-1 gap-2'
      : layout === 'grid'
        ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5'
        : 'flex flex-wrap gap-2.5';

  return (
    <fieldset className={layoutClass}>
      <legend className="sr-only">{name}</legend>
      {options.map((option) => {
        const active = value === option;
        return (
          <label
            key={option}
            className={`group flex items-center gap-2.5 px-4 py-2.5 min-h-[44px] border cursor-pointer transition-colors duration-150 select-none ${
              active
                ? 'border-[#0A0A0C] bg-[#0A0A0C] text-white'
                : hasError
                  ? 'border-[#AE0A09]/50 bg-white text-zinc-700 hover:border-[#AE0A09]'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={active}
              onChange={() => onChange(option)}
              className="sr-only peer"
            />
            <span
              aria-hidden="true"
              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#AE0A09] peer-focus-visible:ring-offset-1 ${
                active ? 'border-white' : 'border-zinc-400 group-hover:border-zinc-600'
              }`}
            >
              {active && <span className="w-1.5 h-1.5 rounded-full bg-[#F79B0C]" />}
            </span>
            <span className="text-sm font-medium leading-snug">{option}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
