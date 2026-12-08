export type WrappedMarkdownSelection = {
  value: string;
  selectionStart: number;
  selectionEnd: number;
};

export function wrapMarkdownSelection(
  content: string,
  start: number,
  end: number,
  marker: string,
  placeholder: string,
): WrappedMarkdownSelection {
  const selected = content.slice(start, end);
  const text = selected || placeholder;
  const value = `${content.slice(0, start)}${marker}${text}${marker}${content.slice(end)}`;
  const selectionStart = start + marker.length;

  return {
    value,
    selectionStart,
    selectionEnd: selectionStart + text.length,
  };
}
