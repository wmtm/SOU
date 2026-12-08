"use client";
import { useRef } from "react";
import { setStatus } from "@/app/actions/requests";
import { REQUEST_STATUSES } from "@/content/labels";

export function StatusSelect({ requestId, status, compact = false }: { requestId: string; status: string; compact?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form action={setStatus} ref={ref}>
      <input type="hidden" name="requestId" value={requestId} />
      <label className={compact ? "sr-only" : "mb-1 block text-sm font-medium"} htmlFor={`st-${requestId}`}>
        Statut
      </label>
      <select
        id={`st-${requestId}`}
        name="status"
        defaultValue={status}
        onChange={() => ref.current?.requestSubmit()}
        className={
          compact
            ? "w-full rounded-lg border border-line bg-white px-2 py-1.5 text-xs"
            : "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base min-h-[44px]"
        }
      >
        {REQUEST_STATUSES.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
      <noscript>
        <button className="mt-1 text-xs underline">Changer</button>
      </noscript>
    </form>
  );
}
