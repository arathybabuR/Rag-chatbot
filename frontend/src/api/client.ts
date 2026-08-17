const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const WS_URL = BASE_URL.replace(/^http/, "ws");

export async function createSession(): Promise<string> {
  const res = await fetch(`${BASE_URL}/session`, { method: "POST" });
  const data = await res.json();
  return data.session_id as string;
}

export async function getCollections(): Promise<string[]> {
  const res = await fetch(`${BASE_URL}/collections`);
  const data = await res.json();
  return data.collections as string[];
}

export async function ingestFiles(
  files: File[],
  collectionName: string
): Promise<string> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  form.append("collection_name", collectionName);
  const res = await fetch(`${BASE_URL}/ingest/files`, {
    method: "POST",
    body: form,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail ?? "Ingest failed");
  return data.message as string;
}

export async function ingestUrls(
  urls: string[],
  collectionName: string
): Promise<string> {
  const res = await fetch(`${BASE_URL}/ingest/urls`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ urls, collection_name: collectionName }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail ?? "Ingest failed");
  return data.message as string;
}

export function createChatSocket(): WebSocket {
  return new WebSocket(`${WS_URL}/ws/chat`);
}
