import { useContext, useEffect, useRef, type Key } from 'react';
import {
  Button as AriaButton,
  ComboBox as AriaComboBox,
  ComboBoxStateContext,
  Group,
  Input,
  ListBox,
  ListBoxItem,
  Popover,
} from 'react-aria-components';
import { Check, ChevronDown } from 'lucide-react';
import { combobox, matchesQuery } from '@frankframework/ui-styles';
import { useFormField } from '../form-field/FormField.js';
import type { SelectOption } from '../select/Select.js';

export interface ComboBoxProps {
  options: SelectOption[];
  /** Value of the chosen option (controlled). */
  value?: string | null;
  /** Initially chosen value (uncontrolled). */
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Accessible name, required when there is no visible label. */
  'aria-label'?: string;
  className?: string;
}

/**
 * Type to filter a list of options, then pick one. Like a Select, for long lists.
 * Behaviour from React Aria, styles from @frankframework/ui-styles.
 *
 * Typing filters the list (label contains the text); the arrow keys or the chevron open the whole list.
 * While the list is open one option is highlighted; Enter or Tab picks it. Emptying the field clears the
 * choice and closes the list; Escape or leaving the field puts back the label of the chosen option.
 *
 * ```tsx
 * <FormField label="Application">
 *   <ComboBox options={applications} value={application} onChange={setApplication} />
 * </FormField>
 * ```
 */
export function ComboBox({
  options,
  value,
  defaultValue,
  onChange,
  placeholder,
  disabled,
  className,
  ...aria
}: ComboBoxProps) {
  // Inside a FormField: labelled, described and marked invalid by the field.
  const formField = useFormField();
  return (
    <AriaComboBox
      {...aria}
      aria-describedby={formField?.describedBy}
      isInvalid={formField?.invalid}
      isRequired={formField?.required}
      isDisabled={disabled}
      className={combobox().root({ class: className })}
      defaultItems={options}
      defaultFilter={(label, query) => matchesQuery(label, query)}
      selectedKey={value}
      defaultSelectedKey={defaultValue ?? undefined}
      onSelectionChange={(key: Key | null) => onChange?.(key === null ? null : String(key))}
    >
      {({ isOpen }) => {
        const styles = combobox({ open: isOpen, disabled, invalid: formField?.invalid });
        return (
          <>
            {/* The list lines up with the group: the whole field, border included, as in Angular. */}
            <Group className={styles.field()}>
              <Input id={formField?.controlId} placeholder={placeholder} className={styles.input()} />
              <AriaButton aria-label="Show options" className={styles.button()}>
                <ChevronDown className={styles.icon()} aria-hidden />
              </AriaButton>
            </Group>
            <HighlightOption />
            <Popover
              offset={4}
              placement="bottom start"
              className={styles.popup()}
              style={{ width: 'var(--trigger-width)' }}
            >
              <ListBox className={styles.list()}>
                {(option: SelectOption) => (
                  <ListBoxItem
                    id={option.value}
                    textValue={option.label}
                    isDisabled={option.disabled}
                    className={({ isFocused, isSelected, isDisabled }) =>
                      styles.option({ active: isFocused, selected: isSelected, disabled: isDisabled })
                    }
                  >
                    {({ isSelected }) => (
                      <>
                        {option.label}
                        {isSelected && <Check className={styles.check()} aria-hidden />}
                      </>
                    )}
                  </ListBoxItem>
                )}
              </ListBox>
            </Popover>
          </>
        );
      }}
    </AriaComboBox>
  );
}

/**
 * While the list is open, one option is highlighted: the chosen one, or else the first that is not
 * disabled. Enter then picks it, as in Angular Aria. React Aria highlights nothing until an arrow key.
 */
function HighlightOption() {
  const state = useContext(ComboBoxStateContext);
  const isOpen = state?.isOpen;
  const inputValue = state?.inputValue;
  const size = state?.collection.size;
  const previousInput = useRef(inputValue);
  // Emptying the field closes the list (as in Angular), so Tab then leaves it empty. React Aria opens it
  // again a render later, so this stays set until the end of the current task.
  const closeOnOpen = useRef(false);
  useEffect(() => {
    if (inputValue === '' && previousInput.current !== '') {
      closeOnOpen.current = true;
      setTimeout(() => (closeOnOpen.current = false));
    }
    previousInput.current = inputValue;
    if (!state?.isOpen) return;
    // In a microtask: after React Aria's own effects, which clear the highlight when the text changes,
    // but still before the next key press.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (closeOnOpen.current) return state.close();
      if (state.selectionManager.focusedKey !== null) return;
      const keys = [...state.collection.getKeys()].filter(
        (key) => state.collection.getItem(key)?.type === 'item' && !state.selectionManager.isDisabled(key),
      );
      const key = keys.find((candidate) => candidate === state.selectedKey) ?? keys[0];
      if (key !== undefined) state.selectionManager.setFocusedKey(key);
    });
    return () => {
      cancelled = true;
    };
    // Runs when the list opens or its contents change, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, inputValue, size]);
  return null;
}
