/**
 * Pictures are kept in this browser only, never in the database.
 * This uses IndexedDB: localStorage holds about 5 MB, too small for posters.
 */
const STORE = "images";
let database: Promise<IDBDatabase> | null = null;
/** Links that are already made, so each picture is read once. */
const links = new Map<string, Promise<string | null>>();
const listeners = new Set<() => void>();

/** Hears it when a picture was added. Returns how to stop. */
export function watchImages(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const readBlob = async (link: string) => (await fetch(link)).blob();

function open() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("ai-poster", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    database = null;
    throw error;
  });
  return database;
}

export const posterKey = (versionId: string, index: number) =>
  `${versionId}/${index}`;
export const photoKey = (versionId: string, index: number) =>
  index === 0 ? `${versionId}/photo` : `${versionId}/photo/${index}`;

export const logoKey = (versionId: string) => `${versionId}/logo`;
/** The program and choices of a poster, as JSON. An edit needs them. */
export const sourceKey = (versionId: string, index: number) =>
  `${versionId}/${index}/source`;

export async function saveImage(key: string, blob: Blob) {
  // Show it now, also when the browser can't store it.
  links.set(key, Promise.resolve(URL.createObjectURL(blob)));
  listeners.forEach((listener) => listener());
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const change = db.transaction(STORE, "readwrite");
    change.objectStore(STORE).put(blob, key);
    change.oncomplete = () => resolve();
    change.onabort = () => reject(change.error);
  });
}

/** A link to a saved picture, or null when this browser doesn't have it. */
export function loadImage(key: string) {
  let link = links.get(key);
  if (!link) {
    link = read(key).catch(() => null);
    links.set(key, link);
  }
  return link;
}

/** Looks again, when it wasn't there before. */
export async function reloadImage(key: string) {
  if (!(await loadImage(key))) links.delete(key);
  const link = await loadImage(key);
  if (link) listeners.forEach((listener) => listener());
  return link;
}

/** The photos of the newest try are kept here, until its answer is there. */
const last = "last";
const lastSet = "last/set";

/** Keeps what is sent, so Refresh works when the answer never arrives. */
export async function keepPhotos(body: FormData) {
  const set = crypto.randomUUID();
  body.set("photoSet", set);
  try {
    for (const [i, photo] of body.getAll("photo").entries()) {
      await saveImage(photoKey(last, i), photo as File);
    }
    // An empty one, so an older logo isn't used.
    await saveImage(logoKey(last), (body.get("logo") as File | null) ?? new Blob());
    await saveImage(lastSet, new Blob([set]));
  } catch {
    // Only an extra: the poster can be made without it.
  }
}

/** The photos of a version, or else those of the newest try, ready to send. */
export async function findPhotos(versionId: string) {
  const body = new FormData();
  const own = await reloadImage(photoKey(versionId, 0));
  const from = own ? versionId : last;
  if (!own) {
    const set = await loadImage(lastSet);
    if (set) body.set("photoSet", await (await readBlob(set)).text());
  }
  const photos: Blob[] = [];
  for (;;) {
    const link = await loadImage(photoKey(from, photos.length));
    if (!link) break;
    photos.push(await readBlob(link));
  }
  const logoLink = await loadImage(logoKey(from));
  const logo = logoLink ? await readBlob(logoLink) : null;
  for (const photo of photos) body.append("photo", photo, "photo.jpg");
  if (logo?.size) body.set("logo", logo, "logo.png");
  return { body, photos, logo: logo?.size ? logo : null };
}

async function read(key: string) {
  const db = await open();
  const blob = await new Promise<Blob | undefined>((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return blob ? URL.createObjectURL(blob) : null;
}

/** Puts a picture in the Downloads folder of the computer. */
export function downloadImage(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  // Signs that can't be in a file name become spaces.
  const safe = name.replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 60);
  link.download = `${safe || "AI Poster"}.${blob.type === "image/png" ? "png" : "jpg"}`;
  link.click();
  // The browser needs the link until the file is written.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/** Makes a photo small enough to send. "size" is the longest side. */
export async function shrinkPhoto(link: string, size: number) {
  const blob = await (await fetch(link)).blob();
  const picture = await createImageBitmap(blob);
  const scale = Math.min(1, size / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (small) =>
        small ? resolve(small) : reject(new Error("This photo can't be used.")),
      "image/jpeg",
      0.9,
    ),
  );
}

/** The logo as a small PNG, so it stays transparent. SVG works too. */
export async function shrinkLogo(link: string) {
  const picture = new Image();
  picture.src = link;
  await picture.decode();
  const width = picture.naturalWidth || 600;
  const height = picture.naturalHeight || 600;
  const scale = 600 / Math.max(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (small) =>
        small ? resolve(small) : reject(new Error("This logo can't be used.")),
      "image/png",
    ),
  );
}
