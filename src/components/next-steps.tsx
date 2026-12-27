import Link from "@/components/link";
import { ArrowRight } from "lucide-react";

export type NextStepLink = {
  label: string;
  href: string;
  description: string;
};

export function NextSteps({
  title = "Keep going",
  links,
}: {
  title?: string;
  links: NextStepLink[];
}) {
  return (
    <section className="page-section border-t border-border">
      <h2 className="section-title">{title}</h2>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-lg border border-border bg-card/70 p-4 transition-colors hover:border-brand-hover/50"
          >
            <p className="font-semibold text-foreground">{link.label}</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {link.description}
            </p>
            <span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-hover">
              Open
              <ArrowRight className="size-4" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
