import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { decryptToken } from "@/lib/crypto/aes";
import { refreshAccessToken } from "@/lib/youtube/oauth";
import {
  fetchChannelById,
  fetchLast7DaysAnalytics,
  fetchRecentUploads,
} from "@/lib/youtube/client";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const channelId = typeof body?.channelId === "string" ? body.channelId : "";
    if (!channelId) {
      return NextResponse.json({ error: "channelId is required" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: channel } = await supabase
      .from("channels")
      .select("*")
      .eq("id", channelId)
      .eq("user_id", user.id)
      .single();

    if (!channel) {
      return NextResponse.json({ error: "القناة غير موجودة" }, { status: 404 });
    }

    if (!channel.encrypted_refresh_token || !channel.token_iv || !channel.token_tag) {
      return NextResponse.json(
        { error: "رمز التحديث غير مكتمل لهذه القناة. أعد ربطها عبر Google." },
        { status: 400 }
      );
    }

    const refreshToken = decryptToken(
      channel.encrypted_refresh_token,
      channel.token_iv,
      channel.token_tag
    );
    const { access_token } = await refreshAccessToken(refreshToken);

    const item = await fetchChannelById(access_token, channel.youtube_channel_id);
    if (item) {
      await supabase
        .from("channels")
        .update({
          title: item.snippet?.title ?? channel.title,
          handle: item.snippet?.customUrl ?? channel.handle,
          subscriber_count: Number(item.statistics?.subscriberCount ?? 0),
          view_count: Number(item.statistics?.viewCount ?? 0),
          video_count: Number(item.statistics?.videoCount ?? 0),
          last_synced_at: new Date().toISOString(),
        })
        .eq("id", channel.id);

      const uploadsId = item.contentDetails?.relatedPlaylists?.uploads;
      if (uploadsId) {
        const videos = await fetchRecentUploads(access_token, uploadsId, 15);
        for (const v of videos) {
          await supabase.from("channel_videos").upsert(
            {
              channel_id: channel.id,
              youtube_video_id: v.id,
              title: v.snippet?.title ?? "",
              published_at: v.snippet?.publishedAt ?? null,
              view_count: Number(v.statistics?.viewCount ?? 0),
              like_count: Number(v.statistics?.likeCount ?? 0),
              comment_count: Number(v.statistics?.commentCount ?? 0),
              thumbnail_url: v.snippet?.thumbnails?.medium?.url ?? null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "channel_id,youtube_video_id" }
          );
        }
      }
    }

    // موحّد على آخر 7 أيام فقط
    const analytics = await fetchLast7DaysAnalytics(access_token, channel.youtube_channel_id);
    if (analytics) {
      await supabase.from("analytics_snapshots").upsert(
        {
          channel_id: channel.id,
          window_days: analytics.windowDays,
          snapshot_date: analytics.snapshotDate,
          views: analytics.views,
          watch_time_minutes: analytics.watchTimeMinutes,
          subscribers_gained: analytics.subscribersGained,
        },
        { onConflict: "channel_id,window_days,snapshot_date" }
      );
    }

    await supabase.from("audit_logs").insert({
      user_id: user.id,
      channel_id: channel.id,
      action: "YOUTUBE_CHANNEL_SYNCED",
      status: "SUCCESS",
      details: { window_days: 7 },
    });

    return NextResponse.json({ ok: true, window_days: 7 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "فشلت المزامنة";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
