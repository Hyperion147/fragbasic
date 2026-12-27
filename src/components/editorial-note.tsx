import Link from "@/components/link";

function formatDate(value?: string) {
  if (!value || Number.isNaN(Date.parse(value))) return undefined;
  return new Date(value);
}

export function EditorialNote({
  updatedAt,
  createdAt,
  tested = false,
  confidence,
  variant = "summary",
}: {
  updatedAt?: string;
  createdAt?: string;
  tested?: boolean;
  confidence?: string;
  variant?: "summary" | "details";
}) {
  const added = formatDate(createdAt);
  const date = formatDate(updatedAt);
  const formatter = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeZone: "UTC",
  });

  if (variant === "summary") {
    return (
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        By{" "}
        <Link href="/editorial-policy#who" className="underline underline-offset-4">
          FragBasic
        </Link>
        {date ? (
          <>
            {" "}
            · Updated{" "}
            <time dateTime={date.toISOString()}>{formatter.format(date)}</time>
          </>
        ) : null}
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-1 text-sm leading-6 text-muted-foreground">
      <p>
        {tested ? "Personal testing recorded" : "Source-based editorial profile"}
        {confidence ? ` · ${confidence} confidence` : ""}
      </p>
      {added ? (
        <p>
          Record added{" "}
          <time dateTime={added.toISOString()}>{formatter.format(added)}</time>.
        </p>
      ) : null}
      {date ? (
        <p>
          Record updated{" "}
          <time dateTime={date.toISOString()}>{formatter.format(date)}</time>. This
          is the catalog edit date, not a claim of new testing.
        </p>
      ) : null}
      <Link href="/editorial-policy" className="inline-block underline underline-offset-4">
        Methodology, sources and disclosures
      </Link>
    </div>
  );
}
