"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";

const loadDialog = () =>
  import("@/components/universal-search-dialog").then(
    (mod) => mod.UniversalSearchDialog,
  );

const UniversalSearchDialog = dynamic(loadDialog, { ssr: false });

export function UniversalSearch() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);

  const preload = useCallback(() => {
    void loadDialog();
  }, []);

  const openSearch = useCallback(() => {
    openerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setMounted(true);
    setOpen(true);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((previous) => {
          if (previous) return false;
          openerRef.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
          setMounted(true);
          return true;
        });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={openSearch}
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={preload}
        onFocus={preload}
        aria-label="Search FragBasic"
        aria-keyshortcuts="Control+K Meta+K"
        title="Search (Ctrl/⌘ K)"
        className="flex size-9 items-center justify-center rounded-md border border-transparent bg-background/60 text-muted-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)] transition-colors hover:text-foreground"
      >
        <Search className="size-4" />
      </button>

      {mounted ? (
        <UniversalSearchDialog
          open={open}
          onOpenChange={setOpen}
          openerRef={openerRef}
        />
      ) : null}
    </>
  );
}
