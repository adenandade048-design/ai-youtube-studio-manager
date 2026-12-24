"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        router.push("/");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setInfoMsg("تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيد الحساب ثم سجّل الدخول.");
        }
      }
    } catch {
      setErrorMsg("تعذر الاتصال بـ Supabase. تحقق من المتغيرات البيئية.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col justify-center max-w-md mx-auto px-4 py-10 space-y-6">
      <div className="space-y-2 text-center">
        <img
          src="/icons/icon.svg"
          alt="شعار مدير استوديو يوتيوب"
          className="w-16 h-16 mx-auto rounded-2xl shadow-lg"
        />
        <h1 className="text-2xl font-bold text-amber-400">AI YouTube Studio Manager</h1>
        <p className="text-sm text-neutral-400">
          {mode === "login" ? "تسجيل الدخول لإدارة قنواتك" : "إنشاء حساب جديد للمدير"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-neutral-900 p-1.5 rounded-xl border border-neutral-800">
        <button
          type="button"
          onClick={() => { setMode("login"); setErrorMsg(null); setInfoMsg(null); }}
          className={`min-h-[42px] py-2 rounded-lg text-sm font-bold transition ${
            mode === "login" ? "bg-amber-400 text-neutral-950" : "text-neutral-300"
          }`}
        >
          تسجيل الدخول
        </button>
        <button
          type="button"
          onClick={() => { setMode("signup"); setErrorMsg(null); setInfoMsg(null); }}
          className={`min-h-[42px] py-2 rounded-lg text-sm font-bold transition ${
            mode === "signup" ? "bg-amber-400 text-neutral-950" : "text-neutral-300"
          }`}
        >
          إنشاء حساب
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 bg-neutral-900 border border-neutral-800 rounded-2xl p-5"
      >
        <div className="space-y-1">
          <label className="text-xs text-neutral-300">البريد الإلكتروني</label>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full min-h-[46px] p-3 rounded-xl bg-neutral-950 border border-neutral-700 text-sm focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-neutral-300">كلمة المرور</label>
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="6 أحرف على الأقل"
            className="w-full min-h-[46px] p-3 rounded-xl bg-neutral-950 border border-neutral-700 text-sm focus:outline-none focus:border-amber-400"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[48px] py-3 rounded-xl bg-amber-400 active:bg-amber-500 text-neutral-950 font-bold text-sm disabled:opacity-50"
        >
          {loading ? "جارٍ التنفيذ..." : mode === "login" ? "دخول" : "إنشاء حساب"}
        </button>

        {errorMsg && <p className="text-xs text-red-400 bg-red-950/40 border border-red-900 p-3 rounded-lg">{errorMsg}</p>}
        {infoMsg && <p className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-900 p-3 rounded-lg">{infoMsg}</p>}
      </form>
    </main>
  );
}
