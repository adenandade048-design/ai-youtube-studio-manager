"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function TopNav({ userEmail }: { userEmail?: string | null }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const navItems = [
    { href: "/", label: "نظرة عامة" },
    { href: "/channels", label: "إدارة القنوات" },
  ];

  return (
    <>
      <header className="sticky top-0 z-20 bg-neutral-950/95 backdrop-blur border-b border-neutral-800 safe-top">
        <div className="max-w-4xl mx-auto px-4 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/icons/icon.svg"
              alt="شعار التطبيق"
              className="w-7 h-7 rounded-lg shrink-0"
            />
            <span className="font-bold text-sm sm:text-base truncate">
              AI YouTube Studio
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-amber-400 shrink-0">
              المرحلة 1
            </span>
          </div>

          <nav className="hidden sm:flex items-center gap-2">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? "bg-amber-400 text-neutral-950"
                      : "bg-neutral-900 text-neutral-300 hover:bg-neutral-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {userEmail && (
              <button
                onClick={handleSignOut}
                className="px-3 py-1.5 rounded-lg text-sm bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white"
              >
                خروج
              </button>
            )}
          </nav>

          {userEmail && (
            <button
              onClick={handleSignOut}
              className="sm:hidden px-3 py-1.5 rounded-lg text-xs bg-neutral-900 border border-neutral-800 text-neutral-300 active:bg-neutral-800 shrink-0"
            >
              خروج
            </button>
          )}
        </div>
      </header>

      {/* شريط تنقل سفلي مخصص لهواتف Android */}
      <nav
        aria-label="التنقل الرئيسي"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-neutral-950/95 backdrop-blur border-t border-neutral-800 safe-bottom"
      >
        <div className="grid grid-cols-3 gap-1 px-2 pt-2">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center py-2 rounded-xl text-xs font-medium transition ${
              pathname === "/"
                ? "bg-amber-400/15 text-amber-400"
                : "text-neutral-400 active:bg-neutral-900"
            }`}
          >
            <svg className="w-5 h-5 mb-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0h6" />
            </svg>
            <span>نظرة عامة</span>
          </Link>

          <Link
            href="/channels"
            className={`flex flex-col items-center justify-center py-2 rounded-xl text-xs font-medium transition ${
              pathname === "/channels"
                ? "bg-amber-400/15 text-amber-400"
                : "text-neutral-400 active:bg-neutral-900"
            }`}
          >
            <svg className="w-5 h-5 mb-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span>القنوات</span>
          </Link>

          <a
            href="/api/auth/youtube/start"
            className="flex flex-col items-center justify-center py-2 rounded-xl text-xs font-medium text-neutral-400 active:bg-neutral-900 transition"
          >
            <svg className="w-5 h-5 mb-0.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>ربط قناة</span>
          </a>
        </div>
      </nav>
    </>
  );
}
