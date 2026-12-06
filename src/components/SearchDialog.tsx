"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchItem } from "@/lib/search-data";

type Searcher = (q: string) => SearchItem[];

export default function SearchDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const searcher = useRef<Searcher | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchItem[]>([]);
  const [active, setActive] = useState(0);

  const open = useCallback(() => {
    dialog.current?.showModal();
    input.current?.focus();
    // Search data is fetched on first open only.
    if (!searcher.current) {
      void import("@/lib/search-data").then((m) => {
        searcher.current = (q) => m.searchSite(q);
      });
    }
  }, []);

  const close = useCallback(() => dialog.current?.close(), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function run(q: string) {
    setQuery(q);
    setActive(0);
    setResults(searcher.current ? searcher.current(q) : []);
  }

  function onInputKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      window.location.assign(results[active].href);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="Search the site (Ctrl+K)"
        className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm text-muted hover:border-brand hover:text-brand"
      >
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="hidden xl:inline">Search</span>
        <kbd className="hidden rounded border border-line px-1.5 text-xs xl:inline">Ctrl K</kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label="Search"
        onClick={(e) => e.target === dialog.current && close()}
        onClose={() => run("")}
        className="m-0 mx-auto mt-[12vh] w-[min(36rem,92vw)] rounded-xl border border-line bg-white p-0 shadow-2xl"
      >
        <div className="border-b border-line p-3">
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(e) => run(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="Search pages, courses, notices"
            aria-label="Search the site"
            autoComplete="off"
            maxLength={80}
            className="w-full rounded-md px-3 py-2 text-base outline-none"
          />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {results.map((r, i) => (
            <li key={r.href}>
              <Link
                href={r.href}
                onClick={close}
                className={`block rounded-md px-3 py-2 ${i === active ? "bg-brand-soft" : "hover:bg-surface"}`}
              >
                <span className="block text-sm font-medium text-brand">{r.title}</span>
                <span className="block truncate text-xs text-muted">{r.lead}</span>
              </Link>
            </li>
          ))}
          {query && results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No pages match your search.</li>}
          {!query && <li className="px-3 py-6 text-center text-sm text-muted">Type to search. Press Esc to close.</li>}
        </ul>
      </dialog>
    </>
  );
}
