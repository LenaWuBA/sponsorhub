"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Input } from "@/components/ui";

/** Debounced search box that writes its value into the given URL param. */
export function SearchInput({
  placeholder,
  paramName = "q",
  defaultValue = "",
}: {
  placeholder?: string;
  paramName?: string;
  defaultValue?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(defaultValue);
  const [timer, setTimer] = useState<ReturnType<typeof setTimeout>>();

  const onChange = (next: string) => {
    setValue(next);
    clearTimeout(timer);
    const t = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set(paramName, next);
      else params.delete(paramName);
      router.push(`?${params.toString()}`);
    }, 350);
    setTimer(t);
  };

  return (
    <div className="relative max-w-md">
      <svg
        className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <Input
        type="search"
        aria-label={placeholder ?? "Search"}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-9"
      />
    </div>
  );
}
