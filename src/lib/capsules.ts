import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  doc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { supabase } from "@/lib/supabase";

export type Capsule = {
  id: string;
  uid: string;
  to: string;
  letter: string;
  openAt: Date;
  photoPaths: string[];
  opened: boolean;
};

export type CapsuleInput = {
  uid: string;
  to: string;
  letter: string;
  openAt: string;
  photoPaths: string[];
};

function mapCapsuleDoc(id: string, data: Record<string, unknown>): Capsule {
  const openAtRaw = data.openAt;
  const openAt =
    openAtRaw instanceof Timestamp
      ? openAtRaw.toDate()
      : new Date(openAtRaw as string | number | Date);

  return {
    id,
    uid: data.uid as string,
    to: data.to as string,
    letter: data.letter as string,
    openAt,
    photoPaths: (data.photoPaths as string[]) ?? [],
    opened: Boolean(data.opened),
  };
}

export function getPhotoPublicUrls(photoPaths: string[]) {
  return photoPaths.map((path) => {
    const { data } = supabase.storage.from("capsule-me").getPublicUrl(path);
    return data.publicUrl;
  });
}

export function getCoverPhotoUrl(photoPaths: string[]) {
  const [first] = getPhotoPublicUrls(photoPaths);
  return first ?? null;
}

export async function createCapsule(input: CapsuleInput) {
  const ref = await addDoc(collection(db, "capsules"), {
    uid: input.uid,
    to: input.to,
    letter: input.letter,
    openAt: Timestamp.fromDate(new Date(input.openAt)),
    photoPaths: input.photoPaths,
    opened: false,
    createdAt: serverTimestamp(),
  });

  return ref.id;
}

export async function markCapsuleOpened(id: string) {
  await updateDoc(doc(db, "capsules", id), { opened: true });
}

export function subscribeAllCapsules(
  onChange: (capsules: Capsule[]) => void,
): Unsubscribe {
  const q = query(collection(db, "capsules"), orderBy("openAt", "asc"));

  return onSnapshot(q, (snapshot) => {
    const capsules = snapshot.docs.map((item) =>
      mapCapsuleDoc(item.id, item.data() as Record<string, unknown>),
    );
    onChange(capsules);
  });
}

export function subscribeUnopenedCapsules(
  uid: string,
  onChange: (capsules: Capsule[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, "capsules"),
    where("uid", "==", uid),
    where("opened", "==", false),
  );

  return onSnapshot(q, (snapshot) => {
    const capsules = snapshot.docs
      .map((item) =>
        mapCapsuleDoc(item.id, item.data() as Record<string, unknown>),
      )
      .sort((a, b) => a.openAt.getTime() - b.openAt.getTime());

    onChange(capsules);
  });
}

export function getReadyCapsules(capsules: Capsule[], now = Date.now()) {
  return capsules.filter((capsule) => capsule.openAt.getTime() <= now);
}

/** 분 단위로 갱신되는 남은 시간 / D-DAY 표기 */
export function formatCountdown(openAt: Date, now = Date.now()) {
  const diffMs = openAt.getTime() - now;

  if (diffMs <= 0) {
    return "D-DAY";
  }

  const totalMinutes = Math.max(1, Math.ceil(diffMs / 60_000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `D-${days} · ${hours}시간 ${minutes}분`;
  }
  if (hours > 0) {
    return `${hours}시간 ${minutes}분`;
  }
  return `${minutes}분 남음`;
}
