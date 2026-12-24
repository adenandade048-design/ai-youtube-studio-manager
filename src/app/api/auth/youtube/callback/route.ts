import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { exchangeCodeForTokens } from "@/lib/youtube/oauth";
import { fetchMineChannel } from "@/lib/youtube/client";
import { encryptToken } from "@/lib/crypto/aes";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("yt_oauth_state")?.value;

  const resClear = (path: string) => {
    const r = NextResponse.redirect(new URL(path, req.url));
    r.cookies.delete("yt_oauth_state");
    return r;
  };

  if (!code || !state || !expectedState || state !== expectedState) {
    return resClear("/channels?error=invalid_state");
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  let tokens: { access_token: string; expires_in: number; refresh_token?: string };
  try {
    tokens = await exchangeCodeForTokens(code);
  } catch {
    return resClear("/channels?error=oauth_exchange_failed");
  }

  if (!tokens.refresh_token) {
    return resClear("/channels?error=no_refresh_token");
  }

  const ytChannel = await fetchMineChannel(tokens.access_token);
  if (!ytChannel) {
    return resClear("/channels?error=no_channel");
  }

  const enc = encryptToken(tokens.refresh_token);
  const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();

  const { data: savedChannel, error } = await supabase
    .from("channels")
    .upsert(
      {
        user_id: user.id,
        youtube_channel_id: ytChannel.id,
        title: ytChannel.snippet?.title ?? "قناة يوتيوب",
        handle: ytChannel.snippet?.customUrl ?? null,
        subscriber_count: Number(ytChannel.statistics?.subscriberCount ?? 0),
        view_count: Number(ytChannel.statistics?.viewCount ?? 0),
        video_count: Number(ytChannel.statistics?.videoCount ?? 0),
        encrypted_refresh_token: enc.cipherText,
        token_iv: enc.iv,
        token_tag: enc.tag,
        token_expires_at: expiresAt,
        last_synced_at: new Date().toISOString(),
      },
      { onConflict: "user_id,youtube_channel_id" }
    )
    .select("id")
    .single();

  if (error || !savedChannel) {
    return resClear("/channels?error=db_error");
  }

  await supabase.from("audit_logs").insert({
    user_id: user.id,
    channel_id: savedChannel.id,
    action: "YOUTUBE_CHANNEL_CONNECTED",
    status: "SUCCESS",
    details: { youtube_channel_id: ytChannel.id },
  });

  return resClear("/channels?connected=1");
}
