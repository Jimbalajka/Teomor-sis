/** Канон аспектов (Красная клетка). SoT: авторский список от 17.12.2026. */

export type AspectDef = {
  id: string;
  name: string;
  family: string;
  woundType: string;
  focus: string;
  note?: string;
};

/** Базовая стоимость аспекта в приёме (в клетках). */
export const ASPECT_COST = 1;

/** Уровни владения аспектом — одинаковы для всех аспектов. */
export const ASPECT_LEVELS: Array<{ level: number; name: string; text: string }> = [
  {
    level: 1,
    name: 'Манипулирование',
    text: 'Способны только управлять уже существующим аспектом и манипулировать им.',
  },
  {
    level: 2,
    name: 'Созидание',
    text: 'Вы способны создавать данный аспект из пространства и менять его свойства.',
  },
  {
    level: 3,
    name: 'Питание аспектом',
    text: 'Можете восстанавливать свои клетки и лечиться с помощью аспекта, но не самолично созданного.',
  },
  {
    level: 4,
    name: 'Подчинение',
    text: 'Ваш аспект нельзя разложить с помощью антимагии.',
  },
  {
    level: 5,
    name: 'Преобразование',
    text: 'Вы способны стать воплощением своего аспекта и получаете иммунитет к урону этим аспектом; можете создать разумный аспект.',
  },
];

export const ASPECTS: AspectDef[] = [
  { id: 'asp_fire', name: 'Огонь', family: 'base', woundType: 'Огонь', focus: 'жар, свет, искра, дым' },
  { id: 'asp_water', name: 'Вода', family: 'base', woundType: 'Холод / удушение', focus: 'влага, туман, течение', note: 'Лёд = Вода + понижение температуры (Сияющая клетка — задать правило)' },
  { id: 'asp_earth', name: 'Земля', family: 'base', woundType: 'Физический', focus: 'пыль, камень, дрожь' },
  { id: 'asp_air', name: 'Воздух', family: 'base', woundType: 'Физический', focus: 'ветер, звук, парение' },
  { id: 'asp_blood', name: 'Кровь', family: 'base', woundType: 'Некротический', focus: 'пульс, жажда, тепло крови' },
  { id: 'asp_lightning', name: 'Электричество', family: 'base', woundType: 'Электричество', focus: 'искра, гром, запах озона' },
  { id: 'asp_acid', name: 'Яд / Кислота', family: 'base', woundType: 'Кислота / яд', focus: 'дым, пузырь, разъедание' },
  { id: 'asp_necrotic', name: 'Некротический', family: 'base', woundType: 'Некротический', focus: 'холод, увядание, тишина' },
  { id: 'asp_light', name: 'Свет', family: 'base', woundType: 'Лучистый', focus: 'сияние, тепло, ясность' },
  { id: 'asp_shadow', name: 'Тень', family: 'base', woundType: 'Некротический', focus: 'сумрак, холод, шёпот' },
  { id: 'asp_sacred', name: 'Священный', family: 'base', woundType: 'Лучистый', focus: 'благословение, печать, свет веры' },
  { id: 'asp_beast', name: 'Звериный', family: 'base', woundType: 'Физический', focus: 'рык, запах, коготь' },
  { id: 'asp_life', name: 'Жизнь', family: 'base', woundType: 'Природный', focus: 'рост, пульс, исцеление' },
  { id: 'asp_ether', name: 'Эфир', family: 'base', woundType: 'Силовой', focus: 'свечение, чистая магия' },
  { id: 'asp_time', name: 'Время', family: 'base', woundType: 'Пустота', focus: 'замедление, дежавю' },
  { id: 'asp_gravity', name: 'Гравитация', family: 'base', woundType: 'Силовой', focus: 'тяжесть, падение' },
  { id: 'asp_fate', name: 'Аспект судьбы', family: 'primordial', woundType: 'Пустота', focus: 'знак, совпадение', note: 'Первозданный аспект' },
  { id: 'asp_space', name: 'Пространство', family: 'base', woundType: 'Силовой', focus: 'разрыв, складка, даль' },
  { id: 'asp_chaos', name: 'Хаос', family: 'base', woundType: 'Пустота', focus: 'сбой, случайность, распад' },
  { id: 'asp_order', name: 'Порядок', family: 'base', woundType: 'Силовой', focus: 'структура, закон, строй' },
];

export function aspectDescription(a: AspectDef): string {
  const bits = [`Тип раны: ${a.woundType}.`, `Фокус: ${a.focus}.`];
  if (a.note) bits.push(a.note);
  return bits.join(' ');
}
