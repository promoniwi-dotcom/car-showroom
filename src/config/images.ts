import type { BodyType } from '../types/database';

/**
 * Generates crisp, self-contained luxury studio automotive SVG data-URLs
 * so all vehicle cards, galleries, banners, and portraits render reliably
 * with zero external network failures.
 */
function encodeSvg(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function makeStudioCarVisual(opts: {
  brand: string;
  model: string;
  bodyType: BodyType;
  paintHex?: string;
  accentHex?: string;
  angle?: 'front-three-quarter' | 'side' | 'interior' | 'rear';
}): string {
  const paint = opts.paintHex || '#272930';
  const paintDark = '#111216';
  const gold = opts.accentHex || '#C9A24B';
  const angle = opts.angle || 'front-three-quarter';

  const isSuv = opts.bodyType === 'suv' || opts.bodyType === 'crossover' || opts.bodyType === 'pickup';
  const isHatch = opts.bodyType === 'hatchback';
  const isInterior = angle === 'interior';

  if (isInterior) {
    return encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 750">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#141418"/>
      <stop offset="100%" stop-color="#09090B"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="35%" r="55%">
      <stop offset="0%" stop-color="${gold}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0B0B0C" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#bg)"/>
  <rect width="1200" height="750" fill="url(#glow)"/>
  <path d="M120 460 Q600 320 1080 460 L1140 750 L60 750 Z" fill="#18181D" stroke="#2D2D34" stroke-width="2"/>
  <rect x="430" y="390" width="340" height="115" rx="16" fill="#0E0E12" stroke="${gold}" stroke-opacity="0.55" stroke-width="2"/>
  <rect x="455" y="410" width="290" height="75" rx="8" fill="#161822"/>
  <path d="M475 458 L545 430 L615 445 L720 420" stroke="${gold}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="315" cy="525" r="128" fill="none" stroke="#2E2E36" stroke-width="22"/>
  <circle cx="315" cy="525" r="128" fill="none" stroke="${gold}" stroke-opacity="0.4" stroke-width="2"/>
  <circle cx="315" cy="525" r="38" fill="#18181D" stroke="${gold}" stroke-width="2"/>
  <line x1="195" y1="525" x2="277" y2="525" stroke="#2E2E36" stroke-width="18"/>
  <line x1="353" y1="525" x2="435" y2="525" stroke="#2E2E36" stroke-width="18"/>
  <line x1="315" y1="563" x2="315" y2="645" stroke="#2E2E36" stroke-width="18"/>
</svg>`);
  }

  const roofPath = isSuv
    ? 'M295 365 L405 245 C425 228 465 222 525 222 L765 222 C825 222 865 250 905 320 L985 350 C1020 362 1035 385 1035 425 L1035 468 L175 468 L175 415 C175 385 215 370 295 365 Z'
    : isHatch
      ? 'M275 375 L390 258 C412 242 448 236 505 236 L735 236 C790 236 838 272 872 340 L965 365 C1005 376 1025 402 1025 435 L1025 470 L185 470 L185 422 C185 392 220 380 275 375 Z'
      : 'M245 380 L395 270 C425 248 465 240 535 240 L725 240 C795 240 855 282 910 350 L1005 372 C1042 382 1055 406 1055 436 L1055 472 L165 472 L165 425 C165 395 198 384 245 380 Z';

  const windowPath = isSuv
    ? 'M422 256 L528 250 L752 250 C802 250 835 272 866 322 L360 330 Z'
    : isHatch
      ? 'M405 268 L510 262 L725 262 C770 262 812 292 842 336 L345 342 Z'
      : 'M412 280 L535 266 L712 266 C770 266 822 300 860 344 L340 350 Z';

  const wheelLeftX = angle === 'rear' ? 320 : 340;
  const wheelRightX = angle === 'rear' ? 880 : 865;

  return encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 750">
  <defs>
    <linearGradient id="studioBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#14151A"/>
      <stop offset="58%" stop-color="#0D0D10"/>
      <stop offset="100%" stop-color="#08080A"/>
    </linearGradient>
    <radialGradient id="overhead" cx="50%" cy="22%" r="55%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.11"/>
      <stop offset="50%" stop-color="${gold}" stop-opacity="0.09"/>
      <stop offset="100%" stop-color="#0B0B0C" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bodyPaint" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${paint}"/>
      <stop offset="55%" stop-color="#353844"/>
      <stop offset="100%" stop-color="${paintDark}"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#252B36"/>
      <stop offset="100%" stop-color="#0B0D12"/>
    </linearGradient>
    <radialGradient id="floorGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${gold}" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#08080A" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#studioBg)"/>
  <rect width="1200" height="750" fill="url(#overhead)"/>
  <line x1="0" y1="538" x2="1200" y2="538" stroke="#24242A" stroke-width="1.5"/>
  <ellipse cx="600" cy="540" rx="490" ry="38" fill="url(#floorGlow)"/>
  <ellipse cx="600" cy="528" rx="450" ry="26" fill="#000000" fill-opacity="0.72"/>
  <path d="${roofPath}" fill="url(#bodyPaint)" stroke="#484C5A" stroke-width="2"/>
  <path d="${windowPath}" fill="url(#glass)" stroke="#2F333D" stroke-width="1.5"/>
  <path d="M210 408 L1005 402" stroke="#F5F2EA" stroke-opacity="0.22" stroke-width="2"/>
  <path d="M180 398 L242 396 L228 416 L172 414 Z" fill="${gold}" fill-opacity="0.85"/>
  <path d="M975 390 L1042 396 L1044 414 L980 412 Z" fill="#F5F2EA" fill-opacity="0.88"/>
  <circle cx="${wheelLeftX}" cy="482" r="76" fill="#0B0B0D" stroke="#2A2A30" stroke-width="4"/>
  <circle cx="${wheelLeftX}" cy="482" r="50" fill="#191B22" stroke="#5A5D68" stroke-width="3"/>
  <circle cx="${wheelLeftX}" cy="482" r="14" fill="${gold}"/>
  <circle cx="${wheelRightX}" cy="482" r="76" fill="#0B0B0D" stroke="#2A2A30" stroke-width="4"/>
  <circle cx="${wheelRightX}" cy="482" r="50" fill="#191B22" stroke="#5A5D68" stroke-width="3"/>
  <circle cx="${wheelRightX}" cy="482" r="14" fill="${gold}"/>
</svg>`);
}

function escapeXml(str: string): string {
  return str.replace(/[<>&'"]/g, (ch) => {
    switch (ch) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return ch;
    }
  });
}

