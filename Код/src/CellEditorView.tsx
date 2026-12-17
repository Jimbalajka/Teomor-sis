import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import { CardPreview } from './CardPreview';
import {
  loadCatalogFromStorage,
  saveCatalogToStorage,
  type GameCard,
} from './cardsData';
import { buildTreePartCards } from './constructorCatalog';
import {
  ASPECT_MAX,
  CELL_KIND_COLOR,
  CELL_KIND_LABEL,
  CELL_KINDS,
  CELL_SLOT_COST,
  SIGIL_ROTATION_STEP,
  SUB_CELL_SLOT_COST,
  cellCostsFromPlaced,
  cellSlotsForRank,
  clampKvelRank,
  countByKind,
  defaultAutoPosition,
  defaultRotation,
  glyphColorForCell,
  isCellKind,
  layoutPoint,
  newCellUid,
  previewFromCells,
  reindexPlaced,
  usedSlots,
  withinCellLimit,
  type CellKind,
  type PlacedCell,
  KVEL_RANK_MAX,
} from './cellEditorLogic';
import { useSkillTree } from './SkillTreeContext';
import { SubCellModal } from './SubCellModal';
import {
  CRAFT_COLOR_CSS,
  CRAFT_COLOR_LABEL,
  isSubCellId,
  loadSubCells,
  saveSubCells,
  subCellToCard,
  type SubCellDef,
} from './subCellLogic';

const DND_MIME = 'application/x-teomor-cell';

type CatalogFilter = 'all' | CellKind | 'sub';

function TriangleGlyph({
  color,
  size = 18,
  rotation = 0,
}: {
  color: string;
  size?: number;
  rotation?: number;
}) {
  return (
    <span
      className="cell-tri"
      style={{
        width: size,
        height: size,
        background: color,
        transform: `rotate(${rotation}deg)`,
      }}
      aria-hidden
    />
  );
}

