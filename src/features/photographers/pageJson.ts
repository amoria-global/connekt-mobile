/** JSON for inside a script tag: a name can neither close the tag nor start another. It reads back the same. */
export function pageJson(data: unknown): string {
  return JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}
