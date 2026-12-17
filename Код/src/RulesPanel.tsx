import { useState } from 'react';
import {
  AURA_AUTOFALL_GAP,
  AURA_MAX,
  AURA_POOL_BANDS,
  CHECK_BASE,
  CLOTHING_RULES,
  MASTERY_TIERS,
  STANDARD_D8_THRESHOLD,
  auraPoolBand,
  checkDifficulty,
  standardThreshold,
  successOnD8,
} from './coreRules';
import { KVEL_RANK_MAX, STANDARD_KVEL_LIMIT } from './kvelData';

const RULES: { h: string; items: string[] }[] = [
  {
    h: 'За столом',
    items: [
      'Аура · мастерство · условие · к8+к6 · Раны · Усталость · карты приёмов.',
      'Квель — лимит мощи/усталости приёма, не число авто.',
      'Кости вживую; приложение считает КБ, потолки, лимиты квеля.',
    ],
  },
  {
    h: 'Аура — что это',
    items: [
      `Одно число лиги героя: 1…${AURA_MAX}. Растёт вехами кампании, не суммой квелей.`,
      'Ниже цели по ауре (и нет условия) → автоуспех: мелочь не бросаем.',
      `Цель ≥ аура + ${AURA_AUTOFALL_GAP} → автопровал; Мастер может дать проверку — успех с эхом.`,
      'Между — бросок. Условие сцены форсит проверку даже при старшей ауре.',
      'Пул ауры (таблица ниже) — полоса мира «где ты обычно живёшь». Если сложность сцены выше пула — порог растёт; ниже — падает или авто.',
    ],
  },
  {
    h: 'Проверка',
    items: [
      'Игрок: аура, ступень навыка, что делает.',
      'Мастер вслух: уровень цели (1–10) или ступень сложности сцены + есть ли условие.',
      'Бросок: 1к8 (успех/провал) + 1к6 (удача, отдельная ось).',
      'Край на к8 и край на к6 вместе → крит. Только к8 — обычный исход.',
      'Цель без листа: уровень/аура 1…999 (+ ярлык ступени). Сундуку полный квель не нужен.',
    ],
  },
  {
    h: 'Мастерство',
    items: [
      `Ступени: ${MASTERY_TIERS.join(' → ')} (0…6).`,
      'Стандарт стола ориентир: порог по таблице ниже (эксперт ≈ 4+ на к8).',
      'Мастер: для любой названной сложности пол не выше 3+ на к8.',
      'Без навыка («нет») — всегда нужно 8, даже на мелочи; авто по мастерству нет.',
      `Запасная формула Мастера: ${CHECK_BASE} + их_ступень − моя (когда явно считают разницу ступеней).`,
      'Выше 8 голым — нужен приём / инструмент / сигил.',
    ],
  },
  {
    h: 'Квель',
    items: [
      'Ранг 1…10: потолок усталости приёма, пассив/стойка, доступ к домену.',
      'Не класс. Не ось авто за столом.',
      'Приём: Квель + Аспект(ы) + Сигилы; сумма ≤ лимит квеля.',
      'Общая таблица лимита по рангу — ниже. Особые квели считают от неё по своему правилу.',
    ],
  },
  {
    h: 'Раны · КБ · Усталость',
    items: [
      'Раны база 2→6 (скилы могут поднять выше). HP числами — нет.',
      'КБ = 10 + Уклонение + Броня.',
      'Усталость на карте-приёме впечатана — за столом закрашиваешь деления.',
    ],
  },
  {
    h: 'Одежда и броня',
    items: [
      'Владение снимает дебафф категории. Без владения — раскрытие, комичность, нельзя колдовать и т.п. (см. таблицу).',
      'Воинская и маг. часто дают ± ауры под физ./маг. атаки; тяжёлая броня режет шаги/действия.',
    ],
  },
  {
    h: 'Вдохновение · Уныние',
    items: [
      'Вдохновение (макс 3): перекинуть к8 · снять уныние/рану.',
      'Уныние (макс 3): форс условия · рана · −1 ступень на бросок.',
      'Длинный отдых сбрасывает оба.',
    ],
  },
];

