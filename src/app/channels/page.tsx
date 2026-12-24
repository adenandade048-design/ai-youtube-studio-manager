import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TopNav } from "@/components/TopNav";
import { SyncChannelButton } from "@/components/SyncChannelButton";
import type { ChannelRecord, ChannelVideoRecord } from "@/types/database";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_state: "فشل التحقق الأمني من طلب OAuth. أعد المحاولة.",
  no_refresh_token: "لم يُرجع Google رمز التحديث (Refresh Token). احذف صلاحية التطبيق من حساب Google ثم أعد الربط.",
  no_channel: "لم يتم العثور على قناة يوتيوب مرتبطة بهذا الحساب.",
  db_error: "حدث خطأ أثناء حفظ القناة في قاعدة البيانات.",
  oauth_exchange_failed: "تعذر إتمام تبادل رمز التفويض مع Google.",
};

export default async function ChannelsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const sp = await searchParams;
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
    .limit(30);

  const videos = (videosData ?? []) as ChannelVideoRecord[];

  return (
    <div className="min-h-screen">
      <TopNav userEmail={user.email} />
      <main className="max-w-4xl mx-auto px-4 pt-5 pb-24 sm:pb-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">إدارة القنوات</h1>
            <p className="text-xs text-neutral-400">ربط قنوات YouTube عبر OAuth 2.0 ومزامنة الفيديوهات</p>
          </div>
          <a
            href="/api/auth/youtube/start"
            className="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl bg-amber-400 active:bg-amber-500 text-neutral-950 font-bold text-sm"
          >
            + ربط قناة يوتيوب
          </a>
        </div>

        {sp.connected === "1" && (
          <div className="bg-emerald-950/50 border border-emerald-800 text-emerald-200 p-3 rounded-xl text-sm">
            تم ربط قناة يوتيوب وحفظ رمز التحديث مشفراً بنجاح.
          </div>
        )}

        {sp.error && (
          <div className="bg-red-950/50 border border-red-800 text-red-200 p-3 rounded-xl text-sm">
            {ERROR_MESSAGES[sp.error] ?? "حدث خطأ أثناء ربط القناة."}
          </div>
        )}

        <div className="grid gap-4">
          {channels.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 text-center text-sm text-neutral-400">
              لا توجد قنوات مرتبطة حاليًا. اضغط على «+ ربط قناة يوتيوب» للبدء.
            </div>
          ) : (
            channels.map((ch) => (
              <div key={ch.id} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-bold text-lg truncate">{ch.title}</h2>
                    <p className="text-xs text-neutral-400 truncate">
                      {ch.handle ? `${ch.handle} · ` : ""}{ch.youtube_channel_id}
                    </p>
                    {ch.last_synced_at && (
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        آخر مزامنة: {new Date(ch.last_synced_at).toLocaleString("ar")}
                      </p>
                    )}
                  </div>
                  <SyncChannelButton channelId={ch.id} />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-neutral-950 p-3 rounded-xl">
                  <div>
                    <div className="text-xs text-neutral-400">المشتركون</div>
                    <div className="font-bold text-sm sm:text-base">{Number(ch.subscriber_count).toLocaleString("ar")}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-400">المشاهدات</div>
                    <div className="font-bold text-sm sm:text-base">{Number(ch.view_count).toLocaleString("ar")}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-400">الفيديوهات</div>
                    <div className="font-bold text-sm sm:text-base">{Number(ch.video_count).toLocaleString("ar")}</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <section className="space-y-2">
          <h2 className="font-bold text-base">الفيديوهات المجلوبة ({videos.length})</h2>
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
        </section>
      </main>
    </div>
  );
}
