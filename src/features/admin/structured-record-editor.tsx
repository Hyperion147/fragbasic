"use client";

import { FormEvent, useMemo, useState } from "react";
import type { ZodType } from "zod";
import { z } from "zod";

import { CmsFormActions } from "@/components/cms67/cms-form-actions";
import { CmsImageField } from "@/components/cms67/cms-image-field";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type JsonSchema = {
  type?: string | string[];
  anyOf?: JsonSchema[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  enum?: unknown[];
  format?: string;
  description?: string;
  minimum?: number;
  maximum?: number;
  minItems?: number;
};

type WriteStatus = "draft" | "published";

type ImageUpload = {
  id: string;
  endpoint: string;
  field: string;
};

type Props = {
  schema: ZodType;
  initialData: Record<string, unknown>;
  initialStatus: WriteStatus;
  submitLabel: string;
  cancelHref: string;
  pending?: boolean;
  error?: string | null;
  imageUpload?: ImageUpload;
  onSubmit: (payload: { status: WriteStatus; data: unknown }) => void;
};

const LONG_TEXT = new Set([
  "description",
  "summary",
  "notes",
  "note",
  "excerpt",
  "hero",
  "thesis",
  "verdict",
  "communitySummary",
  "communityConsensus",
  "label",
  "reason",
  "bestFor",
  "subtitle",
  "eyebrow",
  "coatingDurability",
  "glassSurfaceFinishNotes",
  "testingDuration",
  "warranty",
]);

const ACRONYMS = new Set(["id", "url", "db", "hz", "usd", "inr", "eur", "gbp", "mm"]);

const TAB_FIELDS: Record<string, string[]> = {
  basics: [
    "id",
    "slug",
    "brand",
    "name",
    "series",
    "shortName",
    "subtitle",
    "category",
    "surface",
    "base",
    "softness",
    "familySlug",
    "aliases",
    "driverType",
    "soundSignature",
    "material",
    "materialDetail",
    "shape",
    "construction",
    "thicknessMm",
    "diameterMm",
    "quantity",
    "colors",
    "glassSurfaceFinish",
    "glassSurfaceFinishNotes",
    "coatingDurability",
  ],
  specs: [
    "feel",
    "feelVariants",
    "environment",
    "texture",
    "sizes",
    "ratings",
    "soundProfile",
    "specs",
    "performanceProfile",
    "surfaceFit",
    "surfacePerformance",
    "recommendedFor",
    "bestFor",
    "pros",
    "cons",
    "avoidIf",
    "includedAccessories",
    "variants",
    "frequencyGraph",
    "research",
  ],
  pricing: ["price", "priceTier", "availability", "buying"],
  media: ["images", "visuals", "visual"],
  seo: [
    "communityConsensus",
    "communitySummary",
    "description",
    "notes",
    "personal",
    "officialReview",
    "relatedAlternatives",
    "sources",
    "tags",
    "updatedAt",
  ],
};

function humanize(key: string) {
  if (ACRONYMS.has(key.toLowerCase())) return key.toUpperCase();

  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function singular(label: string) {
  if (label.endsWith("ies")) return `${label.slice(0, -3)}y`;
  if (label.endsWith("s")) return label.slice(0, -1);
  return label;
}

function unwrapNullable(schema: JsonSchema): { schema: JsonSchema; nullable: boolean } {
  if (Array.isArray(schema.anyOf) && schema.anyOf.length > 0) {
    const hasNull = schema.anyOf.some((branch) => branch.type === "null");
    const nonNull = schema.anyOf.find((branch) => branch.type !== "null");
    if (hasNull && nonNull) {
      return { schema: nonNull, nullable: true };
    }
  }
  if (Array.isArray(schema.type) && schema.type.includes("null")) {
    const nonNullTypes = schema.type.filter((item) => item !== "null");
    return {
      schema: { ...schema, type: nonNullTypes.length === 1 ? nonNullTypes[0] : nonNullTypes },
      nullable: true,
    };
  }
  return { schema, nullable: false };
}

function typeOf(rawSchema: JsonSchema) {
  const { schema } = unwrapNullable(rawSchema);
  return Array.isArray(schema.type) ? schema.type[0] : schema.type;
}

function defaultValue(rawSchema: JsonSchema, key = ""): unknown {
  const { schema } = unwrapNullable(rawSchema);
  if (schema.enum?.length) return schema.enum[0];

  switch (typeOf(schema)) {
    case "boolean":
      return false;
    case "number":
    case "integer":
      return schema.minimum ?? 0;
    case "array":
      return [];
    case "object": {
      const required = new Set(schema.required ?? []);
      return Object.fromEntries(
        Object.entries(schema.properties ?? {})
          .filter(([name]) => required.has(name))
          .map(([name, property]) => [name, defaultValue(property, name)]),
      );
    }
    default:
      if (/hex$/i.test(key) || key === "color") return "#000000";
      return "";
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function tabForField(key: string) {
  for (const [tab, fields] of Object.entries(TAB_FIELDS)) {
    if (fields.includes(key)) return tab;
  }
  return "basics";
}

function formatIssue(issue: { path: PropertyKey[]; message: string; code?: string }) {
  const field = issue.path.length
    ? issue.path.map((part) => humanize(String(part))).join(" → ")
    : "Record";
  if (/too small: expected string to have >=1 characters/i.test(issue.message)) {
    return `${field} is required.`;
  }
  return `${field}: ${issue.message}`;
}

function imageUrlFromData(data: Record<string, unknown>) {
  return isObject(data.images) && typeof data.images.main === "string"
    ? data.images.main
    : "";
}

function uploadWithProgress(
  endpoint: string,
  form: FormData,
  onProgress: (value: number) => void,
) {
  return new Promise<{ url?: string; error?: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress((event.loaded / event.total) * 100);
      }
    };
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText) as { url?: string; error?: string };
        if (xhr.status >= 200 && xhr.status < 300) resolve(body);
        else reject(new Error(body.error ?? "Image upload failed"));
      } catch {
        reject(new Error("Image upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Image upload failed"));
    xhr.send(form);
  });
}

