import { fetchForecast, searchCities } from './api.js';
import { cityMeta, dayLabel, formatFullDate, formatTemp, iconSvg, weatherInfo } from './format.js';
import { loadState, saveState } from './storage.js';
import { validateCityChoice } from './validate.js';

const els = {
  refresh: document.querySelector('#refresh'),
  places: document.querySelector('#places'),
  statusPanel: document.querySelector('#status-panel'),
  status: document.querySelector('#status'),
  forecast: document.querySelector('#forecast'),
  todayDate: document.querySelector('#today-date'),
  placeLabel: document.querySelector('#place-label'),
  placeMeta: document.querySelector('#place-meta'),
  temp: document.querySelector('#temp'),
  condition: document.querySelector('#condition'),
  todayIcon: document.querySelector('#today-icon'),
  feels: document.querySelector('#feels'),
  humidity: document.querySelector('#humidity'),
  wind: document.querySelector('#wind'),
  days: document.querySelector('#days'),
  openAdd: document.querySelector('#open-add'),
  dialog: document.querySelector('#city-dialog'),
  dialogTitle: document.querySelector('#dialog-title'),
  dialogText: document.querySelector('#dialog-text'),
  cityForm: document.querySelector('#city-form'),
  cityInput: document.querySelector('#city-input'),
  suggestions: document.querySelector('#suggestions'),
  cityError: document.querySelector('#city-error'),
  cancel: document.querySelector('#cancel-city'),
};

const state = {
  primary: null,
  cities: [],
  activeKey: 'primary',
  selected: null,
  searchToken: 0,
  forceCity: false,
};

let weatherToken = 0;
let searchTimer = 0;

function currentPlace() {
  if (state.activeKey !== 'primary') {
    const city = state.cities.find((item) => item.id === state.activeKey);
    if (city) return city;
    state.activeKey = 'primary';
  }
  return state.primary;
}

function persist() {
  if (!state.primary) return;
  saveState(state);
}

function setStatus(text, isError) {
  els.forecast.hidden = true;
  els.statusPanel.hidden = false;
  els.status.textContent = text;
  els.status.className = isError ? 'status status-error' : 'status';
  els.refresh.disabled = !currentPlace();
}

function showForecast() {
  els.statusPanel.hidden = true;
  els.forecast.hidden = false;
  els.refresh.disabled = false;
}

function setFieldError(message) {
  els.cityError.textContent = message;
}

function renderSuggestions(results, loading = false) {
  els.suggestions.replaceChildren();

  if (loading) {
    const item = document.createElement('li');
    item.className = 'hint';
    item.textContent = 'Ищем город…';
    els.suggestions.append(item);
    els.suggestions.hidden = false;
    els.cityInput.setAttribute('aria-expanded', 'true');
    return;
  }

  if (!results.length) {
    els.suggestions.hidden = true;
    els.cityInput.setAttribute('aria-expanded', 'false');
    return;
  }

  results.forEach((result) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'option');

    const name = document.createElement('span');
    name.className = 'suggestion-name';
    name.textContent = result.name;

    const meta = document.createElement('span');
    meta.className = 'suggestion-meta';
    meta.textContent = cityMeta(result);

    button.append(name, meta);
    button.addEventListener('click', () => chooseSuggestion(result));
    item.append(button);
    els.suggestions.append(item);
  });

  els.suggestions.hidden = false;
  els.cityInput.setAttribute('aria-expanded', 'true');
}

function chooseSuggestion(result) {
  state.selected = result;
  els.cityInput.value = result.name;
  setFieldError('');
  renderSuggestions([]);
}

function clearCityForm() {
  window.clearTimeout(searchTimer);
  state.searchToken += 1;
  state.selected = null;
  els.cityForm.reset();
  setFieldError('');
  renderSuggestions([]);
}

function openCityDialog(force) {
  state.forceCity = Boolean(force) && !state.primary;
  els.cancel.hidden = state.forceCity;
  els.dialogTitle.textContent = state.forceCity ? 'Укажите город' : 'Добавить город';
  els.dialogText.textContent = state.forceCity
    ? 'Доступ к геолокации закрыт. Введите город, чтобы показать прогноз.'
    : 'Начните вводить название и выберите город из списка. Добавить можно только существующий город.';

  if (!els.dialog.open) {
    clearCityForm();
    els.dialog.showModal();
  }
}

function toCity(result) {
  return {
    id: String(result.id),
    kind: 'city',
    name: result.name,
    country: result.country || '',
    admin1: result.admin1 || '',
    latitude: result.latitude,
    longitude: result.longitude,
  };
}

function renderTabs() {
  els.places.replaceChildren();
  if (!state.primary) return;

  els.places.append(createPlace('primary', state.primary, false));
  state.cities.forEach((city) => {
    els.places.append(createPlace(city.id, city, true));
  });
}

