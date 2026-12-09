export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function getRssCreatorXml(authorName: string | null): string {
  return authorName === null
    ? ""
    : `<dc:creator>${escapeXml(authorName)}</dc:creator>`;
}