interface RulesPanelProps {
  expanded?: boolean;
  /** Аура героя для подсказки */
  level?: number;
}

export function RulesPanel({ expanded = false, level = 1 }: RulesPanelProps) {
  const [open, setOpen] = useState(true);
  const aura = level;
  const pool = auraPoolBand(aura);
  const example = checkDifficulty(4, 4); // эксперт vs эксперт (запасная формула)
  const stdExpert = standardThreshold('эксперт');

  const body = (
    <div className="rules-body">
      <p className="rules-kn-hint muted">
        Аура {aura} · пул «{pool.tier}» ({pool.min}–{pool.max}) · стандарт эксперт: к8 ≥{' '}
        {stdExpert} ({successOnD8(stdExpert)}) · запасная формула эксперт vs эксперт: к8 ≥ {example} ·
        CORE v3
      </p>

      {RULES.map((r) => (
        <section key={r.h} className="rules-sec">
          <h4>{r.h}</h4>
          <ul>
            {r.items.map((i, k) => (
              <li key={k}>{i}</li>
            ))}
          </ul>
        </section>
      ))}

      <section className="rules-sec rules-sec--table">
        <h4>Пул ауры</h4>
        <p className="muted rules-table-note">
          Ниже пула — проще / авто. Внутри — стандарт. Выше — сложность растёт.
        </p>
        <div className="rules-table-wrap">
          <table className="rules-table">
            <thead>
              <tr>
                <th>Ступень</th>
                <th>Пул ауры</th>
              </tr>
            </thead>
            <tbody>
              {AURA_POOL_BANDS.map((b) => (
                <tr key={b.tier} className={b.tier === pool.tier ? 'is-you' : undefined}>
                  <td>{b.tier}</td>
                  <td>
                    {b.min}–{b.max}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rules-sec rules-sec--table">
        <h4>Сложность на к8 (стандарт)</h4>
        <p className="muted rules-table-note">Базовый ориентир стола. Без навыка всегда 8.</p>
        <div className="rules-table-wrap">
          <table className="rules-table">
            <thead>
              <tr>
                <th>Ступень</th>
                <th>Нужно на к8</th>
              </tr>
            </thead>
            <tbody>
              {MASTERY_TIERS.map((t) => (
                <tr key={t}>
                  <td>{t}</td>
                  <td>{STANDARD_D8_THRESHOLD[t]}+</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rules-sec rules-sec--table">
        <h4>Лимит квеля (стандарт)</h4>
        <p className="muted rules-table-note">
          Общая таблица потолка усталости приёма по рангу квеля. У отдельных квелей правило
          может быть «половина», «−1», «равен рангу» и т.п. — тогда максимум пересчитывается
          от этой базы (см. конструктор).
        </p>
        <div className="rules-table-wrap">
          <table className="rules-table">
            <thead>
              <tr>
                <th>Ранг квеля</th>
                <th>Лимит усталости</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: KVEL_RANK_MAX }, (_, i) => i + 1).map((rank) => (
                <tr key={rank}>
                  <td>{rank}</td>
                  <td>{STANDARD_KVEL_LIMIT[rank]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rules-sec rules-sec--table">
        <h4>Одежда</h4>
        <p className="muted rules-table-note">
          Не владеешь категорией — дебафф. Владение снимает. Для всей одежды по-разному.
        </p>
        <div className="rules-table-wrap">
          <table className="rules-table rules-table--wide">
            <thead>
              <tr>
                <th>Категория</th>
                <th>Примеры</th>
                <th>Эффект / без владения</th>
              </tr>
            </thead>
            <tbody>
              {CLOTHING_RULES.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.examples}</td>
                  <td>
                    <ul className="rules-inline-list">
                      {c.effects.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );

  if (expanded) {
    return <div className="rules-panel rules-panel--full">{body}</div>;
  }

  return (
    <div className="rules-panel">
      <button type="button" className="rules-toggle" onClick={() => setOpen((v) => !v)}>
        {open ? '▾' : '▸'} Памятка (CORE v3)
      </button>
      {open && body}
    </div>
  );
}
