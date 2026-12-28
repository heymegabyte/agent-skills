function requestFields(input: object, indexed = false): URLSearchParams {
  const fields = new URLSearchParams();
  function add(key: string, value: unknown): void {
    if (value === undefined) return;
    if (Array.isArray(value)) {
      value.forEach((entry, i) => add(indexed ? key + '[' + i + ']' : key, entry));
    } else if (value !== null && typeof value === 'object') {
      if (indexed) {
        for (const [child, entry] of Object.entries(value)) add(key + '[' + child + ']', entry);
      } else fields.append(key, JSON.stringify(value));
    } else fields.append(key, value === null ? '' : String(value));
  }
  for (const [key, value] of Object.entries(input)) add(key, value);
  return fields;
}