function createPlace(key, place, removable) {
  const wrap = document.createElement('div');
  wrap.className = 'place';
  if (state.activeKey === key) wrap.classList.add('is-active');

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'place-tab';
  button.textContent = place.kind === 'geo' ? 'Текущее местоположение' : place.name;
  button.setAttribute('aria-pressed', String(state.activeKey === key));
  if (place.kind === 'city') button.title = cityMeta(place);
  button.addEventListener('click', () => {
    if (state.activeKey === key) return;
    state.activeKey = key;
    persist();
    renderTabs();
    loadWeather();
  });
  wrap.append(button);

  if (removable) {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'place-remove';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Удалить ${place.name}`);
    remove.addEventListener('click', () => {
      state.cities = state.cities.filter((city) => city.id !== place.id);
      if (state.activeKey === place.id) state.activeKey = 'primary';
      persist();
      renderTabs();
      loadWeather();
    });
    wrap.append(remove);
  }

  return wrap;
}

function renderForecast(place, data) {
  const current = data.current;
  const info = weatherInfo(current.weather_code);
  document.body.dataset.tone = info.tone;

  els.placeLabel.textContent = place.kind === 'geo' ? 'Текущее местоположение' : place.name;
  els.placeMeta.textContent = place.kind === 'geo' ? '' : cityMeta(place);
  els.todayDate.textContent = formatFullDate(data.daily.time[0]);
  els.temp.textContent = formatTemp(current.temperature_2m);
  els.condition.textContent = info.label;
  els.todayIcon.innerHTML = iconSvg(info.tone);
  els.feels.textContent = formatTemp(current.apparent_temperature);
  els.humidity.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  els.wind.textContent = `${Math.round(current.wind_speed_10m)} км/ч`;
  document.title = `${formatTemp(current.temperature_2m)} · Погода`;

  els.days.replaceChildren();
  data.daily.time.forEach((iso, index) => {
    const dayInfo = weatherInfo(data.daily.weather_code[index]);
    const card = document.createElement('article');
    card.className = 'day';

    const title = document.createElement('h3');
    title.textContent = dayLabel(iso, index);

    const icon = document.createElement('div');
    icon.className = 'day-icon';
    icon.innerHTML = iconSvg(dayInfo.tone);

    const description = document.createElement('p');
    description.className = 'day-desc';
    description.textContent = dayInfo.label;

    const range = document.createElement('p');
    range.className = 'range';
    const max = document.createElement('span');
    max.textContent = formatTemp(data.daily.temperature_2m_max[index]);
    const min = document.createElement('span');
    min.className = 'min';
    min.textContent = formatTemp(data.daily.temperature_2m_min[index]);
    range.append(max, min);

    const pop = document.createElement('p');
    pop.className = 'pop';
    const chance = data.daily.precipitation_probability_max[index];
    pop.textContent = chance == null ? 'осадки —' : `осадки ${chance}%`;

    card.append(title, icon, description, range, pop);
    els.days.append(card);
  });
}

async function loadWeather() {
  const place = currentPlace();
  if (!place) return;

  const token = ++weatherToken;
  const label = place.kind === 'geo'
    ? 'Загружаем погоду для текущего местоположения…'
    : `Загружаем погоду: ${place.name}…`;
  setStatus(label, false);

  try {
    const data = await fetchForecast(place.latitude, place.longitude);
    if (token !== weatherToken) return;
    if (!data?.current || !Array.isArray(data?.daily?.time) || data.daily.time.length < 3) {
      throw new Error('Пустой прогноз');
    }
    renderForecast(place, data);
    showForecast();
  } catch {
    if (token !== weatherToken) return;
    setStatus('Не удалось получить прогноз. Проверьте соединение и нажмите «Обновить».', true);
  }
}

async function runSearch(query) {
  const token = ++state.searchToken;
  renderSuggestions([], true);

  try {
    const results = await searchCities(query);
    if (token !== state.searchToken || !els.dialog.open) return;
    if (!results.length) {
      renderSuggestions([]);
      setFieldError('Такого города нет');
      return;
    }
    setFieldError('');
    renderSuggestions(results);
  } catch {
    if (token !== state.searchToken || !els.dialog.open) return;
    renderSuggestions([]);
    setFieldError('Не удалось выполнить поиск. Попробуйте ещё раз.');
  }
}

function requestLocation() {
  setStatus('Определяем местоположение…', false);

  if (!navigator.geolocation) {
    setStatus('Геолокация недоступна. Укажите город вручную.', true);
    openCityDialog(true);
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      state.primary = {
        kind: 'geo',
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      state.activeKey = 'primary';
      state.forceCity = false;
      persist();
      renderTabs();
      loadWeather();
    },
    () => {
      setStatus('Геолокация недоступна. Укажите город вручную.', true);
      openCityDialog(true);
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 }
  );
}

function bind() {
  els.refresh.addEventListener('click', () => {
    if (!currentPlace()) {
      openCityDialog(true);
      return;
    }
    loadWeather();
  });

  els.openAdd.addEventListener('click', () => {
    openCityDialog(!state.primary);
  });

  els.cancel.addEventListener('click', () => {
    if (state.forceCity && !state.primary) return;
    els.dialog.close();
  });

  els.dialog.addEventListener('cancel', (event) => {
    if (state.forceCity && !state.primary) event.preventDefault();
  });

  els.dialog.addEventListener('close', () => {
    window.clearTimeout(searchTimer);
    state.searchToken += 1;
    renderSuggestions([]);
  });

  els.cityInput.addEventListener('input', () => {
    state.selected = null;
    setFieldError('');
    window.clearTimeout(searchTimer);
    const query = els.cityInput.value.trim();
    if (query.length < 2) {
      state.searchToken += 1;
      renderSuggestions([]);
      return;
    }
    searchTimer = window.setTimeout(() => runSearch(query), 300);
  });

  els.cityForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const message = validateCityChoice(
      els.cityInput.value,
      state.selected,
      state.cities,
      state.primary
    );
    if (message) {
      renderSuggestions([]);
      setFieldError(message);
      return;
    }

    const place = toCity(state.selected);
    if (!state.primary) {
      state.primary = place;
      state.activeKey = 'primary';
      state.forceCity = false;
    } else {
      state.cities.push(place);
      state.activeKey = place.id;
    }

    persist();
    els.dialog.close();
    renderTabs();
    loadWeather();
  });
}

function init() {
  bind();
  const saved = loadState();
  if (saved?.primary) {
    state.primary = saved.primary;
    state.cities = saved.cities;
    state.activeKey = saved.activeKey;
    renderTabs();
    loadWeather();
    return;
  }
  requestLocation();
}

init();
