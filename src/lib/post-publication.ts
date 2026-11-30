export function getFirstPublishedAt(
  firstPublishedAt: Date | null,
  previousPublishedAt: Date | null,
  nextPublishedAt: Date | null,
): Date | null {
  return firstPublishedAt ?? previousPublishedAt ?? nextPublishedAt;
}
