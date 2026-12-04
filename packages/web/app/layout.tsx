import { COVERED_SYSTEMS } from '@what-haunts/records';
import type { Metadata, Viewport } from 'next';
import React from 'react';
import { httpsOrigin, SERVER_URL } from '../src/words-client.ts';
import './globals.css';

const direct = process.env.NEXT_PUBLIC_WHTH_MODE === 'direct';

// Static build only (02:8.3): scripts from this site and the Census geocoder reply; calls to the source hosts,
// and to the function URL's origin when the build was given one (04:8.7). The covered systems' layers too (06:2.1).
const BASE_HOSTS = ['https://hazards.fema.gov', 'https://services.arcgis.com', 'https://www.fema.gov', 'https://health.data.ny.gov', 'https://geodata.epa.gov'];
const LAYER_HOSTS = [...new Set(COVERED_SYSTEMS.map((s) => new URL(s.layer).origin))].filter((h) => !BASE_HOSTS.includes(h));

export function cspFor(serverUrl: string): string {
  const fn = httpsOrigin(serverUrl);
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://geocoding.geo.census.gov",
    ["connect-src 'self'", ...BASE_HOSTS, ...LAYER_HOSTS].join(' ') + (fn ? ` ${fn}` : ''),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}

export const CSP = cspFor(SERVER_URL);

/** The live static site. Link previews need an absolute image URL, so both builds point to the image there. */
export const SITE_URL = 'https://usv240.github.io/what-haunts-this-house/';
/** 1200 by 630: the night house with the Perdido sample, taken by scripts/visual-check.ts (06:10). */
export const OG_IMAGE = `${SITE_URL}og-house.png`;
const DESCRIPTION =
  'Type a US address. The flood zone, natural hazard ratings, radon zone, disaster declarations and, in New York, the lead service line on public record appear as ghosts in a drawn house, each with its source.';

export const metadata: Metadata = {
  title: 'What Haunts This House',
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    url: SITE_URL,
    title: 'What Haunts This House',
    description: DESCRIPTION,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'A drawn house at night with ghosts on the roof, the walls and the ground floor, each one a public record for the Perdido sample.' }],
  },
  twitter: { card: 'summary_large_image', title: 'What Haunts This House', description: DESCRIPTION, images: [OG_IMAGE] },
  referrer: 'no-referrer',
  // An inline ghost, so the page downloads no icon file.
  icons: { icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath d='M12 40Q12 8 32 8T52 40V60L42 54L32 60L22 54L12 60Z' fill='%23fff' stroke='%23222' stroke-width='3'/%3E%3Ccircle cx='25' cy='30' r='3'/%3E%3Ccircle cx='39' cy='30' r='3'/%3E%3C/svg%3E" },
};

// The browser bar follows the theme of the first visit (light) and of an OS set to dark (06:10).
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3efe6' },
    { media: '(prefers-color-scheme: dark)', color: '#141925' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <html lang="en">
      <head>{direct ? <meta httpEquiv="Content-Security-Policy" content={CSP} /> : null}</head>
      <body>
        <a className="skip" href="#main">
          Skip to the address field
        </a>
        {children}
      </body>
    </html>
  );
}