export function CellEditorView() {
  const { state, treeData } = useSkillTree();
  const [cards, setCards] = useState<GameCard[]>(loadCatalogFromStorage);
  const [subCells, setSubCells] = useState<SubCellDef[]>(loadSubCells);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const treeCards = useMemo(
    () => buildTreePartCards(state, treeData),
    [state, treeData],
  );

  const baseCatalog = useMemo(() => {
    const map = new Map<string, GameCard>();
    for (const c of [...cards, ...treeCards]) {
      if (c.category === 'build') continue;
      if (!map.has(c.id)) map.set(c.id, c);
    }
    return [...map.values()];
  }, [cards, treeCards]);

  const subCards = useMemo(() => subCells.map(subCellToCard), [subCells]);

  const catalog = useMemo(() => {
    const map = new Map<string, GameCard>();
    for (const c of [...baseCatalog, ...subCards]) {
      if (!map.has(c.id)) map.set(c.id, c);
    }
    return [...map.values()];
  }, [baseCatalog, subCards]);

  const kvels = useMemo(
    () => baseCatalog.filter((c) => c.category === 'kvel'),
    [baseCatalog],
  );

  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [query, setQuery] = useState('');
  const [kvelId, setKvelId] = useState<string | undefined>(kvels[0]?.id);
  const [kvelRank, setKvelRank] = useState(2);
  const [cells, setCells] = useState<PlacedCell[]>([]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [kvelOpen, setKvelOpen] = useState(false);
  const kvelWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveCatalogToStorage(cards);
  }, [cards]);

  useEffect(() => {
    const refresh = () => setCards(loadCatalogFromStorage());
    window.addEventListener('teomor-catalog-updated', refresh);
    return () => window.removeEventListener('teomor-catalog-updated', refresh);
  }, []);

  useEffect(() => {
    const refresh = () => setSubCells(loadSubCells());
    window.addEventListener('teomor-subcells-updated', refresh);
    return () => window.removeEventListener('teomor-subcells-updated', refresh);
  }, []);

  useEffect(() => {
    if (!kvelId && kvels[0]) setKvelId(kvels[0].id);
  }, [kvelId, kvels]);

  useEffect(() => {
    if (!kvelOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!kvelWrapRef.current?.contains(e.target as Node)) setKvelOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [kvelOpen]);

  const limit = cellSlotsForRank(kvelRank);
  const used = usedSlots(cells);
  const overLimit = !withinCellLimit(cells, kvelRank);
  const selectedKvel = kvels.find((k) => k.id === kvelId);
  const aspectCount = countByKind(cells, 'aspect');
  const ringCount =
    countByKind(cells, 'sigil') + countByKind(cells, 'sub');
  const resourceCosts = cellCostsFromPlaced(cells);
  const effectParts = cells
    .map((c) => {
      const part = catalog.find((p) => p.id === c.partId);
      if (!part) return null;
      return { uid: c.uid, kind: c.kind, part, color: glyphColorForCell(c) };
    })
    .filter(Boolean) as {
    uid: string;
    kind: PlacedCell['kind'];
    part: GameCard;
    color: string;
  }[];

  const catalogItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchQuery = (c: GameCard) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.profession ?? '').toLowerCase().includes(q)
      );
    };
    if (filter === 'sub') return subCards.filter(matchQuery);
    return baseCatalog
      .filter((c) => isCellKind(c.category))
      .filter((c) => (filter === 'all' ? true : c.category === filter))
      .filter(matchQuery);
  }, [baseCatalog, subCards, filter, query]);

  const preview = useMemo(
    () =>
      previewFromCells(
        kvelId,
        kvelRank,
        cells,
        catalog,
        name,
        description,
      ),
    [kvelId, kvelRank, cells, catalog, name, description],
  );

  const selectedCell = cells.find((c) => c.uid === selectedUid) ?? null;
  const selectedPart = selectedCell
    ? catalog.find((c) => c.id === selectedCell.partId)
    : undefined;

  const addPart = (part: GameCard, asSub = false) => {
    const subDef = asSub || isSubCellId(part.id)
      ? subCells.find((s) => s.id === part.id)
      : undefined;

    if (subDef) {
      setCells((prev) => {
        if (usedSlots(prev) + SUB_CELL_SLOT_COST > cellSlotsForRank(kvelRank)) {
          return prev;
        }
        const next: PlacedCell = {
          uid: newCellUid(),
          partId: subDef.id,
          kind: 'sub',
          slotIndex: 0,
          autoPosition: defaultAutoPosition('sub'),
          rotation: defaultRotation('sub', 0),
          craftColor: subDef.color,
        };
        setSelectedUid(next.uid);
        return reindexPlaced([...prev, next]);
      });
      return;
    }

    if (!isCellKind(part.category)) return;
    const kind = part.category;

    if (kind === 'instrument') {
      setCells((prev) => {
        const without = prev.filter((c) => c.kind !== 'instrument');
        const next: PlacedCell = {
          uid: newCellUid(),
          partId: part.id,
          kind,
          slotIndex: 0,
          autoPosition: defaultAutoPosition(kind),
          rotation: defaultRotation(kind, 0),
        };
        const merged = reindexPlaced([...without, next]);
        if (!withinCellLimit(merged, kvelRank)) return prev;
        setSelectedUid(next.uid);
        return merged;
      });
      return;
    }

    if (kind === 'aspect') {
      setCells((prev) => {
        if (countByKind(prev, 'aspect') >= ASPECT_MAX) return prev;
        if (usedSlots(prev) + CELL_SLOT_COST > cellSlotsForRank(kvelRank)) {
          return prev;
        }
        const next: PlacedCell = {
          uid: newCellUid(),
          partId: part.id,
          kind,
          slotIndex: countByKind(prev, 'aspect'),
          autoPosition: defaultAutoPosition(kind),
          rotation: defaultRotation(kind, 0),
        };
        setSelectedUid(next.uid);
        return reindexPlaced([...prev, next]);
      });
      return;
    }

    setCells((prev) => {
      if (usedSlots(prev) + CELL_SLOT_COST > cellSlotsForRank(kvelRank)) return prev;
      const next: PlacedCell = {
        uid: newCellUid(),
        partId: part.id,
        kind,
        slotIndex: 0,
        autoPosition: defaultAutoPosition(kind),
        rotation: defaultRotation(kind, 0),
      };
      setSelectedUid(next.uid);
      return reindexPlaced([...prev, next]);
    });
  };

  const removeCell = (uid: string) => {
    setCells((prev) => reindexPlaced(prev.filter((c) => c.uid !== uid)));
    if (selectedUid === uid) setSelectedUid(null);
  };

  const rotateSelected = (delta: number) => {
    if (!selectedUid) return;
    setCells((prev) =>
      prev.map((c) => {
        if (c.uid !== selectedUid) return c;
        const canManual = c.kind === 'sigil' || c.kind === 'sub';
        return {
          ...c,
          autoPosition: canManual ? false : c.autoPosition,
          rotation: (c.rotation + delta + 360) % 360,
        };
      }),
    );
  };

  const resetAutoPose = () => {
    setCells((prev) =>
      reindexPlaced(
        prev.map((c) => ({
          ...c,
          autoPosition: defaultAutoPosition(c.kind),
          rotation: defaultRotation(c.kind, c.slotIndex),
        })),
      ),
    );
  };

  const onDragStart = (e: DragEvent, part: GameCard) => {
    e.dataTransfer.setData(DND_MIME, part.id);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const onDropCanvas = (e: DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData(DND_MIME);
    const part = catalog.find((c) => c.id === id);
    if (part) addPart(part);
  };

  const saveBuild = () => {
    const card = previewFromCells(
      kvelId,
      kvelRank,
      cells,
      catalog,
      name,
      description,
      `build_${Date.now().toString(36)}`,
    );
    setCards((cs) => [...cs, card]);
  };

  const onCreateSub = (sub: SubCellDef) => {
    const next = [...subCells, sub];
    setSubCells(next);
    saveSubCells(next);
    setSubModalOpen(false);
    setFilter('sub');
  };

  const removeSubFromPool = (id: string) => {
    const next = subCells.filter((s) => s.id !== id);
    setSubCells(next);
    saveSubCells(next);
    setCells((prev) => reindexPlaced(prev.filter((c) => c.partId !== id)));
  };

  const grouped: Record<CellKind, GameCard[]> = {
    aspect: [],
    instrument: [],
    sigil: [],
  };
  if (filter !== 'sub') {
    for (const item of catalogItems) {
      if (isCellKind(item.category)) grouped[item.category].push(item);
    }
  }

  const kindLabel = (kind: PlacedCell['kind']) => {
    if (kind === 'sub') return 'Суб';
    return CELL_KIND_LABEL[kind];
  };

  return (
    <div className="cell-editor">
      <aside className="cell-editor-catalog">
        <div className="cell-editor-catalog-head">
          <h2>Каталог клеток</h2>
          <p className="muted">
            Аспектов до {ASPECT_MAX}. Цвет = ресурс оплаты. Суб — смесь двух цветов.
          </p>
          <button
            type="button"
            className="btn btn-primary cell-sub-create"
            onClick={() => setSubModalOpen(true)}
          >
            Создать суб-клетку
          </button>
          <input
            className="cell-editor-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск…"
          />
          <div className="cell-editor-filters">
            <button
              type="button"
              className={`btn btn-mini${filter === 'all' ? ' btn-primary' : ''}`}
              onClick={() => setFilter('all')}
            >
              Все
            </button>
            {CELL_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                className={`btn btn-mini${filter === k ? ' btn-primary' : ''}`}
                onClick={() => setFilter(k)}
              >
                <TriangleGlyph color={CELL_KIND_COLOR[k]} size={12} />
                {CELL_KIND_LABEL[k]}
              </button>
            ))}
            <button
              type="button"
              className={`btn btn-mini${filter === 'sub' ? ' btn-primary' : ''}`}
              onClick={() => setFilter('sub')}
            >
              <TriangleGlyph color={CRAFT_COLOR_CSS.purple} size={12} />
              Суб
            </button>
          </div>
        </div>

        <div className="cell-editor-catalog-scroll">
          {filter === 'sub' ? (
            <section className="cell-editor-cat-block">
              <h3>
                <TriangleGlyph color={CRAFT_COLOR_CSS.yellow} size={14} />
                Суб-клетки
                <span className="muted"> · {subCards.length}</span>
              </h3>
              <ul className="cell-editor-list">
                {catalogItems.map((part) => {
                  const def = subCells.find((s) => s.id === part.id);
                  const color = def
                    ? CRAFT_COLOR_CSS[def.color]
                    : CRAFT_COLOR_CSS.purple;
                  return (
                    <li key={part.id}>
                      <div className="cell-editor-item-row">
                        <button
                          type="button"
                          className="cell-editor-item"
                          draggable
                          onDragStart={(e) => onDragStart(e, part)}
                          onClick={() => addPart(part, true)}
                          title={part.description}
                        >
                          <TriangleGlyph color={color} />
                          <span className="cell-editor-item-text">
                            <span className="cell-editor-item-name">{part.name}</span>
                            <span className="muted cell-editor-item-meta">
                              {def
                                ? CRAFT_COLOR_LABEL[def.color]
                                : 'Суб'}{' '}
                              · {SUB_CELL_SLOT_COST} кл.
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-mini"
                          title="Удалить из пула"
                          onClick={() => removeSubFromPool(part.id)}
                        >
                          ×
                        </button>
                      </div>
                    </li>
                  );
                })}
                {catalogItems.length === 0 && (
                  <li className="muted">Пул пуст — создай суб-клетку.</li>
                )}
              </ul>
            </section>
          ) : (
            CELL_KINDS.filter((k) => filter === 'all' || filter === k).map(
              (kind) => (
                <section key={kind} className="cell-editor-cat-block">
                  <h3>
                    <TriangleGlyph color={CELL_KIND_COLOR[kind]} size={14} />
                    {CELL_KIND_LABEL[kind]}
                    <span className="muted"> · {grouped[kind].length}</span>
                  </h3>
                  <ul className="cell-editor-list">
                    {grouped[kind].map((part) => (
                      <li key={part.id}>
                        <button
                          type="button"
                          className="cell-editor-item"
                          draggable
                          onDragStart={(e) => onDragStart(e, part)}
                          onClick={() => addPart(part)}
                          title={part.description}
                        >
                          <TriangleGlyph color={CELL_KIND_COLOR[kind]} />
                          <span className="cell-editor-item-text">
                            <span className="cell-editor-item-name">
                              {part.name}
                            </span>
                            <span className="muted cell-editor-item-meta">
                              {part.profession ?? CELL_KIND_LABEL[kind]} · 1{' '}
                              {kind === 'aspect'
                                ? 'красная'
                                : kind === 'instrument'
                                  ? 'зелёная'
                                  : 'синяя'}
                              {kind === 'aspect' ? ` · до ${ASPECT_MAX}` : ''}
                              {kind === 'instrument' ? ' · только 1' : ''}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                    {grouped[kind].length === 0 && (
                      <li className="muted">Нет совпадений</li>
                    )}
                  </ul>
                </section>
              ),
            )
          )}
        </div>
      </aside>

      <section
        className="cell-editor-canvas-wrap"
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDropCanvas}
      >
        <div className="cell-editor-canvas-bar">
          <div className="cell-kvel-picker" ref={kvelWrapRef}>
            <button
              type="button"
              className="cell-kvel-trigger"
              onClick={() => setKvelOpen((v) => !v)}
              aria-expanded={kvelOpen}
            >
              <span className="muted">Квель</span>
              <strong>{selectedKvel?.name ?? 'Выбери квель'}</strong>
              <span className="cell-kvel-chevron">{kvelOpen ? '▴' : '▾'}</span>
            </button>
            {kvelOpen && (
              <div className="cell-kvel-dropdown" role="listbox">
                {kvels.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    className={`cell-kvel-option${k.id === kvelId ? ' is-active' : ''}`}
                    onClick={() => {
                      setKvelId(k.id);
                      setKvelOpen(false);
                    }}
                  >
                    <span>{k.name}</span>
                    <span className="muted">{k.profession}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="cell-rank-label">
            Ранг
            <input
              type="range"
              min={1}
              max={KVEL_RANK_MAX}
              value={kvelRank}
              onChange={(e) => setKvelRank(clampKvelRank(Number(e.target.value)))}
            />
            <b>{kvelRank}</b>
          </label>

          <div className={`cell-budget${overLimit ? ' is-over' : ''}`}>
            <span>
              Слоты <b>{used}</b>/{limit}
            </span>
            <span className="cell-budget-res" title="Красные">
              <TriangleGlyph color={CELL_KIND_COLOR.aspect} size={10} />
              <b>{resourceCosts.aspect}</b>
            </span>
            <span className="cell-budget-res" title="Зелёные">
              <TriangleGlyph color={CELL_KIND_COLOR.instrument} size={10} />
              <b>{resourceCosts.instrument}</b>
            </span>
            <span className="cell-budget-res" title="Синие">
              <TriangleGlyph color={CELL_KIND_COLOR.sigil} size={10} />
              <b>{resourceCosts.sigil}</b>
            </span>
            {(resourceCosts.purple > 0 ||
              resourceCosts.yellow > 0 ||
              resourceCosts.cyan > 0) && (
              <>
                <span className="cell-budget-res" title="Фиолетовые">
                  <TriangleGlyph color={CRAFT_COLOR_CSS.purple} size={10} />
                  <b>{resourceCosts.purple}</b>
                </span>
                <span className="cell-budget-res" title="Жёлтые">
                  <TriangleGlyph color={CRAFT_COLOR_CSS.yellow} size={10} />
                  <b>{resourceCosts.yellow}</b>
                </span>
                <span className="cell-budget-res" title="Голубые">
                  <TriangleGlyph color={CRAFT_COLOR_CSS.cyan} size={10} />
                  <b>{resourceCosts.cyan}</b>
                </span>
              </>
            )}
          </div>
        </div>

        {selectedKvel && (
          <p className="cell-kvel-purpose muted">{selectedKvel.description}</p>
        )}

        <div className="cell-editor-canvas" onClick={() => setSelectedUid(null)}>
          <div className="cell-quel-ring" aria-hidden />
          {cells.length === 0 && (
            <div className="cell-canvas-empty muted">
              Перетащи аспект, сигил, инструмент или суб сюда
            </div>
          )}
          {cells.map((cell) => {
            const part = catalog.find((c) => c.id === cell.partId);
            if (!part) return null;
            const pos = layoutPoint(cell, ringCount, aspectCount);
            return (
              <button
                key={cell.uid}
                type="button"
                className={`cell-token${selectedUid === cell.uid ? ' is-selected' : ''}`}
                style={{
                  left: `${pos.x * 100}%`,
                  top: `${pos.y * 100}%`,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedUid(cell.uid);
                }}
                title={`${part.name} · ${cell.rotation}°`}
              >
                <TriangleGlyph
                  color={glyphColorForCell(cell)}
                  size={34}
                  rotation={cell.rotation}
                />
                <span className="cell-token-label">{part.name}</span>
              </button>
            );
          })}
        </div>

        <div className="cell-canvas-tools">
          <button
            type="button"
            className="btn btn-mini"
            disabled={!selectedUid}
            onClick={() => rotateSelected(-SIGIL_ROTATION_STEP)}
          >
            {`↺ внутрь ${SIGIL_ROTATION_STEP}°`}
          </button>
          <button
            type="button"
            className="btn btn-mini"
            disabled={!selectedUid}
            onClick={() => rotateSelected(SIGIL_ROTATION_STEP)}
          >
            {`↻ наружу ${SIGIL_ROTATION_STEP}°`}
          </button>
          <button type="button" className="btn btn-mini" onClick={resetAutoPose}>
            Автопозиция
          </button>
          <button
            type="button"
            className="btn btn-mini"
            disabled={!selectedUid}
            onClick={() => selectedUid && removeCell(selectedUid)}
          >
            Убрать
          </button>
          {selectedPart && (
            <span className="muted cell-selected-hint">
              {selectedPart.name}
              {selectedCell && !selectedCell.autoPosition
                ? ' · ручной поворот'
                : ''}
            </span>
          )}
        </div>
      </section>

      <aside className="cell-editor-result">
        <div className="cell-editor-result-card">
          <h2>Итог</h2>
          <label className="cell-editor-field">
            Название
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Огненный снаряд"
            />
          </label>
          <label className="cell-editor-field">
            Описание
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Визуал, отыгрыш, что видят вокруг…"
            />
          </label>
          <CardPreview card={preview} />
          <div className="cell-effects">
            <h3>Эффекты частей</h3>
            {effectParts.length === 0 ? (
              <p className="muted">Пока пусто — добавь клетки на полотно.</p>
            ) : (
              <ul className="cell-effects-list">
                {effectParts.map(({ uid, kind, part, color }) => (
                  <li key={uid} className="cell-effect-item">
                    <div className="cell-effect-head">
                      <TriangleGlyph color={color} size={12} />
                      <strong>{part.name}</strong>
                      <span className="muted">{kindLabel(kind)}</span>
                    </div>
                    <p>{part.description || '—'}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="cell-editor-result-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={cells.length === 0 || overLimit || !kvelId}
              onClick={saveBuild}
            >
              Сохранить приём
            </button>
            {overLimit && (
              <p className="ctor-warn">Слишком много клеток для ранга квеля.</p>
            )}
            {aspectCount >= ASPECT_MAX && (
              <p className="muted">Аспектов максимум {ASPECT_MAX}.</p>
            )}
          </div>
        </div>
      </aside>

      {subModalOpen && (
        <SubCellModal
          parts={baseCatalog}
          onClose={() => setSubModalOpen(false)}
          onCreate={onCreateSub}
        />
      )}
    </div>
  );
}
