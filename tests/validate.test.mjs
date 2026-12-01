import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateCityChoice } from '../js/validate.js';

const moscow = {
  id: 524901,
  name: 'Москва',
  latitude: 55.75,
  longitude: 37.62,
};

const savedMoscow = {
  id: '524901',
  kind: 'city',
  name: 'Москва',
  country: 'Россия',
  latitude: 55.75,
  longitude: 37.62,
};

describe('validateCityChoice', () => {
  it('просит ввести название', () => {
    assert.equal(validateCityChoice('   ', null, [], null), 'Введите название города');
  });

  it('не принимает город, которого нет в подсказках', () => {
    assert.equal(
      validateCityChoice('Атлантида', null, [], null),
      'Выберите город из списка'
    );
  });

  it('не даёт добавить уже сохранённый город', () => {
    assert.equal(
      validateCityChoice('Москва', moscow, [], savedMoscow),
      'Этот город уже добавлен'
    );
  });

  it('не даёт добавить город из дополнительного списка', () => {
    assert.equal(
      validateCityChoice('Москва', moscow, [savedMoscow], { kind: 'geo', latitude: 1, longitude: 2 }),
      'Этот город уже добавлен'
    );
  });

  it('разрешает новый город, если известна только геолокация', () => {
    assert.equal(
      validateCityChoice('Казань', { id: 551487, name: 'Казань' }, [], {
        kind: 'geo',
        latitude: 55.75,
        longitude: 37.62,
      }),
      ''
    );
  });
});
