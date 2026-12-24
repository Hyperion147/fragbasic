const HTTPS_URL_PATTERN = /^https:\/\/[^\s]+$/i;
const ISO_COUNTRY_PATTERN = /^[A-Z]{2}$/;
const RELATIVE_PATH_PATTERN = /^\/(?!\/)[^\s]*$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isAffiliateOfferId(value: string) {
  return UUID_PATTERN.test(value);
}

export function safeAffiliateUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!HTTPS_URL_PATTERN.test(trimmed) || /[\u0000-\u0020\u007f]/.test(trimmed)) {
    return undefined;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

export function safeCountryCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const country = value.trim().toUpperCase();
  return ISO_COUNTRY_PATTERN.test(country) ? country : null;
}

export function safeRelativeSourcePath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return null;
  if (!RELATIVE_PATH_PATTERN.test(trimmed) || trimmed.includes("\\") || trimmed.includes("..")) {
    return null;
  }
  try {
    const url = new URL(trimmed, "https://fragbasic.fun");
    if (url.origin !== "https://fragbasic.fun") return null;
    return `${url.pathname}${url.search}` || "/";
  } catch {
    return null;
  }
}

export function sourcePathFromReferer(
  referer: string | null,
  requestUrl: string,
): string | null {
  if (!referer) return null;
  try {
    const refererUrl = new URL(referer);
    const current = new URL(requestUrl);
    if (refererUrl.origin !== current.origin) return null;
    return safeRelativeSourcePath(`${refererUrl.pathname}${refererUrl.search}`);
  } catch {
    return null;
  }
}

export function applyAffiliateQueryParam(
  affiliateUrl: string,
  paramName: string,
  paramValue: string,
): string | undefined {
  const safeUrl = safeAffiliateUrl(affiliateUrl);
  const name = paramName.trim();
  const value = paramValue.trim();
  if (!safeUrl || !name || !value) return undefined;
  if (!/^[A-Za-z0-9._~-]+$/.test(name) || /[\u0000-\u001f\u007f]/.test(value)) {
    return undefined;
  }
  const url = new URL(safeUrl);
  url.searchParams.set(name, value);
  return safeAffiliateUrl(url.href);
}

export function visitorCountryFromHeaders(headers: Headers): string | null {
  return (
    safeCountryCode(headers.get("x-vercel-ip-country")) ??
    safeCountryCode(headers.get("cf-ipcountry")) ??
    safeCountryCode(headers.get("x-country-code"))
  );
}
