"use client";

import { ArrowDown, LoaderCircle } from "lucide-react";
import Form from "next/form";
import { useSearchParams } from "next/navigation";
import {
  createContext,
  Fragment,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  findMousepads,
  readFinderPreferences,
  type FinderPad,
  type FinderPreferences,
} from "@/lib/mousepads/finder";
import styles from "./finder.module.css";

const PATH = "/mousepads/finder";
/** The answer is instant. The placeholders make it visible that it changed. */
const LOADER_MS = 350;
const TYPING_MS = 450;

type Live = ReturnType<typeof findMousepads> & {
  prefs: FinderPreferences;
  pending: boolean;
  /** Something was changed since the page opened, so new cards may animate in. */
  touched: boolean;
  update: (form: HTMLFormElement, wait?: number) => void;
  cancel: () => void;
  /** Goes up when a link or the Back button opens another search, so the form starts over. */
  version: number;
};

const LiveContext = createContext<Live | null>(null);

export function useFinder() {
  const live = use(LiveContext);
  if (!live) throw new Error("Finder parts must be used within <FinderLive />");
  return live;
}

/**
 * Ranks the pads in the browser, so a changed choice shows at once and costs no
 * request. The address holds the choices, so a search can be shared.
 */
export function FinderLive({ pads, children }: { pads: readonly FinderPad[]; children: ReactNode }) {
  const query = useSearchParams();
  const [pending, setPending] = useState(false);
  const [touched, setTouched] = useState(false);
  // Searches the form asked for. Any other address came from a link or the Back button.
  const [asked, setAsked] = useState<readonly string[]>([]);
  const [form, setForm] = useState({ search: query.toString(), version: 0 });
  if (form.search !== query.toString()) {
    const own = asked.includes(query.toString());
    setForm({ search: query.toString(), version: own ? form.version : form.version + 1 });
    if (!own) setAsked([]);
  }
  const { version } = form;
  const typing = useRef<number>(undefined);
  const hold = useRef<number>(undefined);

  const cancel = useCallback(() => window.clearTimeout(typing.current), []);

  const update = useCallback(
    (form: HTMLFormElement, wait = 0) => {
      const search = () => {
        const next = new URLSearchParams();
        for (const [name, value] of new FormData(form)) {
          if (typeof value === "string" && value && value !== "any") next.append(name, value);
        }
        const text = next.toString();
        setAsked((before) => (before.includes(text) ? before : [...before, text]));
        setTouched(true);
        setPending(true);
        window.clearTimeout(hold.current);
        hold.current = window.setTimeout(() => setPending(false), LOADER_MS);
        window.history.replaceState(null, "", `${PATH}?${text}`);
      };
      cancel();
      if (wait) typing.current = window.setTimeout(search, wait);
      else search();
    },
    [cancel],
  );

  useEffect(
    () => () => {
      window.clearTimeout(typing.current);
      window.clearTimeout(hold.current);
    },
    [],
  );

  const live = useMemo(() => {
    const prefs = readFinderPreferences(
      Object.fromEntries([...new Set(query.keys())].map((name) => {
        const values = query.getAll(name);
        return [name, values.length > 1 ? values : values[0]];
      })),
    );
    return { ...findMousepads(pads, prefs), prefs, pending, touched, update, cancel, version };
  }, [pads, query, pending, touched, update, cancel, version]);
  return <LiveContext value={live}>{children}</LiveContext>;
}

/**
 * The form keeps its focus and open sections while it changes the search, and
 * starts over when a link, such as Reset, opens a different search.
 */
export function FinderFields({ children }: { children: ReactNode }) {
  const { update, cancel, version } = useFinder();

  return (
    <Form
      id="finder-preferences"
      action={`${PATH}#matches`}
      className={styles.form}
      onChange={(event) => {
        // The select keeps a nameless field of its own, which also reports changes.
        const field: EventTarget = event.target;
        if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement) || !field.name) return;
        const typed = field.type === "number";
        update(event.currentTarget, typed ? TYPING_MS : 0);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        update(event.currentTarget);
      }}
      onReset={cancel}
    >
      <Fragment key={version}>{children}</Fragment>
    </Form>
  );
}

/** On small screens the results are below the form, so this says what changed. */
export function ViewMatches() {
  const { count, pending } = useFinder();
  return (
    <a href="#matches" className={styles.viewMatches}>
      {pending ? "Finding matches" : count ? `View top ${Math.min(count, 3)} of ${count}` : "No matches"}
      {pending ? (
        <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
      ) : (
        <ArrowDown size={17} aria-hidden="true" />
      )}
    </a>
  );
}

export function ResultsStatus({ children }: { children: ReactNode }) {
  const { pending } = useFinder();
  return <p role="status">{pending ? "Finding your matches…" : children}</p>;
}

/** Placeholder cards for a moment, then the new cards. */
export function LiveResults({ children }: { children: ReactNode }) {
  const { pending, touched } = useFinder();
  if (!pending) return <div data-arriving={touched || undefined}>{children}</div>;
  return (
    <div className={styles.list} aria-hidden="true" data-testid="finder-loading">
      {[0, 1, 2].map((item) => (
        <div key={item} className={styles.placeholder}>
          <Skeleton className="m-4 rounded-md" />
          <div className={styles.resultBody}>
            <Skeleton className="h-4 w-1/3 rounded-md" />
            <Skeleton className="mt-3 h-6 w-1/2 rounded-md" />
            <Skeleton className="mt-3 h-4 w-4/5 rounded-md" />
            <Skeleton className="mt-6 h-3 w-2/3 rounded-md" />
            <Skeleton className="mt-8 h-4 w-2/5 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Stays as the reader left it when the form renders again. */
export function MoreOptions({ open: initial, title, children }: { open: boolean; title: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(initial);
  return (
    <details className={styles.more} open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{title}</summary>
      {children}
    </details>
  );
}
