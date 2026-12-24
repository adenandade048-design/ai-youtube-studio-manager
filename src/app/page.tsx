import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TopNav } from "@/components/TopNav";
import { SyncChannelButton } from "@/components/SyncChannelButton";
import type { AnalyticsSnapshotRecord, ChannelRecord, ChannelVideoRecord } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: channelsData } = await supabase
    .from("channels")
    .select("id,user_id,youtube_channel_id,title,handle,language,niche,subscriber_count,view_count,video_count,timezone,last_synced_at,created_at")
    .order("created_at", { ascending: false });

  const channels = (channelsData ?? []) as ChannelRecord[];

  const { data: videosData } = await supabase
    .from("channel_videos")
    .select("id,channel_id,youtube_video_id,title,published_at,view_count,like_count,comment_count,thumbnail_url")
    .order("view_count", { ascending: false })
    .limit(10);

  const videos = (videosData ?? []) as ChannelVideoRecord[];

  const { data: snapshotsData } = await supabase
    .from("analytics_snapshots")
    .select("id,channel_id,window_days,snapshot_date,views,watch_time_minutes,subscribers_gained")
    .eq("window_days", 7)
    .order("snapshot_date", { ascending: false })
    .limit(50);

  const snapshots = (snapshotsData ?? []) as AnalyticsSnapshotRecord[];

  // إصلاح خطأ الحساب: أخذ أحدث لقطة 7 أيام فقط لكل قناة لتفادي تكرار الجمع عبر أيام متعددة
  const latestByChannel = new Map<string, AnalyticsSnapshotRecord>();
  for (const s of snapshots) {
    if (!latestByChannel.has(s.channel_id)) {
      latestByChannel.set(s.channel_id, s);
    }
  }
  const latestSnapshots = Array.from(latestByChannel.values());

  const totalSubs = channels.reduce((acc, c) => acc + Number(c.subscriber_count || 0), 0);
  const totalViews = channels.reduce((acc, c) => acc + Number(c.view_count || 0), 0);
  const total7dWatchMinutes = latestSnapshots.reduce((acc, s) => acc + Number(s.watch_time_minutes || 0), 0);

  return (
    <div className="min-h-screen">
      <TopNav userEmail={user.email} />
      <main className="max-w-4xl mx-auto px-4 pt-5 pb-24 sm:pb-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">نظرة عامة</h1>
            <p className="text-xs text-neutral-400">ملخص القنوات المرتبطة وتحليلات آخر 7 أيام</p>
          </div>
          <Link
            href="/channels"
            className="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl bg-amber-400 active:bg-amber-500 text-neutral-950 font-bold text-sm"
          >
            إدارة القنوات وربط يوتيوب
          </Link>
        </div>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
            <div className="text-xs text-neutral-400">إجمالي المشتركين</div>
            <div className="text-2xl font-bold mt-1">{totalSubs.toLocaleString("ar")}</div>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
            <div className="text-xs text-neutral-400">إجمالي المشاهدات</div>
            <div className="text-2xl font-bold mt-1">{totalViews.toLocaleString("ar")}</div>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
            <div className="text-xs text-neutral-400">مشاهدة آخر 7 أيام (دقائق)</div>
            <div className="text-2xl font-bold mt-1 text-amber-400">
              {Math.round(total7dWatchMinutes).toLocaleString("ar")}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-bold text-base">القنوات</h2>
          {channels.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 text-center space-y-3">
              <p className="text-sm text-neutral-300">لم تقم بربط أي قناة يوتيوب بعد.</p>
              <a
                href="/api/auth/youtube/start"
                className="inline-flex items-center min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-400 active:bg-amber-500 text-neutral-950 font-bold text-sm"
              >
                + ربط قناة يوتيوب الآن
              </a>
            </div>
          ) : (
            <div className="grid gap-3">
              {channels.map((ch) => (
                <div
                  key={ch.id}
                  className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-base truncate">{ch.title}</div>
                    <div className="text-xs text-neutral-400 truncate">
                      {ch.handle ? `${ch.handle} · ` : ""}{ch.youtube_channel_id}
                    </div>
                  </div>
                  <SyncChannelButton channelId={ch.id} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base">أبرز الفيديوهات المزامنة</h2>
          {videos.length === 0 ? (
            <p className="text-xs text-neutral-500 bg-neutral-900/60 border border-neutral-800 rounded-xl p-4 text-center">
              لا توجد فيديوهات مزامنة بعد. اضغط «مزامنة الآن» لجلب أحدث الفيديوهات.
            </p>
          ) : (
            <div className="space-y-2">
              {videos.map((v) => (
                <div
                  key={v.id}
                  className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {v.thumbnail_url ? (
                      <img
                        src={v.thumbnail_url}
                        alt={v.title}
                        className="w-16 h-10 object-cover rounded-lg shrink-0 bg-neutral-800"
                      />
                    ) : null}
                    <span className="text-sm font-medium line-clamp-2">{v.title}</span>
                  </div>
                  <span className="text-xs text-amber-400 shrink-0">
                    {Number(v.view_count).toLocaleString("ar")} مشاهدة
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
