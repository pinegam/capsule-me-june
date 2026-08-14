"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { assertSupabaseConfigured, supabase } from "@/lib/supabase";
import { createCapsule } from "@/lib/capsules";

type PreviewItem = {
  id: string;
  file: File;
  url: string;
};

function getExtension(file: File) {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]+$/.test(fromName)) return fromName;

  const fromType = file.type.split("/")[1];
  if (fromType && /^[a-z0-9]+$/.test(fromType)) return fromType;

  return "bin";
}

export default function NewCapsulePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [to, setTo] = useState("");
  const [letter, setLetter] = useState("");
  const [openAt, setOpenAt] = useState("");
  const [previews, setPreviews] = useState<PreviewItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    return () => {
      previews.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [previews]);

  const canSubmit = useMemo(
    () => authReady && !submitting,
    [authReady, submitting],
  );

  function handleFilesChange(files: FileList | null) {
    if (!files) return;

    setPreviews((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.url));

      return Array.from(files).map((file, index) => ({
        id: `${file.lastModified}-${index}-${file.size}`,
        file,
        url: URL.createObjectURL(file),
      }));
    });
  }

  async function uploadPhotos(files: File[]) {
    assertSupabaseConfigured();

    const stamp = Date.now();
    const uploadedPaths: string[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const ext = getExtension(file);
      const path = `${stamp}_${i}.${ext}`;

      const { error } = await supabase.storage
        .from("capsule-me")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type || undefined,
        });

      if (error) {
        throw error;
      }

      uploadedPaths.push(path);
    }

    return uploadedPaths;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      alert("로그인 먼저!");
      return;
    }

    setSubmitting(true);

    try {
      const photoPaths = await uploadPhotos(previews.map((item) => item.file));
      await createCapsule({
        uid: user.uid,
        to: to.trim(),
        letter: letter.trim(),
        openAt,
        photoPaths,
      });
      alert("캡슐을 묻었어요.");
      setTo("");
      setLetter("");
      setOpenAt("");
      setPreviews((prev) => {
        prev.forEach((item) => URL.revokeObjectURL(item.url));
        return [];
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "업로드에 실패했습니다.";
      alert(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-full flex-1 items-center justify-center bg-gradient-to-b from-slate-100 via-sky-50 to-teal-50 px-6 py-16">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg space-y-5 rounded-3xl border border-white/70 bg-white/75 px-8 py-10 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.25)] backdrop-blur-sm"
      >
        <h1 className="text-center text-3xl font-semibold tracking-tight text-slate-800">
          캡슐 묻기
        </h1>

        <label className="block space-y-2 text-left">
          <span className="text-sm font-medium text-slate-600">받는 사람</span>
          <input
            type="text"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            required
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-slate-400"
            placeholder="누구에게 묻을까요?"
          />
        </label>

        <label className="block space-y-2 text-left">
          <span className="text-sm font-medium text-slate-600">편지</span>
          <textarea
            value={letter}
            onChange={(e) => setLetter(e.target.value)}
            required
            rows={6}
            className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-slate-400"
            placeholder="미래의 마음을 적어보세요"
          />
        </label>

        <label className="block space-y-2 text-left">
          <span className="text-sm font-medium text-slate-600">열람일</span>
          <input
            type="datetime-local"
            value={openAt}
            onChange={(e) => setOpenAt(e.target.value)}
            required
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-slate-400"
          />
        </label>

        <label className="block space-y-2 text-left">
          <span className="text-sm font-medium text-slate-600">사진</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleFilesChange(e.target.files)}
            className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-800 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-700"
          />
        </label>

        {previews.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {previews.map((item) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={item.id}
                src={item.url}
                alt="선택한 사진 미리보기"
                className="h-20 w-20 rounded-2xl object-cover ring-1 ring-slate-200"
              />
            ))}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex w-full items-center justify-center rounded-2xl bg-slate-800 px-7 py-3.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "묻는 중" : "캡슐 묻기"}
        </button>
      </form>
    </div>
  );
}