export function StructuredRecordEditor({
  schema,
  initialData,
  initialStatus,
  submitLabel,
  cancelHref,
  pending = false,
  error,
  imageUpload,
  onSubmit,
}: Props) {
  const { notify } = useCmsToast();
  const [data, setData] = useState<Record<string, unknown>>(() => ({
    ...initialData,
  }));
  const [status, setStatus] = useState<WriteStatus>(initialStatus);
  const [message, setMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [jsonDraft, setJsonDraft] = useState("");
  const [jsonDirty, setJsonDirty] = useState(false);
  const [tab, setTab] = useState("basics");
  const [invalidFields, setInvalidFields] = useState<string[]>([]);

  const jsonSchema = useMemo(
    () => z.toJSONSchema(schema, { io: "input" }) as JsonSchema,
    [schema],
  );

  const requiredTopLevel = new Set(jsonSchema.required ?? []);
  const properties = Object.entries(jsonSchema.properties ?? {});

  function setImageUrl(url: string) {
    setData((current) => {
      const images = isObject(current.images) ? current.images : {};
      if (!url) {
        return { ...current, images: { ...images, main: "/product-placeholder.svg" } };
      }
      return { ...current, images: { ...images, main: url } };
    });
  }

  function toggleAdvanced() {
    if (!advancedOpen) {
      setJsonDraft(JSON.stringify(data, null, 2));
      setJsonDirty(false);
    }
    setAdvancedOpen((open) => !open);
  }

  function applyJson() {
    try {
      const parsed: unknown = JSON.parse(jsonDraft);
      if (!isObject(parsed)) throw new Error("JSON must be an object.");
      setData(parsed);
      setJsonDirty(false);
      setMessage(null);
      notify("Advanced JSON applied", "success");
    } catch (jsonError) {
      setMessage(
        jsonError instanceof Error ? jsonError.message : "JSON is invalid.",
      );
    }
  }

  async function uploadImage(file: File | undefined) {
    if (!file || !imageUpload) return;

    setUploading(true);
    setUploadProgress(8);
    setMessage(null);
    try {
      const form = new FormData();
      form.append(imageUpload.field, imageUpload.id);
      form.append("file", file);

      const result = await uploadWithProgress(
        imageUpload.endpoint,
        form,
        setUploadProgress,
      );

      if (!result?.url) {
        throw new Error(result?.error ?? "Image upload failed");
      }

      setImageUrl(result.url);
      notify("Image uploaded", "success");
    } catch (uploadError) {
      const next =
        uploadError instanceof Error ? uploadError.message : "Image upload failed";
      setMessage(next);
      notify(next, "error");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (advancedOpen && jsonDirty) {
      setMessage("Apply or discard the advanced JSON changes first.");
      return;
    }

    const candidate = JSON.parse(JSON.stringify(data)) as unknown;
    const result = schema.safeParse(candidate);

    if (!result.success) {
      const issue = result.error.issues[0];
      const next = formatIssue(issue);
      const field = issue.path[0] ? String(issue.path[0]) : "";
      const fields = [
        ...new Set(
          result.error.issues
            .map((item) => (item.path[0] ? String(item.path[0]) : ""))
            .filter(Boolean),
        ),
      ];
      if (field) setTab(tabForField(field));
      setInvalidFields(fields);
      setMessage(next);
      notify("Fix the highlighted fields before saving.", "error");
      window.requestAnimationFrame(() => {
        const target = field
          ? document.getElementById(`cms-field-${field}`)
          : null;
        target?.focus();
        target?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
      return;
    }

    setInvalidFields([]);
    setMessage(null);
    onSubmit({ status, data: result.data });
  }

  const tabs = [
    { id: "basics", label: "Basics" },
    { id: "specs", label: "Specs & Ratings" },
    { id: "pricing", label: "Pricing & Availability" },
    { id: "media", label: "Media/Images" },
    { id: "seo", label: "SEO & Publishing" },
  ];

  return (
    <form className="space-y-6" onSubmit={submit}>
      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <div className="space-y-2">
          <Label htmlFor="cms-record-status">Status</Label>
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as WriteStatus)}
            disabled={pending}
          >
            <SelectTrigger id="cms-record-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {imageUpload ? (
          <CmsImageField
            url={imageUrlFromData(data)}
            uploading={uploading}
            progress={uploadProgress}
            disabled={pending}
            onUrlChange={setImageUrl}
            onFile={(file) => void uploadImage(file)}
            onRemove={() => setImageUrl("")}
          />
        ) : null}
      </div>

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList className="flex h-auto min-h-9 w-full max-w-full flex-nowrap justify-start gap-1 overflow-x-auto group-data-horizontal/tabs:h-auto">
          {tabs.map((item) => (
            <TabsTrigger key={item.id} value={item.id} className="flex-none">
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((item) => (
          <TabsContent key={item.id} value={item.id} className="space-y-5">
            {properties
              .filter(([key]) => tabForField(key) === item.id)
              .filter(([key]) => !(imageUpload && key === "images"))
              .map(([key, property]) => (
                <SchemaField
                  key={key}
                  name={key}
                  schema={property}
                  required={requiredTopLevel.has(key)}
                  value={data[key]}
                  depth={0}
                  invalid={invalidFields.includes(key)}
                  fieldId={`cms-field-${key}`}
                  onChange={(value) => {
                    setInvalidFields((current) =>
                      current.filter((field) => field !== key),
                    );
                    setData((current) => ({ ...current, [key]: value }));
                  }}
                />
              ))}
            {item.id === "seo" ? (
              <div className="rounded-md border border-border/80 bg-card/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">Advanced JSON</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Edit the complete record directly. Use this for fields not shown above.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={toggleAdvanced}
                    disabled={pending}
                  >
                    {advancedOpen ? "Hide JSON" : "Show JSON"}
                  </Button>
                </div>

                {advancedOpen ? (
                  <div className="mt-4 space-y-3">
                    <Textarea
                      className="min-h-80 font-mono text-xs leading-5"
                      value={jsonDraft}
                      onChange={(event) => {
                        setJsonDraft(event.target.value);
                        setJsonDirty(true);
                      }}
                      spellCheck={false}
                      disabled={pending || uploading}
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setJsonDraft(JSON.stringify(data, null, 2));
                          setJsonDirty(false);
                        }}
                        disabled={pending || !jsonDirty}
                      >
                        Discard
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={applyJson}
                        disabled={pending || !jsonDirty}
                      >
                        Apply JSON
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </TabsContent>
        ))}
      </Tabs>

      <CmsFormActions
        cancelHref={cancelHref}
        submitLabel={submitLabel}
        pending={pending}
        disabled={uploading}
        extra={
          message || error ? (
            <p
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {message ?? error}
            </p>
          ) : null
        }
      />
    </form>
  );
}

function SchemaField({
  name,
  schema: rawSchema,
  required: rawRequired,
  value,
  depth,
  invalid = false,
  fieldId,
  onChange,
}: {
  name: string;
  schema: JsonSchema;
  required: boolean;
  value: unknown;
  depth: number;
  invalid?: boolean;
  fieldId?: string;
  onChange: (value: unknown) => void;
}) {
  const { schema, nullable } = unwrapNullable(rawSchema);
  const required = rawRequired && !nullable;
  const type = typeOf(schema);
  const label = humanize(name);

  if (schema.enum) {
    return (
      <div className="space-y-2 text-sm">
        <Label>
          {label}
          {required ? "" : " (optional)"}
        </Label>
        <Select
          value={typeof value === "string" && value ? value : required ? String(schema.enum[0]) : "__unset"}
          onValueChange={(next) => onChange(next === "__unset" ? undefined : next)}
        >
          <SelectTrigger id={fieldId} className="w-full" aria-invalid={invalid}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {!required ? <SelectItem value="__unset">Not set</SelectItem> : null}
            {schema.enum.map((option) => (
              <SelectItem key={String(option)} value={String(option)}>
                {humanize(String(option))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (type === "boolean") {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-border/70 px-3 py-2">
        <Label htmlFor={`field-${name}-${depth}`}>{label}</Label>
        <Switch
          id={`field-${name}-${depth}`}
          checked={value === true}
          onCheckedChange={(checked) => onChange(checked)}
        />
      </div>
    );
  }

  if (type === "number" || type === "integer") {
    return (
      <div className="space-y-2 text-sm">
        <Label>
          {label}
          {required ? "" : " (optional)"}
        </Label>
        <Input
          id={fieldId}
          type="number"
          min={schema.minimum}
          max={schema.maximum}
          step={type === "integer" ? 1 : "any"}
          value={typeof value === "number" ? value : ""}
          aria-invalid={invalid}
          onChange={(event) => {
            const next = event.target.value;
            onChange(next === "" ? undefined : Number(next));
          }}
        />
      </div>
    );
  }

  if (type === "array") {
    return (
      <ArrayField
        name={name}
        schema={schema}
        required={required}
        value={value}
        onChange={onChange}
      />
    );
  }

  if (type === "object") {
    return (
      <ObjectField
        name={name}
        schema={schema}
        required={required}
        value={value}
        depth={depth}
        onChange={onChange}
      />
    );
  }

  const long = LONG_TEXT.has(name);
  const isUrl = schema.format === "uri";

  return (
    <div className="space-y-2 text-sm">
      <Label>
        {label}
        {required ? "" : " (optional)"}
      </Label>
      {long ? (
        <Textarea
          id={fieldId}
          value={typeof value === "string" ? value : ""}
          aria-invalid={invalid}
          onChange={(event) => {
            const next = event.target.value;
            onChange(next === "" && !required ? undefined : next);
          }}
        />
      ) : (
        <Input
          id={fieldId}
          type={isUrl ? "url" : "text"}
          value={typeof value === "string" ? value : ""}
          aria-invalid={invalid}
          onChange={(event) => {
            const next = event.target.value;
            onChange(next === "" && !required ? undefined : next);
          }}
        />
      )}
    </div>
  );
}

function ObjectField({
  name,
  schema,
  required,
  value,
  depth,
  onChange,
}: {
  name: string;
  schema: JsonSchema;
  required: boolean;
  value: unknown;
  depth: number;
  onChange: (value: unknown) => void;
}) {
  const object = isObject(value) ? value : undefined;
  const label = humanize(name);

  if (!object && !required) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/60 bg-card/30 px-3 py-2">
        <span className="text-sm font-medium">{label} (optional)</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange(defaultValue(schema, name))}
        >
          Add {label.toLowerCase()}
        </Button>
      </div>
    );
  }

  const current = object ?? (defaultValue(schema, name) as Record<string, unknown>);
  const requiredKeys = new Set(schema.required ?? []);

  return (
    <details
      className="rounded-md border border-border/70 bg-card/30"
      open={depth < 1 || required}
    >
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
        {label}
        {required ? "" : " (optional)"}
      </summary>
      <div className="space-y-4 border-t border-border/60 p-3">
        {Object.entries(schema.properties ?? {}).map(([key, property]) => (
          <SchemaField
            key={key}
            name={key}
            schema={property}
            required={requiredKeys.has(key)}
            value={current[key]}
            depth={depth + 1}
            onChange={(next) => onChange({ ...current, [key]: next })}
          />
        ))}
        {!required ? (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={() => onChange(undefined)}
            >
              Remove {label.toLowerCase()}
            </Button>
          </div>
        ) : null}
      </div>
    </details>
  );
}

function ArrayField({
  name,
  schema,
  required,
  value,
  onChange,
}: {
  name: string;
  schema: JsonSchema;
  required: boolean;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const items = Array.isArray(value) ? value : [];
  const itemSchema = schema.items ?? {};
  const itemType = typeOf(itemSchema);
  const label = humanize(name);
  const itemLabel = singular(label);

  function add() {
    onChange([...items, defaultValue(itemSchema, itemLabel)]);
  }

  function remove(index: number) {
    onChange(items.filter((_, itemIndex) => itemIndex !== index));
  }

  if (itemSchema.enum) {
    return (
      <div className="space-y-2 text-sm">
        <Label>{label}</Label>
        <div className="flex flex-wrap gap-3 rounded-md border border-border/60 bg-card/30 p-3">
          {itemSchema.enum.map((option) => {
            const optionValue = String(option);
            const checked = items.includes(optionValue);
            return (
              <label key={optionValue} className="flex items-center gap-2">
                <Checkbox
                  checked={checked}
                  onCheckedChange={(next) =>
                    onChange(
                      next
                        ? [...items, optionValue]
                        : items.filter((item) => item !== optionValue),
                    )
                  }
                />
                <span>{humanize(optionValue)}</span>
              </label>
            );
          })}
        </div>
      </div>
    );
  }

  if (itemType === "object") {
    const itemRequired = new Set(itemSchema.required ?? []);
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium">
            {label}
            {required ? "" : " (optional)"}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={add}>
            Add {itemLabel.toLowerCase()}
          </Button>
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground">No {label.toLowerCase()} yet.</p>
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => {
              const object = isObject(item) ? item : {};
              return (
                <div
                  key={index}
                  className="space-y-3 rounded-md border border-border/70 bg-card/30 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {itemLabel} {index + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => remove(index)}
                    >
                      Remove
                    </Button>
                  </div>
                  {Object.entries(itemSchema.properties ?? {}).map(
                    ([key, property]) => (
                      <SchemaField
                        key={key}
                        name={key}
                        schema={property}
                        required={itemRequired.has(key)}
                        value={object[key]}
                        depth={1}
                        onChange={(next) =>
                          onChange(
                            items.map((entry, itemIndex) =>
                              itemIndex === index
                                ? { ...object, [key]: next }
                                : entry,
                            ),
                          )
                        }
                      />
                    ),
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const numeric = itemType === "number" || itemType === "integer";
  const textValue = items
    .map((item) => (typeof item === "number" ? String(item) : String(item ?? "")))
    .join("\n");

  return (
    <div className="space-y-2 text-sm">
      <Label>
        {label}
        {required ? "" : " (optional)"}
      </Label>
      <Textarea
        value={textValue}
        onChange={(event) => {
          const lines = event.target.value.split("\n");
          if (numeric) {
            onChange(
              lines
                .map((line) => line.trim())
                .filter(Boolean)
                .map(Number)
                .filter((number) => Number.isFinite(number)),
            );
          } else {
            onChange(lines);
          }
        }}
        placeholder="One item per line"
      />
      <span className="block text-xs text-muted-foreground">
        One item per line.
      </span>
    </div>
  );
}
