/** Turn stored avoid-if phrases into clauses that read after "Avoid it if you". */
export function formatAvoidIfClause(value: string) {
  return value
    .trim()
    .replace(/^(you\s+)?(want|need)\s+/i, "")
    .replace(/\.$/, "");
}

export function formatAvoidIfList(values: readonly string[], limit = 2) {
  const clauses = values.slice(0, limit).map(formatAvoidIfClause).filter(Boolean);
  return clauses.join("; ") || "a different fit or tuning";
}

/** Keep formatted signature labels intact in running copy. */
export function formatSignatureInCopy(label: string) {
  return label;
}
