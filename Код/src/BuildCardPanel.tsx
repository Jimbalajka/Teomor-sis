import { useEffect, useMemo, useState } from 'react';
import type { GameCard } from './cardsData';
import { CardPreview } from './CardPreview';
import { CraftPickModal } from './CraftPickModal';
import { findInstrumentById } from './instrumentData';
import {
  buildCardFromParts,
  catalogParts,
  clampKvelRank,
  computeBuildCost,
  mechanicalSummary,
  mergeBuildFields,
  partsByCategory,
  resolveRecipe,
  withinKvelLimit,
  type BuildParts,
} from './cardBuilderLogic';
import {
  KVEL_RANK_MAX,
  fatigueMaxForKvel,
  findCatalogKvel,
  kvelLimitMode,
} from './kvelData';

const emptyParts = (): BuildParts => ({
  sigilIds: [],
  kvelRank: 1,
});

const PART_SECTIONS = [
  {
    step: 1,
    title: 'Квель',
    hint: 'Выбери квель и ранг 1…10 — от ранга считается лимит усталости.',
    field: 'kvelId' as const,
    category: 'kvel' as const,
    multi: false,
  },
  {
    step: 2,
    title: 'Аспект',
    hint: 'Природа силы / тип раны. База: 1 усталость.',
    field: 'aspectId' as const,
    category: 'aspect' as const,
    multi: false,
  },
  {
    step: 3,
    title: 'Сигилы',
    hint: 'Полка + уники квелей. Минимум один. Сумма ≤ лимиту квеля.',
    field: 'sigilIds' as const,
    category: 'sigil' as const,
    multi: true,
  },
  {
    step: 4,
    title: 'Инструмент',
    hint: 'Инструменты по навыкам и универсальные. 0 клеток.',
    field: 'instrumentId' as const,
    category: 'instrument' as const,
    multi: false,
  },
] as const;

interface CardConstructorProps {
  library: GameCard[];
  treeCards: GameCard[];
  onSave: (card: GameCard) => void;
  editCard?: GameCard | null;
  onCancelEdit?: () => void;
}

