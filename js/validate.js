export function validateCityChoice(query, selected, cities, primary) {
  if (!query.trim()) {
    return 'Введите название города';
  }

  if (!selected) {
    return 'Выберите город из списка';
  }

  const selectedId = String(selected.id);
  const saved = [];
  if (primary?.kind === 'city') saved.push(primary);
  if (Array.isArray(cities)) saved.push(...cities);

  if (saved.some((place) => place.id === selectedId)) {
    return 'Этот город уже добавлен';
  }

  return '';
}
