export function formatPKR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'PKR 0';
  }
  return `PKR ${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatPKRShort(amount: number): string {
  if (amount >= 10_000_000) {
    return `PKR ${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (amount >= 100_000) {
    return `PKR ${(amount / 100_000).toFixed(1)} Lac`;
  }
  return formatPKR(amount);
}

export function formatKm(mileageKm: number | null | undefined): string {
  if (mileageKm === null || mileageKm === undefined || Number.isNaN(mileageKm)) {
    return '0 km';
  }
  return `${Math.round(mileageKm).toLocaleString('en-US')} km`;
}

export function formatDate(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return '—';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Normalizes Pakistani phone inputs into +92XXXXXXXXXX format when valid.
 * Accepts: +923001234567, 03001234567, 923001234567, 0300-1234567, +92 300 1234567
 */
export function normalizePakistaniPhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length === 11 && digits.startsWith('03')) {
    return `+92${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('923')) {
    return `+${digits}`;
  }
  if (digits.length === 10 && digits.startsWith('3')) {
    return `+92${digits}`;
  }
  return raw.trim();
}

export function isValidPakistaniPhone(raw: string): boolean {
  const normalized = normalizePakistaniPhone(raw);
  return /^\+923\d{9}$/.test(normalized);
}

export function whatsappUrl(numberOrRaw: string | null | undefined, message?: string): string {
  const digits = (numberOrRaw || '923008459200').replace(/[^\d]/g, '');
  const normalizedDigits = digits.startsWith('0') ? `92${digits.slice(1)}` : digits;
  const base = `https://wa.me/${normalizedDigits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
