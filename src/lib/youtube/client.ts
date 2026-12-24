export const ANALYTICS_WINDOW_DAYS = 7;

export type YouTubeChannelItem = {
  id: string;
  snippet?: {
    title?: string;
    customUrl?: string;
  };
  statistics?: {
    subscriberCount?: string;
    viewCount?: string;
    videoCount?: string;
  };
  contentDetails?: {
    relatedPlaylists?: {
      uploads?: string;
    };
  };
};

export async function fetchMineChannel(accessToken: string): Promise<YouTubeChannelItem | null> {
  const res = await fetch(
    "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&mine=true",
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  if (!res.ok) throw new Error(`YouTube channels.list failed (${res.status})`);
  const data = await res.json();
  return data.items?.[0] ?? null;
}

export async function fetchChannelById(accessToken: string, channelId: string): Promise<YouTubeChannelItem | null> {
  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(channelId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  if (!res.ok) throw new Error(`YouTube channels.list by id failed (${res.status})`);
  const data = await res.json();
  return data.items?.[0] ?? null;
}

export async function fetchRecentUploads(accessToken: string, uploadsPlaylistId: string, maxResults = 15) {
  const plRes = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=${maxResults}`,
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  if (!plRes.ok) throw new Error(`playlistItems failed (${plRes.status})`);
  const plData = await plRes.json();
  const videoIds: string[] = (plData.items ?? [])
    .map((p: { snippet?: { resourceId?: { videoId?: string } } }) => p.snippet?.resourceId?.videoId)
    .filter((id: unknown): id is string => typeof id === "string" && id.length > 0);

  if (videoIds.length === 0) return [];

  const vRes = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoIds.map(encodeURIComponent).join(",")}`,
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }
  );
  if (!vRes.ok) throw new Error(`videos.list failed (${vRes.status})`);
  const vData = await vRes.json();
  return (vData.items ?? []) as Array<{
    id: string;
    snippet?: { title?: string; publishedAt?: string; thumbnails?: { medium?: { url?: string } } };
    statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
  }>;
}

export async function fetchLast7DaysAnalytics(accessToken: string, youtubeChannelId: string) {
  const endDate = new Date().toISOString().slice(0, 10);
  const startDate = new Date(Date.now() - ANALYTICS_WINDOW_DAYS * 86400000).toISOString().slice(0, 10);
  const url = new URL("https://youtubeanalytics.googleapis.com/v2/reports");
  url.searchParams.set("ids", `channel==${youtubeChannelId}`);
  url.searchParams.set("startDate", startDate);
  url.searchParams.set("endDate", endDate);
  url.searchParams.set("metrics", "views,estimatedMinutesWatched,subscribersGained");

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = await res.json();
  const row = data.rows?.[0];
  if (!row) return null;
  return {
    windowDays: ANALYTICS_WINDOW_DAYS,
    snapshotDate: endDate,
    views: Number(row[0] ?? 0),
    watchTimeMinutes: Number(row[1] ?? 0),
    subscribersGained: Number(row[2] ?? 0),
  };
}
