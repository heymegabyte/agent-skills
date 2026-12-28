function requestParts(input: object): FormData {
  const parts = new FormData();
  function append(key: string, value: unknown): void {
    if (value === undefined) return;
    if (Array.isArray(value)) {
      for (const item of value) append(key, item);
    } else if (value && typeof value === 'object' && 'filename' in value && 'base64' in value &&
        typeof value.filename === 'string' && typeof value.base64 === 'string') {
      const bytes = Uint8Array.from(atob(value.base64), char => char.charCodeAt(0));
      parts.append(key, new Blob([bytes]), value.filename);
    } else if (value && typeof value === 'object') {
      for (const [child, item] of Object.entries(value)) append(key + '[' + child + ']', item);
    } else parts.append(key, String(value ?? ''));
  }
  for (const [key, value] of Object.entries(input)) append(key, value);
  return parts;
}
