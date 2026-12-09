import { collectionsFor } from "@/content/relationships";
import type { AdminDb } from "@/data/admin/db";
import { queryLiveFilms } from "@/data/filmQueries";
import { queryLiveTravel } from "@/data/travelQueries";
import { queryLiveEquipment } from "@/data/equipmentQueries";
import { queryLiveStories } from "@/data/storyQueries";
import { queryLiveTours } from "@/data/tourQueries";
import { queryPublicReviews } from "@/data/reviewQueries";

/** Same publication rules as sitemap. DB failures propagate instead of appearing as an empty site. */
export async function diagnosticPublicScope(db: AdminDb, origin: string, now = new Date()) {
  const [films, travel, equipment, stories, tours, reviews] = await Promise.all([
    queryLiveFilms(db, now), queryLiveTravel(db, now), queryLiveEquipment(db, now),
    queryLiveStories(db, now), queryLiveTours(db, now), queryPublicReviews(db),
  ]);
  const paths = ["/", "/about", "/freediving", "/contact", "/privacy"];
  for (const [base, rows] of [["/films", films], ["/freediving/travel", travel], ["/freediving/equipment", equipment], ["/story", stories], ["/freediving/tours", tours]] as const) {
    if (rows.length) paths.push(base);
    paths.push(...rows.map(row => `${base}/${row.slug}`));
  }
  paths.push(...collectionsFor("story", stories).map(c => c.href), ...collectionsFor("films", films).map(c => c.href));
  if (reviews.length) paths.push("/freediving/reviews");
  return new Set(paths.map(path => new URL(path, origin).href));
}