export const IMG_HERO_BANNER = '/src/assets/images/hero_showroom_1795641307579.jpg';

export const IMG_SHOWROOM_GALLERY = '/src/assets/images/showroom_lounge_1795641307584.jpg';

export const IMG_LUXURY_INTERIOR = '/src/assets/images/luxury_interior_1795641310974.jpg';

export const DEMO_CAR_PHOTOS: Record<string, string> = {
  'car-1': '/src/assets/images/corolla_grande_1795641307215.jpg',
  'car-2': '/src/assets/images/civic_rs_1795641307475.jpg',
  'car-3': '/src/assets/images/sportage_awd_1795641308291.jpg',
  'car-4': '/src/assets/images/byd_atto3_1795641308473.jpg',
  'car-5': '/src/assets/images/swift_glx_1795641308860.jpg',
  'car-6': '/src/assets/images/fortuner_legender_1795641309398.jpg',
  'car-7': '/src/assets/images/mercedes_e200_1795641309346.jpg',
  'car-8': '/src/assets/images/corolla_cross_1795641309562.jpg',
  'car-9': '/src/assets/images/civic_oriel_1795641310567.jpg',
};

export function makeTeamAvatar(initials: string, roleColor = '#C9A24B'): string {
  return encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
  <rect width="320" height="320" rx="24" fill="#18181D"/>
  <circle cx="160" cy="118" r="52" fill="#23232A" stroke="${roleColor}" stroke-width="2.5"/>
  <path d="M68 286 C76 218 118 192 160 192 C202 192 244 218 252 286" fill="#23232A" stroke="${roleColor}" stroke-opacity="0.6" stroke-width="2"/>
  <text x="160" y="130" text-anchor="middle" fill="${roleColor}" font-family="Georgia, serif" font-size="34" font-weight="700">${escapeXml(initials)}</text>
</svg>`);
}
