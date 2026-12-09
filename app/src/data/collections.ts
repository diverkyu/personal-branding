import "server-only";
import { listStories } from "./stories";
import { listFilms } from "./films";
import { collectionsFor, type ContentSection } from "@/content/relationships";
export async function listCollections(section: ContentSection) {
  return collectionsFor(section, section === "story" ? await listStories() : await listFilms());
}
