type AdsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
};

/** Tell Google Analytics, Google Ads, and Meta that a real enquiry was sent. */
export function trackLead(source: string) {
  if (typeof window === 'undefined') return;
  const ads = window as AdsWindow;
  const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim();
  const label = process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL?.trim();
  try {
    ads.gtag?.('event', 'generate_lead', { event_category: 'enquiry', event_label: source });
    if (adsId && label) {
      ads.gtag?.('event', 'conversion', { send_to: `${adsId}/${label}` });
    }
    ads.fbq?.('track', 'Lead', { content_name: source });
  } catch {
    /* ads tags are optional */
  }
}
