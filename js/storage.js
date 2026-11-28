const STORAGE_KEY = 'weather-lab-state';

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPlace(value) {
  return Boolean(value) && isFiniteNumber(value.latitude) && isFiniteNumber(value.longitude);
}

function isCity(value) {
  return isPlace(value)
    && value.kind === 'city'
    && typeof value.id === 'string'
    && typeof value.name === 'string';
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw);
    if (!isPlace(data?.primary)) return null;
    if (data.primary.kind !== 'geo' && data.primary.kind !== 'city') return null;

    const cities = Array.isArray(data.cities) ? data.cities.filter(isCity) : [];
    const activeKey = data.activeKey === 'primary' || cities.some((city) => city.id === data.activeKey)
      ? data.activeKey
      : 'primary';

    return {
      primary: data.primary,
      cities,
      activeKey,
    };
  } catch {
    return null;
  }
}

export function saveState(state) {
  const payload = {
    primary: state.primary,
    cities: state.cities,
    activeKey: state.activeKey,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}
