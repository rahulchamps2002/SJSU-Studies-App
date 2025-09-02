export function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 60);
}
export function randomSuffix(len = 6) {
  return Math.random().toString(36).slice(2, 2 + len);
}
