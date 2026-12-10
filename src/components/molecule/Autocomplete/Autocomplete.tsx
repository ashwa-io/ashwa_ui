import { useRef, useState } from 'react';
import type React from 'react';

import { SearchIcon, XIcon } from 'lucide-react';

import { Spinner } from '@/components/atomic/Spinner';
import { FormField } from '@/components/molecule/FormField';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox';
import { InputGroupAddon, InputGroupButton } from '@/components/ui/input-group';
import type { FieldBaseProps } from '@/lib/types';

// Text changes the primitive makes on its own. A pick is reported by us, before onSelect, so
// onSelect can still set other text; after every close it would also write the selected value's
// label, which is always empty here because the field holds no selection.
const PRIMITIVE_TEXT_SYNCS = new Set(['item-press', 'input-clear', 'none']);

// Same heights and radii as Select's trigger sizes.
const GROUP_SIZE = {
  sm: 'h-7 w-full rounded-[min(var(--radius-md),10px)]',
  md: 'w-full',
} as const;

export interface AutocompleteProps<T> extends FieldBaseProps {
  /** Suggestions for the current text, already matched by the caller (e.g. a server search). Shown as given. */
  items: T[];
  /** Unique per item. */
  getItemKey: (item: T) => string;
  /** Plain text for the row, and what the field shows once the item is picked. */
  getItemLabel: (item: T) => string;
  /** A richer row, such as an avatar and two lines. The label is shown when left out. */
  renderItem?: (item: T) => React.ReactNode;
  /** The typed text. */
  inputValue: string;
  /** Typing, the clear button, Escape on a closed list, and a pick (with the item's label). */
  onInputValueChange: (value: string) => void;
  /** A click or Enter on a suggestion. Runs after onInputValueChange gets the label. */
  onSelect: (item: T) => void;
  /**
   * A search is pending. Set it as soon as the text changes, debounce included, so "No results"
   * never shows for text that has not been searched yet.
   */
  loading?: boolean;
  placeholder?: string;
  /** Shown when a finished search found nothing. */
  emptyText?: string;
  /** Shown while loading with nothing to list yet. */
  loadingText?: string;
  /** Characters to type before suggestions show. 0 lists items for empty text too. */
  minChars?: number;
  /** Shown while fewer than minChars are typed, when minChars is 2 or more. */
  minCharsText?: string;
  size?: 'sm' | 'md';
  ref?: React.Ref<HTMLInputElement>;
}

/** Type, see suggestions, pick one. Matching is the caller's job (e.g. a debounced server search). */
export const Autocomplete = <T,>(props: AutocompleteProps<T>) => {
  const {
    label,
    hideLabel,
    description,
    error,
    required,
    disabled,
    id,
    'data-testid': testId,
    items,
    getItemKey,
    getItemLabel,
    renderItem,
    inputValue,
    onInputValueChange,
    onSelect,
    loading = false,
    placeholder,
    emptyText = 'No results',
    loadingText = 'Searching…',
    minChars = 1,
    minCharsText = `Type at least ${minChars} characters`,
    size = 'md',
    ref,
  } = props;
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  const tooShort = inputValue.trim().length < minChars;
  const shown = tooShort ? [] : items;
  let status: string | null = null;
  if (tooShort) {
    status = minChars > 1 ? minCharsText : null;
  } else if (items.length === 0) {
    status = loading ? loadingText : emptyText;
  }
  // Nothing typed and nothing to say: an empty popup would only cover the page.
  const hasContent = shown.length > 0 || status !== null;

  const clear = () => {
    onInputValueChange('');
    anchorRef.current?.querySelector('input')?.focus();
  };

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
        <Combobox
          items={shown}
          // The caller already matched the items to the text.
          filter={null}
          // A search box, not a picker: it never holds a selection, so each pick is reported once.
          value={null}
          onValueChange={item => {
            if (item === null) return;
            onInputValueChange(getItemLabel(item));
            onSelect(item);
          }}
          inputValue={inputValue}
          onInputValueChange={(next, details) => {
            if (PRIMITIVE_TEXT_SYNCS.has(details.reason)) {
              details.cancel();
              return;
            }
            onInputValueChange(next);
          }}
          itemToStringLabel={getItemLabel}
          isItemEqualToValue={(a, b) => getItemKey(a) === getItemKey(b)}
          open={open && hasContent}
          onOpenChange={setOpen}
          // Enter picks the first suggestion straight after typing.
          autoHighlight
          disabled={control.disabled}
        >
          <div ref={anchorRef}>
            <ComboboxInput
              ref={ref}
              id={control.id}
              // While the list is open the primitive hides everything outside it but the input from
              // screen readers, the label included; a direct reference still names the input.
              aria-labelledby={control.labelId}
              aria-describedby={control['aria-describedby']}
              aria-invalid={control['aria-invalid']}
              aria-required={control['aria-required']}
              disabled={control.disabled}
              placeholder={placeholder}
              showTrigger={false}
              className={GROUP_SIZE[size]}
            >
              <InputGroupAddon>
                <SearchIcon aria-hidden />
              </InputGroupAddon>
              {(loading || (inputValue !== '' && !control.disabled)) && (
                <InputGroupAddon align="inline-end">
                  {loading && <Spinner size="sm" label={loadingText} />}
                  {inputValue !== '' && !control.disabled && (
                    // A mouse shortcut, like the primitive's own clear: keyboard users press Escape.
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Clear"
                      tabIndex={-1}
                      // Keeps focus, and so the list, in the input.
                      onMouseDown={event => event.preventDefault()}
                      onClick={clear}
                    >
                      <XIcon aria-hidden />
                    </InputGroupButton>
                  )}
                </InputGroupAddon>
              )}
            </ComboboxInput>
          </div>
          {/* Anchored to the whole field, so the list is exactly as wide as the input. */}
          <ComboboxContent anchor={anchorRef} sideOffset={4}>
            <ComboboxEmpty>{status}</ComboboxEmpty>
            <ComboboxList>
              {(item: T) => (
                // Never selected, so the primitive's tick never shows: no room kept for it.
                <ComboboxItem key={getItemKey(item)} value={item} className="pr-1.5">
                  {renderItem ? (
                    renderItem(item)
                  ) : (
                    <span className="min-w-0 flex-1 truncate">{getItemLabel(item)}</span>
                  )}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      )}
    </FormField>
  );
};
