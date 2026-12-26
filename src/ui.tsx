import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Check as CheckIcon,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
  TriangleAlert,
  X,
} from 'lucide-react';
import { Select as RadixSelect } from 'radix-ui';
import { copy } from './store';
import type { NoticeType } from './store';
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
  className,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={['modal', className].filter(Boolean).join(' ')}
      aria-labelledby={headingId}
      ref={ref}
      onCancel={close}
    >
      <div className="row spread">
        <h2 id={headingId}>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Toast({
  message,
  type = 'info',
  dismiss,
}: {
  message: string;
  type?: NoticeType;
  dismiss: () => void;
}) {
  const [container, setContainer] = useState<HTMLElement>(() => document.body);
  useEffect(() => {
    const syncContainer = () =>
      setContainer(document.querySelector('dialog[open]') ?? document.body);
    syncContainer();
    const observer = new MutationObserver(syncContainer);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['open'],
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, []);
  if (!message) return null;
  const Icon = type === 'success' ? CheckCircle2 : type === 'error' ? TriangleAlert : Info;
  return createPortal(
    <div
      className="toast"
      data-type={type}
      role={type === 'error' ? 'alert' : 'status'}
      aria-atomic="true"
    >
      <Icon aria-hidden="true" />
      <span>{message}</span>
      <button aria-label="Dismiss notification" onClick={dismiss}>
        <X aria-hidden="true" />
      </button>
    </div>,
    container,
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
  const rootRef = useRef<HTMLDivElement>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLElement>();
  useEffect(() => {
    const dialog = rootRef.current?.closest('dialog');
    if (dialog) setPortalContainer(dialog);
  }, []);
  return (
    <div ref={rootRef} className={['select-field', className].filter(Boolean).join(' ')}>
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
        <RadixSelect.Portal container={portalContainer}>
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
              {value === '' &&
                !options.some(
                  (option) => (typeof option === 'string' ? option : option.value) === '',
                ) && (
                  <RadixSelect.Item className="select-item" value={emptyValue} disabled>
                    <RadixSelect.ItemText>{placeholder ?? 'Choose an option'}</RadixSelect.ItemText>
                  </RadixSelect.Item>
                )}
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
