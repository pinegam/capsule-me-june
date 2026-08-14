"use client";

import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  getPhotoPublicUrls,
  getReadyCapsules,
  markCapsuleOpened,
  subscribeUnopenedCapsules,
  type Capsule,
} from "@/lib/capsules";

export function CapsuleReadyPopup() {
  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [current, setCurrent] = useState<Capsule | null>(null);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    let unsubscribeCapsules: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      unsubscribeCapsules?.();
      unsubscribeCapsules = undefined;
      setCapsules([]);
      setCurrent(null);

      if (!user) return;

      unsubscribeCapsules = subscribeUnopenedCapsules(user.uid, setCapsules);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeCapsules?.();
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 15_000);

    return () => window.clearInterval(timer);
  }, []);

  const ready = useMemo(
    () => getReadyCapsules(capsules, now),
    [capsules, now],
  );

  useEffect(() => {
    if (!current) {
      setCurrent(ready[0] ?? null);
      return;
    }

    const stillReady = ready.find((item) => item.id === current.id);
    if (!stillReady) {
      setCurrent(ready[0] ?? null);
    }
  }, [current, ready]);

  async function handleClose() {
    if (!current || closing) return;
    setClosing(true);

    try {
      await markCapsuleOpened(current.id);
      setCurrent(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "열람 처리에 실패했습니다.";
      alert(message);
    } finally {
      setClosing(false);
    }
  }

  if (!current) return null;

  const photos = getPhotoPublicUrls(current.photoPaths);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="capsule-ready-title"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/70 bg-white px-6 py-8 shadow-2xl"
      >
        <p className="text-center text-xs tracking-[0.2em] text-teal-600">
          TIME CAPSULE OPEN
        </p>
        <h2
          id="capsule-ready-title"
          className="mt-2 text-center text-2xl font-semibold text-slate-800"
        >
          타임캡슐이 열렸어요
        </h2>
        <p className="mt-2 text-center text-sm text-slate-500">
          To. {current.to}
        </p>

        <p className="mt-6 whitespace-pre-wrap rounded-2xl bg-slate-50 px-4 py-4 text-left text-sm leading-relaxed text-slate-700">
          {current.letter}
        </p>

        {photos.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-3">
            {photos.map((url) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={url}
                src={url}
                alt="캡슐 사진"
                className="h-24 w-24 rounded-2xl object-cover ring-1 ring-slate-200"
              />
            ))}
          </div>
        ) : null}

        <p className="mt-4 text-center text-xs text-slate-400">
          열람일 {current.openAt.toLocaleString("ko-KR")}
        </p>

        <button
          type="button"
          onClick={handleClose}
          disabled={closing}
          className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-slate-800 px-7 py-3.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-60"
        >
          {closing ? "닫는 중..." : "확인"}
        </button>
      </div>
    </div>
  );
}
