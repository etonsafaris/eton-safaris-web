'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { useHomePageContent } from '@/components/public/useHomePageContent';
import { usePublicDestinations } from '@/components/public/usePublicDestinations';
import { PUBLIC_SITE_LABELS } from '@/lib/collections';
import { phoneWhatsAppHref, publicEmails, publicPhones } from '@/lib/home-page-content';
import { destinationPublicPath } from '@/lib/cms-routes';
import type { PublicDestination } from '@/lib/public-destinations';

function Flag({ iso, name, large }: { iso: string; name: string; large?: boolean }) {
  if (!iso) return null;
  return (
    <img
      src={`https://flagcdn.com/w40/${iso}.png`}
      alt={name}
      className={large ? 'h-5 w-7 rounded-sm object-cover' : 'h-3.5 w-5 rounded-sm object-cover'}
      loading="lazy"
    />
  );
}

function navClass(active: boolean) {
  return `site-nav-item${active ? ' is-active' : ''}`;
}

function destinationActive(pathname: string, destination: PublicDestination) {
  const href = destinationPublicPath(destination.slug);
  const countryAlias = `/${destination.slug}-safaris`;
  return (
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    pathname === countryAlias ||
    pathname.startsWith(`${countryAlias}/`) ||
    pathname === `/country/${destination.slug}` ||
    pathname === `/${destination.slug}`
  );
}

export default function SiteHeader() {
  const pathname = usePathname() || '';
  const [open, setOpen] = useState(false);
  const { primary, more } = usePublicDestinations();
  const homeActive = pathname === '/';
  const eastAfricaActive = primary.some((destination) => destinationActive(pathname, destination));
  const home = useHomePageContent();
  const phone = publicPhones(home)[0]?.number;
  const email = publicEmails(home)[0]?.address;

  return (
      <header className="site-header is-home">
        <div className="site-header-utility">
          <p>
            {phone ? <a href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a> : null}
            {phone && email ? ' / ' : null}
            {email ? <a href={`mailto:${email}`}>{email}</a> : null}
            {phone ? (
              <>
                {' / '}
                <a href={phoneWhatsAppHref(phone)} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
              </>
            ) : null}
            {!phone && !email ? 'Eton Safaris' : null}
          </p>
          <Link href="/request-a-quote" className="site-header-plan">
            {PUBLIC_SITE_LABELS.getInTouch}
          </Link>
        </div>
        <div className="site-header-brandrow">
          <Link href="/" className="site-header-logo shrink-0">
            <BrandLogo size={52} light />
          </Link>

          <nav className="hidden items-center lg:flex" aria-label="Primary">
            <Link href="/" prefetch className={navClass(homeActive)}>
              Home
            </Link>
            <Link href="/tours" prefetch className={navClass(pathname.startsWith('/tours'))}>
              Tours
            </Link>
            {primary.length > 0 ? (
              <div className={`site-nav-item${eastAfricaActive ? ' is-active' : ''}`}>
                {PUBLIC_SITE_LABELS.eastAfrica}
                <div className="site-nav-dropdown">
                  {primary.map((destination) => (
                    <Link
                      key={destination.slug}
                      href={destinationPublicPath(destination.slug)}
                      prefetch
                      className="site-nav-dropdown-item"
                    >
                      <Flag iso={destination.iso} name={destination.name} large /> {destination.name}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
            {more.length > 0 ? (
              <div className="site-nav-item">
                {PUBLIC_SITE_LABELS.moreGetaways}
                <div className="site-nav-dropdown">
                  {more.map((destination) => (
                    <Link
                      key={destination.slug}
                      href={destinationPublicPath(destination.slug)}
                      prefetch
                      className="site-nav-dropdown-item"
                    >
                      <Flag iso={destination.iso} name={destination.name} large /> {destination.name}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
            <Link href="/safari-updates" prefetch className={navClass(pathname.startsWith('/safari-updates'))}>
              {PUBLIC_SITE_LABELS.blogPosts}
            </Link>
            <Link href="/gallery" prefetch className={navClass(pathname.startsWith('/gallery'))}>
              Gallery
            </Link>
            <Link href="/community" prefetch className={navClass(pathname.startsWith('/community'))}>
              Community
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/contact-us" className="site-header-gold hidden lg:inline-flex">
              {PUBLIC_SITE_LABELS.getInTouch}
            </Link>
            <button
              type="button"
              className="rounded-md p-2 text-[#f6f1e8] lg:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <nav className="flex gap-4 overflow-x-auto px-5 pb-3 text-sm text-[#f6f1e8] lg:hidden" aria-label="Sections">
          <Link href="/" className="shrink-0">Home</Link>
          <Link href="/tours" className="shrink-0">Tours</Link>
          <Link href="/destinations" className="shrink-0">Destinations</Link>
          <Link href="/safari-updates" className="shrink-0">{PUBLIC_SITE_LABELS.blogPosts}</Link>
          <Link href="/gallery" className="shrink-0">Gallery</Link>
          <Link href="/community" className="shrink-0">Community</Link>
          <Link href="/contact-us" className="shrink-0">{PUBLIC_SITE_LABELS.getInTouch}</Link>
        </nav>

        {open ? (
          <div className="space-y-1 border-t border-white/15 bg-[#12352c] px-5 py-4 text-base text-[#f6f1e8] lg:hidden">
            <Link href="/" className="block py-2" onClick={() => setOpen(false)}>
              Home
            </Link>
            <Link href="/tours" className="block py-2" onClick={() => setOpen(false)}>
              Tours
            </Link>
            {primary.length > 0 ? <p className="pt-2 text-sm uppercase tracking-widest text-[#e6b325]">{PUBLIC_SITE_LABELS.eastAfrica}</p> : null}
            {primary.map((destination) => (
              <Link
                key={destination.slug}
                href={destinationPublicPath(destination.slug)}
                className="flex items-center gap-2 py-1 pl-2"
                onClick={() => setOpen(false)}
              >
                <Flag iso={destination.iso} name={destination.name} /> {destination.name}
              </Link>
            ))}
            {more.length > 0 ? <p className="pt-2 text-sm uppercase tracking-widest text-[#e6b325]">{PUBLIC_SITE_LABELS.moreGetaways}</p> : null}
            {more.map((destination) => (
              <Link
                key={destination.slug}
                href={destinationPublicPath(destination.slug)}
                className="flex items-center gap-2 py-1 pl-2"
                onClick={() => setOpen(false)}
              >
                <Flag iso={destination.iso} name={destination.name} /> {destination.name}
              </Link>
            ))}
            <Link href="/safari-updates" className="block py-2" onClick={() => setOpen(false)}>
              {PUBLIC_SITE_LABELS.blogPosts}
            </Link>
            <Link href="/gallery" className="block py-2" onClick={() => setOpen(false)}>
              Gallery
            </Link>
            <Link href="/community" className="block py-2" onClick={() => setOpen(false)}>
              Community
            </Link>
            <Link href="/contact-us" className="block py-2" onClick={() => setOpen(false)}>
              {PUBLIC_SITE_LABELS.getInTouch}
            </Link>
          </div>
        ) : null}
      </header>
    );
}
