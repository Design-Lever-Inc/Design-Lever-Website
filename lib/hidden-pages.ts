/** Pages taken off the public site for now. A hidden page redirects to the
 *  home page, is left out of the sitemap and search, and every link to it in
 *  the nav, footer and pages is dropped or pointed elsewhere.
 *  To bring a page back, remove it from this list. */
export const HIDDEN_PAGES: readonly string[] = ["/research", "/network"];

/** True for a hidden page itself or any anchor, query or sub-path of it. */
export function isHidden(href: string): boolean {
  return HIDDEN_PAGES.some((p) => href === p || (href.startsWith(p) && /^[#?/]/.test(href.slice(p.length))));
}
