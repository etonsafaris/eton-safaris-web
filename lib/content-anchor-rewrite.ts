import { internalPathFromHref } from '@/lib/internal-link';
import { decodeHtmlEntities } from '@/lib/sanitize-html';

function quoteOrDurationHref(href: string, text: string): string {
  const label = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const path = href.replace(/\/$/, '') || '/';
  if (/request a quote|get a quote|enquire|inquire/i.test(label) && (path === '/' || path === '/#' || path === '')) {
    return '/request-a-quote';
  }
  const days = label.match(/\b(3|5|7)\s*-?\s*day\b/i);
  const ugandaHub = path === '/destinations/uganda' || path === '/uganda' || path === '/uganda-safaris';
  if (days && ugandaHub) {
    const range = days[1] === '3' ? '1-3' : days[1] === '5' ? '4-7' : '6-9';
    return `/tours?destination=uganda&days=${range}`;
  }
  return href;
}

/** Rewrite same-site anchor hrefs to root-relative paths (sync). */
export function rewriteContentAnchorHrefs(html: string): string {
  if (!html || !/<a\s/i.test(html)) return html;
  const withText = html.replace(
    /<a\b([^>]*?)href=(["'])([^"']+)\2([^>]*)>([\s\S]*?)<\/a>/gi,
    (full, before: string, quote: string, href: string, after: string, text: string) => {
      const decoded = decodeHtmlEntities(href);
      const internal = internalPathFromHref(decoded);
      const next = quoteOrDurationHref(internal || decoded, text);
      if (next === href) return full;
      return `<a${before}href=${quote}${next}${quote}${after}>${text}</a>`;
    }
  );
  return withText;
}
