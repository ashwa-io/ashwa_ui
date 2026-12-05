import type React from 'react';

import { FormField } from '@/components/molecule/FormField';
import { ColorPickerPanel, type ColorFormat } from '@/components/ui/color-picker/color-picker';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { FieldBaseProps } from '@/lib/types';
import { cn } from '@/lib/utils';

import { normalizeHex } from './colorHex';

const HEX_ONLY: readonly ColorFormat[] = ['hex'];

export interface ColorInputProps extends FieldBaseProps {
  /** 6-digit hex, e.g. '#1a73e8' (orgs.primaryColor), '' for none, or the text being typed. */
  value: string;
  /**
   * A valid 6-digit hex arrives normalized ('#1a73e8'); anything else arrives as typed, so the
   * form's validation can flag it (e.g. `validate: v => /^#[0-9a-f]{6}$/.test(v) || '…'`).
   */
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  ref?: React.Ref<HTMLInputElement>;
}

export const ColorInput: React.FC<ColorInputProps> = props => {
  const {
    label,
    hideLabel,
    description,
    error,
    required,
    disabled,
    id,
    'data-testid': testId,
    value,
    onChange,
    onBlur,
    name,
    ref,
  } = props;
  const hex = normalizeHex(value);
  const handleText = (next: string) => onChange(normalizeHex(next) ?? next);

  return (
    <FormField
      label={label}
      hideLabel={hideLabel}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      id={id}
      data-testid={testId}
    >
      {control => (
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger
              aria-label={`${label} picker`}
              disabled={control.disabled}
              // No colour yet: a dashed ring reads as unset, a filled swatch as a choice.
              className={cn(
                'focus-visible:ring-ring/50 size-8 shrink-0 cursor-pointer rounded-full border outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50',
                hex ? 'border-foreground/15' : 'border-input border-dashed'
              )}
              style={hex ? { backgroundColor: hex } : undefined}
            />
            <PopoverContent
              align="start"
              aria-label={`${label} picker`}
              className="w-auto gap-0 rounded-xl bg-transparent p-0 ring-0"
            >
              <ColorPickerPanel
                color={hex ?? undefined}
                formats={HEX_ONLY}
                onChange={handleText}
                labels={{ panel: `${label} picker`, value: `${label} hex` }}
              />
            </PopoverContent>
          </Popover>
          <Input
            ref={ref}
            id={control.id}
            aria-describedby={control['aria-describedby']}
            aria-invalid={control['aria-invalid']}
            aria-required={control['aria-required']}
            disabled={control.disabled}
            name={name}
            value={value}
            spellCheck={false}
            autoComplete="off"
            onChange={event => handleText(event.target.value)}
            onBlur={onBlur}
          />
        </div>
      )}
    </FormField>
  );
};