export function CardConstructor({
  library,
  treeCards,
  onSave,
  editCard,
  onCancelEdit,
}: CardConstructorProps) {
  const catalog = useMemo(
    () => catalogParts([...library, ...treeCards]),
    [library, treeCards],
  );

  const [parts, setParts] = useState<BuildParts>(
    editCard?.buildParts
      ? {
          ...emptyParts(),
          ...editCard.buildParts,
          kvelRank: clampKvelRank(
            editCard.buildParts.kvelRank ?? editCard.rank ?? 1,
          ),
        }
      : emptyParts(),
  );
  const [name, setName] = useState(editCard?.name ?? '');
  const [description, setDescription] = useState(editCard?.description ?? '');
  /** Последняя нажатая часть — чтобы на телефоне было видно описание сигила. */
  const [inspectId, setInspectId] = useState<string | null>(null);
  /** Открытое окно выбора ремесленного набора. */
  const [craftFor, setCraftFor] = useState<string | null>(null);
  const [craftPick, setCraftPick] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!editCard) return;
    setParts(
      editCard.buildParts
        ? {
            ...emptyParts(),
            ...editCard.buildParts,
            kvelRank: clampKvelRank(
              editCard.buildParts.kvelRank ?? editCard.rank ?? 1,
            ),
          }
        : emptyParts(),
    );
    setName(editCard.name);
    setDescription(editCard.description);
  }, [editCard]);

  const recipe = useMemo(() => resolveRecipe(parts, catalog), [parts, catalog]);
  const cost = computeBuildCost(recipe);
  const fields = mergeBuildFields(recipe);
  const mech = mechanicalSummary(recipe);
  const okKvel = withinKvelLimit(cost, recipe.kvel);
  const kvelEntry = recipe.kvel
    ? findCatalogKvel(recipe.kvel.id) ?? findCatalogKvel(recipe.kvel.name)
    : undefined;
  const limitMode = kvelEntry ? kvelLimitMode(kvelEntry.def.limit) : undefined;

  const preview: GameCard = {
    id: editCard?.id ?? 'preview',
    category: 'build',
    name: name.trim() || 'Приём без названия',
    cost,
    ...fields,
    description: description.trim() || '— опиши визуал и отыгрыш —',
    mechanicalNote: mech,
    rank: clampKvelRank(parts.kvelRank),
    fatigueMax: recipe.kvel?.fatigueMax,
    buildParts: parts,
  };

  const selectedParts = useMemo(() => {
    const ids = [
      parts.kvelId,
      parts.aspectId,
      parts.instrumentId,
      ...parts.sigilIds,
    ].filter(Boolean) as string[];
    return ids
      .map((id) => catalog.find((c) => c.id === id))
      .filter(Boolean) as GameCard[];
  }, [parts, catalog]);

  const toggleSigil = (id: string) => {
    setInspectId(id);
    setParts((p) => {
      const has = p.sigilIds.includes(id);
      return {
        ...p,
        sigilIds: has
          ? p.sigilIds.filter((x) => x !== id)
          : [...p.sigilIds, id],
      };
    });
  };

  const pick = (field: keyof BuildParts, id: string | undefined) => {
    if (id) setInspectId(id);
    setParts((p) => {
      const next = { ...p, [field]: id };
      if (field === 'kvelId' && id && !p.kvelRank) next.kvelRank = 1;
      return next;
    });
  };

  const inspected = inspectId
    ? catalog.find((c) => c.id === inspectId) ?? null
    : null;

  const canSave =
    parts.sigilIds.length > 0 && name.trim().length > 0 && okKvel;

  const save = () => {
    if (!canSave) return;
    onSave(
      buildCardFromParts(
        parts,
        catalog,
        name,
        description,
        editCard?.id,
      ),
    );
    if (!editCard) {
      setParts(emptyParts());
      setName('');
      setDescription('');
    }
  };

  const PartList = ({
    step,
    title,
    hint,
    items,
    selectedId,
    onSelect,
    multi,
    selectedIds,
  }: {
    step: number;
    title: string;
    hint: string;
    items: GameCard[];
    selectedId?: string;
    onSelect: (id: string | undefined) => void;
    multi?: boolean;
    selectedIds?: string[];
  }) => {
    const activeItem = !multi
      ? items.find((c) => c.id === selectedId)
      : items.find((c) => c.id === inspectId);

    return (
      <div className="ctor-part-block">
        <h4>
          <span className="ctor-step">{step}</span> {title}
        </h4>
        <p className="ctor-part-hint muted">{hint}</p>
        {items.length === 0 ? (
          <p className="muted ctor-empty">
            Нет частей в справочнике.
          </p>
        ) : (
          <ul className="ctor-part-list">
            {items.map((c) => {
              const active = multi
                ? selectedIds?.includes(c.id)
                : selectedId === c.id;
              const focused = inspectId === c.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    title={c.description}
                    className={`btn btn-mini2 ctor-part-btn${active ? ' btn-primary' : ''}${focused ? ' ctor-part-btn-focus' : ''}`}
                    onClick={() =>
                      multi
                        ? toggleSigil(c.id)
                        : onSelect(active ? undefined : c.id)
                    }
                  >
                    {c.name}
                    {c.cost > 0 && (
                      <span className="ctor-part-cost"> +{c.cost}уст</span>
                    )}
                    {c.category === 'kvel' && c.fatigueMax != null && (
                      <span className="ctor-part-cost">
                        {' '}
                        р{clampKvelRank(parts.kvelId === c.id ? parts.kvelRank : 1)}
                        /макс
                        {parts.kvelId === c.id
                          ? (recipe.kvel?.fatigueMax ?? c.fatigueMax)
                          : c.fatigueMax}
                      </span>
                    )}
                    {c.category === 'sigil' && c.rank != null && (
                      <span className="ctor-part-cost"> ·р{c.rank}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {activeItem?.description && (
          <div className="ctor-part-desc">
            <div className="ctor-part-desc-name">{activeItem.name}</div>
            <p className="ctor-part-active">{activeItem.description}</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="card-constructor panel">
      <h3>{editCard ? 'Редактирование приёма' : 'Конструктор приёма'}</h3>
      <p className="muted ctor-hint">
        Собери приём <b>вне игры</b>: квель по рангу → аспект → сигилы →
        алхимический инструмент. Усталость считает приложение.
      </p>

      {selectedParts.length > 0 && (
        <div className="ctor-chips">
          <span className="ctor-chips-label">Выбрано:</span>
          {selectedParts.map((c) => (
            <span key={c.id} className={`ctor-chip cat-${c.category}`}>
              {c.name}
              {c.category === 'kvel' && ` р${clampKvelRank(parts.kvelRank)}`}
            </span>
          ))}
        </div>
      )}

      <div className="ctor-layout">
        <div className="ctor-parts">
          {PART_SECTIONS.map((sec) => (
            <PartList
              key={sec.field}
              step={sec.step}
              title={sec.title}
              hint={sec.hint}
              items={partsByCategory(catalog, sec.category)}
              selectedId={
                sec.multi ? undefined : (parts[sec.field] as string | undefined)
              }
              selectedIds={sec.multi ? parts.sigilIds : undefined}
              multi={sec.multi}
              onSelect={(id) => {
                if (sec.multi) return;
                pick(sec.field, id);
                if (
                  sec.category === 'instrument' &&
                  id &&
                  findInstrumentById(id)?.craftOptions
                ) {
                  setCraftFor(id);
                }
              }}
            />
          ))}

          {parts.instrumentId &&
            findInstrumentById(parts.instrumentId)?.craftOptions && (
              <button
                type="button"
                className="craft-pick-open"
                onClick={() => setCraftFor(parts.instrumentId ?? null)}
              >
                Набор:{' '}
                {findInstrumentById(parts.instrumentId)?.craftOptions?.find(
                  (o) => o.id === craftPick[parts.instrumentId ?? ''],
                )?.name ?? 'выбрать…'}
              </button>
            )}

          {parts.kvelId && (
            <div className="ctor-part-block">
              <h4>
                <span className="ctor-step">1b</span> Ранг квеля
              </h4>
              <p className="ctor-part-hint muted">
                Лимит пересчитывается по таблице стандарта и правилу квеля
                {limitMode ? ` (${limitMode})` : ''}.
              </p>
              <label className="ctor-rank-row">
                <span>Ранг {clampKvelRank(parts.kvelRank)}</span>
                <input
                  type="range"
                  min={1}
                  max={KVEL_RANK_MAX}
                  value={clampKvelRank(parts.kvelRank)}
                  onChange={(e) =>
                    setParts((p) => ({
                      ...p,
                      kvelRank: clampKvelRank(Number(e.target.value)),
                    }))
                  }
                />
              </label>
              {kvelEntry && (
                <div className="ctor-kvel-desc">
                  <p className="ctor-part-active">
                    {kvelEntry.def.purpose || kvelEntry.def.description}
                  </p>
                  {kvelEntry.def.limit && (
                    <p className="ctor-part-active muted">
                      Правило лимита: {kvelEntry.def.limit}
                    </p>
                  )}
                  <div className="rules-table-wrap ctor-kvel-table-wrap">
                    <table className="rules-table ctor-kvel-rank-table">
                      <thead>
                        <tr>
                          <th>Ранг</th>
                          <th>Макс. усталость</th>
                          <th>Эффект ранга</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from({ length: KVEL_RANK_MAX }, (_, i) => i + 1).map(
                          (rank) => {
                            const max = fatigueMaxForKvel(kvelEntry.def, rank);
                            const effect =
                              kvelEntry.def.ranks.find((r) => r.rank === rank)
                                ?.text ?? '—';
                            const current = rank === clampKvelRank(parts.kvelRank);
                            return (
                              <tr
                                key={rank}
                                className={current ? 'is-you' : undefined}
                              >
                                <td>{rank}</td>
                                <td>{max}</td>
                                <td>{effect}</td>
                              </tr>
                            );
                          },
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="ctor-right">
          <div className="ctor-preview-sticky">
            {inspected && (
              <div className="ctor-inspect panel-inset">
                <div className="ctor-preview-label">
                  Описание: {inspected.name}
                </div>
                <p className="ctor-inspect-text">
                  {inspected.description?.trim() ||
                    'У этой части пока нет описания.'}
                </p>
                {inspected.mechanicalNote && (
                  <p className="muted ctor-inspect-meta">
                    {inspected.mechanicalNote}
                  </p>
                )}
              </div>
            )}
            <div className="ctor-preview-label">Превью карты</div>
            <div className="ctor-preview">
              <CardPreview card={preview} selected />
            </div>

            <div className="ctor-stats panel-inset">
              <div className="ctor-stat-row">
                <span>Усталость приёма</span>
                <strong className={!okKvel ? 'ctor-warn' : ''}>
                  {cost}
                  {recipe.kvel && ` / макс ${recipe.kvel.fatigueMax ?? '—'}`}
                </strong>
              </div>
              {recipe.kvel && (
                <div className="ctor-stat-row">
                  <span>Ранг квеля</span>
                  <strong>{clampKvelRank(parts.kvelRank)}</strong>
                </div>
              )}
              {!okKvel && (
                <p className="ctor-warn ctor-stat-warn">
                  Превышает потолок квеля — убери сигил, снизь ранг сигилов или
                  подними ранг квеля.
                </p>
              )}
              {mech && (
                <div className="ctor-mech">
                  <span className="muted">Состав:</span> {mech}
                </div>
              )}
            </div>
          </div>

          <div className="ctor-form">
            <label>
              Название приёма
              <input
                value={name}
                placeholder="Едкая взвесь"
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Описание (лор, визуал)
              <textarea
                rows={4}
                value={description}
                placeholder="Смесь вспыхивает зелёным дымом…"
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <div className="ctor-actions">
              <button
                className="btn btn-primary"
                disabled={!canSave}
                onClick={save}
              >
                {editCard ? 'Сохранить изменения' : 'Сохранить приём'}
              </button>
              {editCard && onCancelEdit && (
                <button className="btn" onClick={onCancelEdit}>
                  Отмена
                </button>
              )}
            </div>
            {!name.trim() && (
              <p className="muted ctor-validation">Нужно название приёма.</p>
            )}
            {parts.sigilIds.length === 0 && (
              <p className="muted ctor-validation">Выбери хотя бы один сигил (шаг 3).</p>
            )}
          </div>
        </div>
      </div>
      {craftFor && (
        <CraftPickModal
          instrumentId={craftFor}
          selected={craftPick[craftFor]}
          onPick={(optId) =>
            setCraftPick((prev) => ({ ...prev, [craftFor]: optId }))
          }
          onClose={() => setCraftFor(null)}
        />
      )}
    </div>
  );
}
