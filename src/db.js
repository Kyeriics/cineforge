import { openDB } from "idb";

const dbPromise = openDB("cineforge-private", 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains("projects")) db.createObjectStore("projects", { keyPath: "id" });
    if (!db.objectStoreNames.contains("media")) db.createObjectStore("media", { keyPath: "id" });
    if (!db.objectStoreNames.contains("settings")) db.createObjectStore("settings", { keyPath: "key" });
  }
});

export async function getProjects() {
  return (await dbPromise).getAll("projects");
}
export async function saveProject(project) {
  return (await dbPromise).put("projects", project);
}
export async function deleteProject(id) {
  return (await dbPromise).delete("projects", id);
}
export async function getMedia() {
  return (await dbPromise).getAll("media");
}
export async function saveMedia(item) {
  return (await dbPromise).put("media", item);
}
export async function deleteMedia(id) {
  return (await dbPromise).delete("media", id);
}

export async function getSetting(key) {
  const item = await (await dbPromise).get("settings", key);
  return item?.value ?? null;
}
export async function saveSetting(key, value) {
  return (await dbPromise).put("settings", { key, value });
}
