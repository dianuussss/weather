const ICONS = {
  clear: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="11" stroke="currentColor" stroke-width="3"/>
    <path d="M32 8v6M32 50v6M8 32h6M50 32h6M14.5 14.5l4.2 4.2M45.3 45.3l4.2 4.2M14.5 49.5l4.2-4.2M45.3 18.7l4.2-4.2" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  clouds: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M24 44h22a10 10 0 0 0 1.2-19.9A14 14 0 0 0 20.2 28 8 8 0 0 0 24 44Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
  </svg>`,
  rain: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M22 36h24a9 9 0 0 0 .8-17.9A12 12 0 0 0 18.6 22 7 7 0 0 0 22 36Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <path d="M24 44l-2 8M34 44l-2 8M44 44l-2 8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  snow: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M22 34h24a9 9 0 0 0 .8-17.9A12 12 0 0 0 18.6 20 7 7 0 0 0 22 34Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <path d="M24 46h.1M34 50h.1M44 45h.1" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
  </svg>`,
  fog: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M14 26h36M12 34h40M16 42h32" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  thunder: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M22 34h24a9 9 0 0 0 .8-17.9A12 12 0 0 0 18.6 20 7 7 0 0 0 22 34Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <path d="M34 36l-8 12h8l-4 10 12-16h-8l4-6" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`,
};

export function weatherInfo(code) {
  const value = Number(code);
  if (value === 0) return { label: 'Ясно', tone: 'clear' };
  if (value >= 1 && value <= 3) return { label: 'Облачно', tone: 'clouds' };
  if (value === 45 || value === 48) return { label: 'Туман', tone: 'fog' };
  if ((value >= 51 && value <= 67) || (value >= 80 && value <= 82)) {
    return { label: 'Дождь', tone: 'rain' };
  }
  if ((value >= 71 && value <= 77) || (value >= 85 && value <= 86)) {
    return { label: 'Снег', tone: 'snow' };
  }
  if (value >= 95) return { label: 'Гроза', tone: 'thunder' };
  return { label: 'Без данных', tone: 'clouds' };
}

export function iconSvg(tone) {
  return ICONS[tone] || ICONS.clouds;
}

export function formatTemp(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const rounded = Math.round(Number(value));
  if (rounded > 0) return `+${rounded}°`;
  return `${rounded}°`;
}

export function formatFullDate(isoDate) {
  const date = new Date(`${isoDate}T12:00:00`);
  const formatted = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function dayLabel(isoDate, index) {
  if (index === 0) return 'Сегодня';
  if (index === 1) return 'Завтра';
  const date = new Date(`${isoDate}T12:00:00`);
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function cityMeta(place) {
  const region = place.admin1 && place.admin1 !== place.name ? place.admin1 : '';
  return [region, place.country].filter(Boolean).join(', ');
}
