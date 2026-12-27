"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** The select does not accept an empty value, which a form uses for "any". */
const EMPTY = "__empty";

/**
 * A labelled select for plain forms. The hidden native select carries the value,
 * so the form still submits it, and takes over when scripts are off.
 */
export function FormSelect({
  label,
  name,
  options,
  defaultValue,
  onValueChange,
  className,
  selectClassName,
}: {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
  defaultValue: string;
  onValueChange?: (value: string) => void;
  className?: string;
  selectClassName?: string;
}) {
  const id = useId();
  const field = useRef<HTMLSelectElement>(null);
  const [initial] = useState(defaultValue);
  const [value, setValue] = useState(initial);

  const change = (next: string) => {
    setValue(next);
    onValueChange?.(next);
  };

  useEffect(() => {
    if (field.current) field.current.value = value;
  }, [value]);

  // Resetting the form restores the native select, but not the one on screen.
  useEffect(() => {
    const form = field.current?.form;
    const reset = () => setValue(initial);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [initial]);

  return (
    <div className={className}>
      <label id={`${id}-label`} htmlFor={id}>
        {label}
      </label>
      <select
        ref={field}
        name={name}
        defaultValue={initial}
        aria-labelledby={`${id}-label`}
        className={cn("hidden h-10 w-full rounded-md bg-background px-3 text-sm noscript:block", selectClassName)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Select value={value || EMPTY} onValueChange={(next) => change(next === EMPTY ? "" : next)}>
        <SelectTrigger
          id={id}
          aria-labelledby={`${id}-label`}
          className={cn("cursor-pointer noscript:hidden", selectClassName)}
        >
          <span className="truncate">{options.find((option) => option.value === value)?.label}</span>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value || EMPTY}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
