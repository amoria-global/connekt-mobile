/**
 * What the app's player is given for a video wish. New wishes are public files, so the bare address is enough. A wish
 * that is still in the login-only chat folder needs the signed-in person's token, which the player has to be told to
 * send (it sends nothing by itself, so the request was a 401).
 */
export type WishVideoSource = { uri: string; headers?: Record<string, string> };

export function wishVideoSource(url: string, token?: string | null): WishVideoSource {
  if (token && url.includes('/uploads/chat/')) return { uri: url, headers: { Authorization: `Bearer ${token}` } };
  return { uri: url };
}
