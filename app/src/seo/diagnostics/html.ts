import { JSDOM } from "jsdom";
import { snapshotDocument } from "./document";
import { sitemapUrls } from "./audit";

// Server/test-only parser. No runScripts, resources or browser session.
export function parseAuditHtml(html: string) {
  const dom = new JSDOM(html);
  try { return snapshotDocument(dom.window.document); } finally { dom.window.close(); }
}
export function parseAuditSitemap(xml: string) {
  if (/<!DOCTYPE/i.test(xml)) throw new Error("DTD not allowed");
  const dom = new JSDOM(xml, { contentType: "text/xml" });
  try { return sitemapUrls(dom.window.document); } finally { dom.window.close(); }
}
