export function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

export function lines(value: unknown) {
  return Array.isArray(value) ? value.map(String).join("\n") : "";
}
