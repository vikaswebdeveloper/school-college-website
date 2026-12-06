"use client";

import { useActionState } from "react";

type State = { error?: string; ok?: string };
type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "tel" | "number" | "textarea" | "select" | "checkbox" | "datetime-local" | "file";
  options?: { value: string; label: string }[];
  autoComplete?: string;
  hint?: string;
  required?: boolean;
  defaultValue?: string;
  accept?: string;
};

const input = "mt-1 w-full rounded border border-line px-3 py-2";

export default function ActionForm({
  action,
  fields,
  submit,
  hidden,
  honeypot,
}: {
  action: (s: State, fd: FormData) => Promise<State>;
  fields: Field[];
  submit: string;
  hidden?: Record<string, string>;
  /** Name of a bot-trap field, hidden from people and assistive tech. */
  honeypot?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-4">
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {fields.map((f) => {
        const common = {
          id: f.name,
          name: f.name,
          required: f.required ?? true,
          autoComplete: f.autoComplete,
          "aria-describedby": f.hint ? `${f.name}-hint` : undefined,
          className: input,
        };
        return (
          <div key={f.name}>
            <label htmlFor={f.name} className="text-sm font-medium">
              {f.label}
              {f.required === false && <span className="text-muted"> (optional)</span>}
            </label>
            {f.type === "textarea" ? (
              <textarea {...common} rows={5} defaultValue={f.defaultValue} />
            ) : f.type === "select" ? (
              <select {...common} defaultValue={f.defaultValue ?? ""}>
                <option value="" disabled={common.required}>Select…</option>
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : f.type === "checkbox" ? (
              <input {...common} type="checkbox" value="yes" className="ml-2" />
            ) : f.type === "file" ? (
              <input {...common} type="file" accept={f.accept} className="mt-1 block w-full text-sm file:mr-3 file:rounded file:border-0 file:bg-brand-soft file:px-3 file:py-2 file:text-brand" />
            ) : (
              <input {...common} type={f.type ?? "text"} defaultValue={f.defaultValue} />
            )}
            {f.hint && <p id={`${f.name}-hint`} className="mt-1 text-xs text-muted">{f.hint}</p>}
          </div>
        );
      })}
      {honeypot && (
        <div aria-hidden="true" className="absolute -left-[9999px]">
          <label>Leave blank<input name={honeypot} tabIndex={-1} autoComplete="off" /></label>
        </div>
      )}
      <button disabled={pending} className="w-full rounded bg-brand px-5 py-2.5 font-medium text-white hover:bg-brand-dark disabled:opacity-60">
        {pending ? "Please wait…" : submit}
      </button>
      <div role="status" aria-live="polite" className="text-sm">
        {state.error && <p className="break-words text-red-700">{state.error}</p>}
        {state.ok && <p className="break-words text-green-800">{state.ok}</p>}
      </div>
    </form>
  );
}
