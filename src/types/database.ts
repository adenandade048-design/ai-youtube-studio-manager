export type ChannelRecord = {
  id: string;
  user_id: string;
  youtube_channel_id: string;
  title: string;
  handle: string | null;
  language: string;
  niche: string | null;
  subscriber_count: number;
  view_count: number;
  video_count: number;
  timezone: string;
  last_synced_at: string | null;
  created_at: string;
};

export type ChannelVideoRecord = {
  id: string;
  channel_id: string;
  youtube_video_id: string;
  title: string;
  published_at: string | null;
  view_count: number;
  like_count: number;
  comment_count: number;
  thumbnail_url: string | null;
};

export type AnalyticsSnapshotRecord = {
  id: string;
  channel_id: string;
  window_days: number;
  snapshot_date: string;
  views: number;
  watch_time_minutes: number;
  subscribers_gained: number;
};
