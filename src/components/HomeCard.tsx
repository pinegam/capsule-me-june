"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  formatCountdown,
  getCoverPhotoUrl,
  subscribeAllCapsules,
  type Capsule,
} from "@/lib/capsules";

export function HomeCard() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [capsulesLoading, setCapsulesLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAllCapsules((items) => {
      setCapsules(items);
      setCapsulesLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 60_000);

    return () => window.clearInterval(timer);
  }, []);

  async function handleGoogleSignIn() {
    setError(null);
    setSigningIn(true);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "로그인에 실패했습니다.";
      setError(message);
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    setError(null);
    try {
      await signOut(auth);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "로그아웃에 실패했습니다.";
      setError(message);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10">
      <header className="rounded-3xl border border-white/70 bg-white/75 px-8 py-10 text-center shadow-[0_20px_50px_-20px_rgba(15,23,42,0.25)] backdrop-blur-sm sm:px-10">
        <h1 className="text-5xl font-semibold tracking-tight text-slate-800">
          캡슐 미
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-500">
          사진과 편지를 묻고 열람일에 함께 열어요
        </p>

        <div className="mx-auto mt-8 max-w-md space-y-4">
          {authLoading ? (
            <p className="text-sm text-slate-400">로그인 상태 확인 중...</p>
          ) : user ? (
            <>
              <div className="flex items-center justify-center gap-3 rounded-2xl bg-slate-50/80 px-4 py-4">
                {user.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? "프로필"}
                    className="h-10 w-10 rounded-full border border-slate-200"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-sm font-medium text-slate-600">
                    {(user.displayName ?? user.email ?? "?").slice(0, 1)}
                  </div>
                )}
                <div className="text-left">
                  <p className="text-sm font-medium text-slate-800">
                    {user.displayName ?? "사용자"}
                  </p>
                  <p className="text-xs text-slate-400">{user.email}</p>
                </div>
              </div>

              <Link
                href="/new"
                className="inline-flex w-full items-center justify-center rounded-2xl bg-slate-800 px-7 py-3.5 text-sm font-medium text-white transition hover:bg-slate-700"
              >
                캡슐 묻으러 가기
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-white px-7 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                로그아웃
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="inline-flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-7 py-3.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <GoogleIcon />
              {signingIn ? "로그인 중..." : "Google로 로그인"}
            </button>
          )}

          {error ? (
            <p className="text-left text-xs leading-relaxed text-rose-500">
              {error}
            </p>
          ) : null}
        </div>
      </header>

      <section>
        <div className="mb-5 flex items-end justify-between gap-3 px-1">
          <div>
            <h2 className="text-xl font-semibold text-slate-800">타임캡슐</h2>
            <p className="mt-1 text-sm text-slate-500">
              누가 누구를 위해 묻었는지 한눈에 볼 수 있어요
            </p>
          </div>
          <p className="text-xs text-slate-400">{capsules.length}개</p>
        </div>

        {capsulesLoading ? (
          <p className="rounded-3xl bg-white/60 px-6 py-10 text-center text-sm text-slate-400">
            캡슐을 불러오는 중...
          </p>
        ) : capsules.length === 0 ? (
          <p className="rounded-3xl bg-white/60 px-6 py-10 text-center text-sm text-slate-400">
            아직 묻힌 캡슐이 없어요
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {capsules.map((capsule) => {
              const cover = getCoverPhotoUrl(capsule.photoPaths);
              const countdown = formatCountdown(capsule.openAt, now);
              const isReady = countdown === "D-DAY";

              return (
                <article
                  key={capsule.id}
                  className="overflow-hidden rounded-3xl border border-white/70 bg-white/80 shadow-[0_12px_30px_-18px_rgba(15,23,42,0.35)] backdrop-blur-sm"
                >
                  <div className="relative aspect-[4/3] bg-slate-100">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt={`${capsule.to}에게 보낸 캡슐`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        사진 없음
                      </div>
                    )}
                    <span
                      className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-medium ${
                        isReady
                          ? "bg-teal-600 text-white"
                          : "bg-white/90 text-slate-700"
                      }`}
                    >
                      {countdown}
                    </span>
                  </div>
                  <div className="px-4 py-4">
                    <p className="text-xs text-slate-400">To.</p>
                    <h3 className="mt-1 truncate text-lg font-semibold text-slate-800">
                      {capsule.to}
                    </h3>
                    <p className="mt-2 text-xs text-slate-400">
                      열람일 {capsule.openAt.toLocaleString("ko-KR")}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.03 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.03 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}
