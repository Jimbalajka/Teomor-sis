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
  CELL_KIND_COLOR,
  CELL_KIND_LABEL,
  CELL_KINDS,
  CELL_SLOT_COST,
  cellSlotsForRank,
  clampKvelRank,
  countByKind,
  defaultAutoPosition,
  defaultRotation,
  isCellKind,
  layoutPoint,
  newCellUid,
  previewFromCells,
  reindexSigilSlots,
  usedSlots,
  withinCellLimit,
  type CellKind,
  type PlacedCell,
  KVEL_RANK_MAX,
} from './cellEditorLogic';
import { useSkillTree } from './SkillTreeContext';

const DND_MIME = 'application/x-teomor-cell';

type CatalogFilter = 'all' | CellKind;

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
  const treeCards = useMemo(
    () => buildTreePartCards(state, treeData),
    [state, treeData],
  );

  const catalog = useMemo(() => {
    const map = new Map<string, GameCard>();
    for (const c of [...cards, ...treeCards]) {
      if (c.category === 'build') continue;
      if (!map.has(c.id)) map.set(c.id, c);
    }
    return [...map.values()];
  }, [cards, treeCards]);

  const kvels = useMemo(
    () => catalog.filter((c) => c.category === 'kvel'),
    [catalog],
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
  const sigilCount = countByKind(cells, 'sigil');

  const catalogItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog
      .filter((c) => isCellKind(c.category))
      .filter((c) => (filter === 'all' ? true : c.category === filter))
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          (c.profession ?? '').toLowerCase().includes(q)
        );
      });
  }, [catalog, filter, query]);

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

  const addPart = (part: GameCard) => {
    if (!isCellKind(part.category)) return;
    const kind = part.category;
    // Аспект и инструмент — по одному: замена.
    if (kind === 'aspect' || kind === 'instrument') {
      setCells((prev) => {
        const without = prev.filter((c) => c.kind !== kind);
        const next: PlacedCell = {
          uid: newCellUid(),
          partId: part.id,
          kind,
          slotIndex: 0,
          autoPosition: defaultAutoPosition(kind),
          rotation: defaultRotation(kind, 0),
        };
        const merged = reindexSigilSlots([...without, next]);
        if (!withinCellLimit(merged, kvelRank)) return prev;
        setSelectedUid(next.uid);
        return merged;
      });
      return;
    }

    setCells((prev) => {
      if (usedSlots(prev) + CELL_SLOT_COST > cellSlotsForRank(kvelRank)) return prev;
      const slotIndex = countByKind(prev, 'sigil');
      const next: PlacedCell = {
        uid: newCellUid(),
        partId: part.id,
        kind,
        slotIndex,
        autoPosition: defaultAutoPosition(kind),
        rotation: defaultRotation(kind, slotIndex),
      };
      setSelectedUid(next.uid);
      return reindexSigilSlots([...prev, next]);
    });
  };

  const removeCell = (uid: string) => {
    setCells((prev) => reindexSigilSlots(prev.filter((c) => c.uid !== uid)));
    if (selectedUid === uid) setSelectedUid(null);
  };

  const rotateSelected = (delta: number) => {
    if (!selectedUid) return;
    setCells((prev) =>
      prev.map((c) => {
        if (c.uid !== selectedUid) return c;
        return {
          ...c,
          autoPosition: c.kind === 'sigil' ? false : c.autoPosition,
          rotation: (c.rotation + delta + 360) % 360,
        };
      }),
    );
  };

  const resetAutoPose = () => {
    setCells((prev) =>
      reindexSigilSlots(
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

  const grouped: Record<CellKind, GameCard[]> = {
    aspect: [],
    instrument: [],
    sigil: [],
  };
  for (const item of catalogItems) {
    if (isCellKind(item.category)) grouped[item.category].push(item);
  }

  return (
    <div className="cell-editor">
      <aside className="cell-editor-catalog">
        <div className="cell-editor-catalog-head">
          <h2>Каталог клеток</h2>
          <p className="muted">
            Каждая часть = {CELL_SLOT_COST} клетка. Перетащи на полотно или кликни.
          </p>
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
          </div>
        </div>

        <div className="cell-editor-catalog-scroll">
          {CELL_KINDS.filter((k) => filter === 'all' || filter === k).map((kind) => (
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
                        <span className="cell-editor-item-name">{part.name}</span>
                        <span className="muted cell-editor-item-meta">
                          {part.profession ?? CELL_KIND_LABEL[kind]} · 1 клетка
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
          ))}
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
              Лимит <b>{limit}</b>
            </span>
            <span>
              Сейчас <b>{used}</b>
            </span>
            <span>
              Стоимость <b>{used}</b> кл.
            </span>
          </div>
        </div>

        {selectedKvel && (
          <p className="cell-kvel-purpose muted">{selectedKvel.description}</p>
        )}

        <div className="cell-editor-canvas" onClick={() => setSelectedUid(null)}>
          <div className="cell-quel-ring" aria-hidden />
          {cells.length === 0 && (
            <div className="cell-canvas-empty muted">
              Перетащи аспект, сигил или инструмент сюда
            </div>
          )}
          {cells.map((cell) => {
            const part = catalog.find((c) => c.id === cell.partId);
            if (!part) return null;
            const pos = layoutPoint(cell, sigilCount);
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
                  color={CELL_KIND_COLOR[cell.kind]}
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
            onClick={() => rotateSelected(-30)}
          >
            ↺ −30°
          </button>
          <button
            type="button"
            className="btn btn-mini"
            disabled={!selectedUid}
            onClick={() => rotateSelected(30)}
          >
            ↻ +30°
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
              {selectedCell && !selectedCell.autoPosition ? ' · ручной поворот' : ''}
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
          </div>
        </div>
      </aside>
    </div>
  );
}
