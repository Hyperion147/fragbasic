import { permanentRedirect } from "next/navigation";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function BrowseMouseSkatesRedirectPage({
  searchParams,
}: Props) {
  const resolved = await searchParams;
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(resolved)) {
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (entry) params.append(key, entry);
      }
    } else if (typeof value === "string" && value) {
      params.set(key, value);
    }
  }

  const query = params.toString();
  permanentRedirect(
    query ? `/accessories/mouse-skates?${query}` : "/accessories/mouse-skates",
  );
}
