"use client";

import { ImagePlus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

type Props = {
  url: string;
  uploading?: boolean;
  progress?: number;
  disabled?: boolean;
  onUrlChange: (url: string) => void;
  onFile: (file: File | undefined) => void;
  onRemove: () => void;
};

export function CmsImageField({
  url,
  uploading = false,
  progress = 0,
  disabled = false,
  onUrlChange,
  onFile,
  onRemove,
}: Props) {
  return (
    <div className="space-y-3 rounded-md border border-border/80 bg-card/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Label htmlFor="cms-main-image-url">Main image</Label>
          <p className="mt-1 text-xs text-muted-foreground">
            Upload a JPEG, PNG, WebP, or AVIF file, or paste a public image URL.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-md bg-background/78 px-3 text-xs font-medium shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)] hover:bg-muted has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50">
            <ImagePlus className="size-3.5" aria-hidden="true" />
            {uploading ? "Uploading..." : "Upload image"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              onChange={(event) => onFile(event.target.files?.[0])}
              disabled={disabled || uploading}
            />
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemove}
            disabled={disabled || uploading || !url}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Remove
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <div className="flex aspect-square max-w-32 items-center justify-center overflow-hidden rounded-md border border-border/70 bg-background/60">
          {url ? (
            // CMS previews may be local placeholders or remote catalog URLs.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt="Current catalog image preview"
              className="size-full object-contain"
            />
          ) : (
            <span className="px-2 text-center text-xs text-muted-foreground">
              No image set
            </span>
          )}
        </div>
        <div className="space-y-2">
          <Input
            id="cms-main-image-url"
            value={url}
            onChange={(event) => onUrlChange(event.target.value)}
            disabled={disabled || uploading}
            placeholder="/product-placeholder.svg"
          />
          {uploading ? (
            <div className="space-y-1">
              <Progress value={progress} />
              <p className="text-xs text-muted-foreground">
                Uploading {Math.round(progress)}%
              </p>
            </div>
          ) : (
            <p className="line-clamp-2 break-all text-xs text-muted-foreground">
              {url || "No image set"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
