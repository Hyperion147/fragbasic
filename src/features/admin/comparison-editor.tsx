"use client";

import { FormEvent, useState } from "react";

import { CmsFormActions } from "@/components/cms67/cms-form-actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ComparisonWriteInput } from "@/schemas/comparison";
import { usePadSlugOptions } from "./editorial-hooks";
import { text } from "./editor-fields";

type Props = {
  initialData: Record<string, unknown>;
  initialStatus: ComparisonWriteInput["status"];
  submitLabel: string;
  pending?: boolean;
  error?: string | null;
  onSubmit: (payload: ComparisonWriteInput) => void;
};

export function ComparisonEditor({
  initialData,
  initialStatus,
  submitLabel,
  pending = false,
  error,
  onSubmit,
}: Props) {
  const [slug, setSlug] = useState(text(initialData.slug));
  const [title, setTitle] = useState(text(initialData.title));
  const [leftSlug, setLeftSlug] = useState(text(initialData.leftSlug));
  const [rightSlug, setRightSlug] = useState(text(initialData.rightSlug));
  const [excerpt, setExcerpt] = useState(text(initialData.excerpt));
  const [tags, setTags] = useState(
    Array.isArray(initialData.tags) ? initialData.tags.join(", ") : "",
  );
  const [status, setStatus] =
    useState<ComparisonWriteInput["status"]>(initialStatus);
  const [message, setMessage] = useState<string | null>(null);
  const pads = usePadSlugOptions();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!slug.trim() || !title.trim() || !leftSlug.trim() || !rightSlug.trim()) {
      setMessage("Slug, title, left pad, and right pad are required.");
      return;
    }
    if (leftSlug === rightSlug) {
      setMessage("Choose two different pads.");
      return;
    }

    setMessage(null);
    onSubmit({
      status,
      data: {
        slug: slug.trim(),
        title: title.trim(),
        leftSlug: leftSlug.trim(),
        rightSlug: rightSlug.trim(),
        excerpt: excerpt.trim(),
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      },
    });
  }

  return (
    <form className="space-y-6" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 text-sm">
          <Label htmlFor="comparison-slug">Slug</Label>
          <Input
            id="comparison-slug"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            disabled={pending}
            required
          />
        </div>
        <div className="space-y-2 text-sm">
          <Label htmlFor="comparison-status">Status</Label>
          <Select
            value={status}
            onValueChange={(value) =>
              setStatus(value as ComparisonWriteInput["status"])
            }
            disabled={pending}
          >
            <SelectTrigger id="comparison-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2 text-sm">
        <Label htmlFor="comparison-title">Title</Label>
        <Input
          id="comparison-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          disabled={pending}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 text-sm">
          <Label htmlFor="comparison-left">Left pad slug</Label>
          <Input
            id="comparison-left"
            list="pad-slug-options"
            value={leftSlug}
            onChange={(event) => setLeftSlug(event.target.value)}
            disabled={pending}
            required
          />
        </div>
        <div className="space-y-2 text-sm">
          <Label htmlFor="comparison-right">Right pad slug</Label>
          <Input
            id="comparison-right"
            list="pad-slug-options"
            value={rightSlug}
            onChange={(event) => setRightSlug(event.target.value)}
            disabled={pending}
            required
          />
        </div>
      </div>

      <div className="space-y-2 text-sm">
        <Label htmlFor="comparison-excerpt">Excerpt</Label>
        <Textarea
          id="comparison-excerpt"
          value={excerpt}
          onChange={(event) => setExcerpt(event.target.value)}
          disabled={pending}
        />
      </div>

      <div className="space-y-2 text-sm">
        <Label htmlFor="comparison-tags">Tags</Label>
        <Input
          id="comparison-tags"
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          disabled={pending}
          placeholder="Control, Tac FPS, Artisan"
        />
        <span className="block text-xs text-muted-foreground">
          Comma-separated.
        </span>
      </div>

      <datalist id="pad-slug-options">
        {(pads.data ?? []).map((pad) => (
          <option key={pad.slug} value={pad.slug}>
            {pad.name}
          </option>
        ))}
      </datalist>

      <CmsFormActions
        cancelHref="/cms67/comparisons"
        submitLabel={submitLabel}
        pending={pending}
        extra={
          message || error ? (
            <p className="text-sm text-destructive" role="alert">
              {message ?? error}
            </p>
          ) : null
        }
      />
    </form>
  );
}
