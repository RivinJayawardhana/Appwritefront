const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? '/api' : '');

export interface TrackEventResponse {
  eventId: string;
  created: boolean;
  referralId?: string;
}

export interface Event {
  $id: string;
  workspaceId: string;
  type: string;
  idempotencyKey: string;
  payload: string;
  $createdAt?: string;
}

export interface ListEventsResponse {
  total: number;
  events: Event[];
}

export async function trackEvent(params: {
  workspaceId: string;
  type: string;
  payload: Record<string, unknown>;
  idempotencyKey: string;
}): Promise<TrackEventResponse> {
  const res = await fetch(`${API}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.details || data.error || 'Failed to track event');
  return data;
}

export async function listEvents(workspaceId: string, type?: string): Promise<ListEventsResponse> {
  const url = type
    ? `${API}/events?workspaceId=${encodeURIComponent(workspaceId)}&type=${encodeURIComponent(type)}`
    : `${API}/events?workspaceId=${encodeURIComponent(workspaceId)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.details || data.error || 'Failed to fetch events');
  return data;
}
