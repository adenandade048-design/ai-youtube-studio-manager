import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildGoogleAuthUrl } from "@/lib/youtube/oauth";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    const state = crypto.randomBytes(24).toString("hex");
    const authUrl = buildGoogleAuthUrl(state);
    const res = NextResponse.redirect(authUrl);

    res.cookies.set("yt_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });

    return res;
  } catch {
    return NextResponse.redirect(new URL("/channels?error=oauth_exchange_failed", req.url));
  }
}
