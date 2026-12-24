import { useId, type ReactNode } from 'react';
import { Check as CheckIcon, ChevronDown, ChevronUp, Copy, X } from 'lucide-react';
import { Select as RadixSelect } from 'radix-ui';
import { copy } from './store';
import { useEffect, useRef } from 'react';
import type { Theme, Tokens } from './model';
export type StudioProps = {
  project: import('./model').Project;
  t: Tokens;
  edit: (patch: Partial<Tokens>) => void;
  theme: Theme;
  go: (tab: string) => void;
  fork: (tokens: Tokens, theme: Theme) => void;
};
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog className="modal" aria-label={title} ref={ref} onCancel={close}>
      <div className="row spread">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
type SelectOption<T extends string> = T | { value: T; label: string; disabled?: boolean };
const emptyValue = '__ranforma_empty_option__';

export function Select<T extends string>({
  label,
  value,
  options,
  set,
  placeholder,
  disabled = false,
  className,
}: {
  label: string;
  value: T | '';
  options: readonly SelectOption<T>[];
  set: (v: T) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = `select-label-${useId()}`;
  return (
    <div className={['select-field', className].filter(Boolean).join(' ')}>
      <span id={id} className="select-label">
        {label}
      </span>
      <RadixSelect.Root
        value={value === '' ? emptyValue : value}
        onValueChange={(next) => set((next === emptyValue ? '' : next) as T)}
        disabled={disabled}
      >
        <RadixSelect.Trigger className="select-trigger" aria-labelledby={id}>
          <RadixSelect.Value placeholder={placeholder} />
          <RadixSelect.Icon className="select-chevron" aria-hidden="true">
            <ChevronDown size={16} />
          </RadixSelect.Icon>
        </RadixSelect.Trigger>
        <RadixSelect.Portal>
          <RadixSelect.Content
            className="select-content"
            position="popper"
            sideOffset={6}
            collisionPadding={12}
          >
            <RadixSelect.ScrollUpButton className="select-scroll">
              <ChevronUp size={15} />
            </RadixSelect.ScrollUpButton>
            <RadixSelect.Viewport className="select-viewport">
              {options.map((option) => {
                const item = typeof option === 'string' ? { value: option, label: option } : option;
                return (
                  <RadixSelect.Item
                    key={item.value}
                    className="select-item"
                    value={item.value === '' ? emptyValue : item.value}
                    disabled={item.disabled}
                    textValue={item.label}
                  >
                    <RadixSelect.ItemText>{item.label}</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="select-indicator">
                      <CheckIcon size={15} />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                );
              })}
            </RadixSelect.Viewport>
            <RadixSelect.ScrollDownButton className="select-scroll">
              <ChevronDown size={15} />
            </RadixSelect.ScrollDownButton>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
    </div>
  );
}
export function Tabs<T extends string>({
  value,
  options,
  set,
}: {
  value: T;
  options: readonly T[];
  set: (v: T) => void;
}) {
  return (
    <div className="row tabs">
      {options.map((x) => (
        <button key={x} aria-pressed={value === x} onClick={() => set(x)}>
          {x}
        </button>
      ))}
    </div>
  );
}
export function Range({
  label,
  value,
  min = 0,
  max,
  step = 1,
  set,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  set: (v: number) => void;
}) {
  return (
    <label className="range">
      <span>
        {label}{' '}
        <span aria-hidden="true" className="range-value">
          {+value.toFixed(3)}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export function Check({
  label,
  value,
  set,
}: {
  label: string;
  value: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <label className="check">
      <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  );
}
export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  return (
    <button onClick={() => copy(value)} title={label}>
      <Copy />
      {label}
    </button>
  );
}
export function Split({ controls, children }: { controls: ReactNode; children: ReactNode }) {
  return (
    <div className="split">
      <div className="panel controls">{controls}</div>
      <div className="result stack">{children}</div>
    </div>
  );
}
