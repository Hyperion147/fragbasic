import { Badge } from "@/components/ui/badge";

export function CmsStatusBadge({ status }: { status: string }) {
  const published = status === "published";
  return (
    <Badge variant={published ? "default" : "secondary"}>
      {published ? "Published" : "Draft"}
    </Badge>
  );
}
