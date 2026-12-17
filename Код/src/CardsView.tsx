import { useEffect, useRef, useState } from 'react';
import {
  CATEGORY_LABEL,
  loadCatalogFromStorage,
  resetCatalogToDefault,
  saveCatalogToStorage,
  type CardCategory,
  type GameCard,
} from './cardsData';
import { CardPreview } from './CardPreview';
import { CardConstructor } from './BuildCardPanel';
import { buildTreePartCards } from './constructorCatalog';
import { useSkillTree } from './SkillTreeContext';
import { describeSigil, findSigilById } from './sigilData';

type CardsMode = 'collection' | 'constructor';

const CATS: (CardCategory | 'all')[] = [
  'all',
  'build',
  'kvel',
  'aspect',
  'sigil',
  'instrument',
];

export function CardsView() {
  const { state, treeData } = useSkillTree();
  const [cards, setCards] = useState<GameCard[]>(loadCatalogFromStorage);
  const [mode, setMode] = useState<CardsMode>('collection');
  const [filter, setFilter] = useState<CardCategory | 'all'>('all');
  const [selId, setSelId] = useState<string | null>(null);
  const [editBuildId, setEditBuildId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const treeCards = buildTreePartCards(state, treeData);

  useEffect(() => {
    saveCatalogToStorage(cards);
  }, [cards]);

  useEffect(() => {
    const refresh = () => setCards(loadCatalogFromStorage());
    window.addEventListener('teomor-catalog-updated', refresh);
    return () => window.removeEventListener('teomor-catalog-updated', refresh);
  }, []);

  const librarySel = cards.find((c) => c.id === selId) ?? null;
  const treeSel = treeCards.find((c) => c.id === selId) ?? null;
  const sel = librarySel ?? treeSel;
  const selFromTree = Boolean(treeSel && !librarySel);
  const editBuild = cards.find((c) => c.id === editBuildId) ?? null;
  const shown = cards.filter((c) => filter === 'all' || c.category === filter);
  const shownTree = treeCards.filter(
    (c) => filter === 'all' || c.category === filter,
  );

  const selectCard = (id: string) => {
    setSelId(id);
    setShowEditor(false);
    // На телефоне панель описания должна оказаться в зоне видимости.
    requestAnimationFrame(() => {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const patch = (id: string, ch: Partial<GameCard>) =>
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...ch } : c)));

  const saveBuild = (card: GameCard) => {
    setCards((cs) => {
      const i = cs.findIndex((c) => c.id === card.id);
      if (i >= 0) {
        const next = [...cs];
        next[i] = card;
        return next;
      }
      return [...cs, card];
    });
    setEditBuildId(null);
    setMode('collection');
    setFilter('build');
    setSelId(card.id);
  };

  const addCard = () => {
    const cat: CardCategory =
      filter === 'all' || filter === 'build' ? 'sigil' : filter;
    const id = `card_${Date.now().toString(36)}`;
    setCards((cs) => [
      ...cs,
      {
        id,
        category: cat,
        name: 'Новая карта',
        cost: 1,
        description: '',
      },
    ]);
    setSelId(id);
    setShowEditor(true);
    setMode('collection');
  };

  const del = (id: string) => {
    setCards((cs) => cs.filter((c) => c.id !== id));
    setSelId(null);
    if (editBuildId === id) setEditBuildId(null);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(cards, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cards.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          setCards(parsed);
          setSelId(null);
        } else alert('Ожидался массив карт.');
      } catch {
        alert('Некорректный JSON.');
      }
    };
    reader.readAsText(file);
  };

  const costLabel = (card: GameCard) =>
    card.category === 'kvel'
      ? `Макс ${card.fatigueMax ?? 0}`
      : card.category === 'build'
        ? `${card.cost} уст.`
        : card.cost === 0
          ? '—'
          : `${card.cost} уст.`;

  return (
    <div className="cards-view">
      <div className="cards-toolbar">
        <div className="cards-mode">
          <button
            className={`btn btn-mini2 ${mode === 'collection' ? 'btn-primary' : ''}`}
            onClick={() => {
              setMode('collection');
              setEditBuildId(null);
            }}
          >
            Коллекция
          </button>
          <button
            className={`btn btn-mini2 ${mode === 'constructor' ? 'btn-primary' : ''}`}
            onClick={() => {
              setMode('constructor');
              setSelId(null);
              setEditBuildId(null);
            }}
          >
            Конструктор
          </button>
        </div>
        {mode === 'collection' && (
          <div className="cards-cats">
            {CATS.map((c) => (
              <button
                key={c}
                className={`btn btn-mini2 ${filter === c ? 'btn-primary' : ''}`}
                onClick={() => setFilter(c)}
              >
                {c === 'all' ? 'Все' : CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
        )}
        <div className="cards-actions">
          {mode === 'collection' && (
            <button className="btn btn-primary" onClick={addCard}>
              + Карта
            </button>
          )}
          {mode === 'collection' && (
            <button
              className="btn"
              onClick={() => {
                setMode('constructor');
                setEditBuildId(null);
              }}
            >
              + Приём
            </button>
          )}
          <button
            className="btn"
            onClick={() => setCards(resetCatalogToDefault())}
          >
            Сброс справочника
          </button>
          <button className="btn" onClick={exportJson}>
            Экспорт
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            Импорт
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importJson(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {mode === 'constructor' ? (
        <CardConstructor
          library={cards.filter((c) => c.category !== 'build')}
          treeCards={treeCards}
          onSave={saveBuild}
          editCard={editBuild}
          onCancelEdit={() => setEditBuildId(null)}
        />
      ) : (
        <div className="cards-main">
          <div className="cards-list-pane">
            <div className="cards-grid">
              {shown.map((c) => (
                <CardPreview
                  key={c.id}
                  card={c}
                  selected={c.id === selId}
                  onClick={() => selectCard(c.id)}
                />
              ))}
              {shown.length === 0 && shownTree.length === 0 && (
                <p className="muted">
                  Нет карт. «+ Карта» — справочник; «+ Приём» — конструктор.
                </p>
              )}
            </div>

            {shownTree.length > 0 && (
              <div className="tree-cards tree-cards--inline">
                <h3 className="tree-cards-title">Карты из древа (авто)</h3>
                <div className="cards-grid">
                  {shownTree.map((c) => (
                    <CardPreview
                      key={c.id}
                      card={c}
                      selected={c.id === selId}
                      onClick={() => selectCard(c.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {sel && (
            <aside className="card-detail" ref={detailRef}>
              <div className="card-detail-head">
                <div>
                  <div className="card-detail-cat">
                    {CATEGORY_LABEL[sel.category]}
                    {selFromTree ? ' · из древа' : ''}
                  </div>
                  <h3 className="card-detail-title">{sel.name}</h3>
                </div>
                <button
                  type="button"
                  className="btn btn-mini2"
                  onClick={() => setSelId(null)}
                >
                  Закрыть
                </button>
              </div>

              <div className="card-detail-meta">
                <span>{costLabel(sel)}</span>
                {sel.rank != null && <span>Ранг {sel.rank}</span>}
                {sel.profession && <span>{sel.profession}</span>}
              </div>

              {(sel.damage || sel.range || sel.area || sel.states) && (
                <div className="card-detail-params">
                  {[sel.damage, sel.range, sel.area, sel.states]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              )}

              {sel.mechanicalNote && (
                <p className="card-detail-mech muted">
                  Состав: {sel.mechanicalNote}
                </p>
              )}

              <div className="card-detail-desc-label">Описание</div>
              <div className="card-detail-desc">
                {(() => {
                  const shelf = findSigilById(sel.id);
                  const text =
                    sel.description?.trim() &&
                    !sel.description.includes('из древа')
                      ? sel.description
                      : shelf
                        ? describeSigil(shelf.sigil)
                        : sel.description?.trim();
                  return (
                    text ||
                    'Описания пока нет — непонятно, что делает карта.'
                  );
                })()}
              </div>

              <div className="card-detail-preview">
                <CardPreview card={sel} />
              </div>

              {sel.category === 'build' && librarySel && (
                <div className="ctor-actions">
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setEditBuildId(sel.id);
                      setMode('constructor');
                    }}
                  >
                    Редактировать в конструкторе
                  </button>
                  <button className="btn btn-danger" onClick={() => del(sel.id)}>
                    Удалить приём
                  </button>
                </div>
              )}

              {librarySel && sel.category !== 'build' && (
                <>
                  <button
                    type="button"
                    className="btn btn-mini2"
                    onClick={() => setShowEditor((v) => !v)}
                  >
                    {showEditor ? 'Скрыть редактор' : 'Править карту'}
                  </button>

                  {showEditor && (
                    <div className="card-editor card-editor--embedded">
                      <h3>Редактор карты</h3>
                      <label>
                        Категория
                        <select
                          value={sel.category}
                          onChange={(e) =>
                            patch(sel.id, {
                              category: e.target.value as CardCategory,
                            })
                          }
                        >
                          {(
                            [
                              'kvel',
                              'aspect',
                              'sigil',
                              'instrument',
                            ] as CardCategory[]
                          ).map((c) => (
                            <option key={c} value={c}>
                              {CATEGORY_LABEL[c]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Название
                        <input
                          value={sel.name}
                          onChange={(e) =>
                            patch(sel.id, { name: e.target.value })
                          }
                        />
                      </label>

                      {sel.category === 'kvel' ? (
                        <div className="ed-row">
                          <label>
                            Ранг (10..1)
                            <input
                              type="number"
                              value={sel.rank ?? 10}
                              onChange={(e) =>
                                patch(sel.id, { rank: Number(e.target.value) })
                              }
                            />
                          </label>
                          <label>
                            Макс. усталость
                            <input
                              type="number"
                              value={sel.fatigueMax ?? 2}
                              onChange={(e) =>
                                patch(sel.id, {
                                  fatigueMax: Number(e.target.value),
                                })
                              }
                            />
                          </label>
                        </div>
                      ) : (
                        <label>
                          Усталость
                          <input
                            type="number"
                            value={sel.cost}
                            onChange={(e) =>
                              patch(sel.id, { cost: Number(e.target.value) })
                            }
                          />
                        </label>
                      )}

                      <div className="ed-row">
                        <label>
                          Урон
                          <input
                            value={sel.damage ?? ''}
                            placeholder="1к8"
                            onChange={(e) =>
                              patch(sel.id, { damage: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Дальность
                          <input
                            value={sel.range ?? ''}
                            placeholder="6 клеток"
                            onChange={(e) =>
                              patch(sel.id, { range: e.target.value })
                            }
                          />
                        </label>
                      </div>
                      <div className="ed-row">
                        <label>
                          Площадь
                          <input
                            value={sel.area ?? ''}
                            placeholder="2х2"
                            onChange={(e) =>
                              patch(sel.id, { area: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Состояние
                          <input
                            value={sel.states ?? ''}
                            placeholder="Ослепление"
                            onChange={(e) =>
                              patch(sel.id, { states: e.target.value })
                            }
                          />
                        </label>
                      </div>
                      <label>
                        Профессия/тип
                        <input
                          value={sel.profession ?? ''}
                          placeholder="Волшебник / воин / маг"
                          onChange={(e) =>
                            patch(sel.id, { profession: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        Описание
                        <textarea
                          rows={5}
                          value={sel.description}
                          onChange={(e) =>
                            patch(sel.id, { description: e.target.value })
                          }
                        />
                      </label>
                      <button
                        className="btn btn-danger"
                        onClick={() => del(sel.id)}
                      >
                        Удалить карту
                      </button>
                    </div>
                  )}
                </>
              )}
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
