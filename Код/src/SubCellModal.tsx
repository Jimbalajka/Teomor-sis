import { useMemo, useState } from 'react';
import {
  CELL_KIND_LABEL,
  isCellKind,
  type CellKind,
} from './cellEditorLogic';
import type { GameCard } from './cardsData';
import {
  CRAFT_COLOR_CSS,
  CRAFT_COLOR_LABEL,
  mixColors,
  newSubCellId,
  primaryColorOfKind,
  type SubCellDef,
} from './subCellLogic';

function Tri({ color, size = 16 }: { color: string; size?: number }) {
  return (
    <span
      className="cell-tri"
      style={{ width: size, height: size, background: color }}
      aria-hidden
    />
  );
}

export function SubCellModal({
  parts,
  onClose,
  onCreate,
}: {
  parts: GameCard[];
  onClose: () => void;
  onCreate: (sub: SubCellDef) => void;
}) {
  const primaries = useMemo(
    () => parts.filter((p) => isCellKind(p.category)),
    [parts],
  );
  const [leftId, setLeftId] = useState(primaries[0]?.id ?? '');
  const [rightId, setRightId] = useState(primaries[1]?.id ?? primaries[0]?.id ?? '');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const left = primaries.find((p) => p.id === leftId);
  const right = primaries.find((p) => p.id === rightId);
  const leftColor = left && isCellKind(left.category) ? primaryColorOfKind(left.category) : null;
  const rightColor =
    right && isCellKind(right.category) ? primaryColorOfKind(right.category) : null;
  const mixed =
    leftColor && rightColor ? mixColors(leftColor, rightColor) : null;
  const same = !!left && !!right && left.id === right.id;
  const canCreate = !!left && !!right && !!mixed && !same && name.trim().length > 0;

  const submit = () => {
    if (!left || !right || !mixed || !leftColor || !rightColor || !canCreate) return;
    onCreate({
      id: newSubCellId(),
      name: name.trim(),
      description:
        description.trim() ||
        `Суб-клетка: ${left.name} + ${right.name} → ${CRAFT_COLOR_LABEL[mixed]}.`,
      parentIds: [left.id, right.id],
      parentColors: [leftColor, rightColor],
      color: mixed,
      createdAt: Date.now(),
    });
  };

  const optionLabel = (p: GameCard) => {
    const kind = p.category as CellKind;
    return `${p.name} · ${CELL_KIND_LABEL[kind]}`;
  };

  return (
    <div className="cell-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="cell-modal"
        role="dialog"
        aria-modal
        aria-labelledby="subcell-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="cell-modal-head">
          <h2 id="subcell-modal-title">Создать суб-клетку</h2>
          <button type="button" className="btn btn-mini" onClick={onClose}>
            Закрыть
          </button>
        </header>

        <p className="muted cell-modal-hint">
          Смешай две клетки разных цветов: красный+синий → фиолетовый,
          красный+зелёный → жёлтый, зелёный+синий → голубой.
        </p>

        <div className="cell-modal-mix">
          <label className="cell-editor-field">
            Первая клетка
            <select value={leftId} onChange={(e) => setLeftId(e.target.value)}>
              {primaries.map((p) => (
                <option key={p.id} value={p.id}>
                  {optionLabel(p)}
                </option>
              ))}
            </select>
          </label>
          <span className="cell-modal-plus">+</span>
          <label className="cell-editor-field">
            Вторая клетка
            <select value={rightId} onChange={(e) => setRightId(e.target.value)}>
              {primaries.map((p) => (
                <option key={p.id} value={p.id}>
                  {optionLabel(p)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="cell-modal-result">
          {left && leftColor && (
            <Tri color={CRAFT_COLOR_CSS[leftColor]} size={22} />
          )}
          <span>+</span>
          {right && rightColor && (
            <Tri color={CRAFT_COLOR_CSS[rightColor]} size={22} />
          )}
          <span>=</span>
          {mixed ? (
            <>
              <Tri color={CRAFT_COLOR_CSS[mixed]} size={26} />
              <strong>{CRAFT_COLOR_LABEL[mixed]}</strong>
            </>
          ) : (
            <span className="muted">
              {same ? 'нужны две разные клетки' : 'нужны разные цвета'}
            </span>
          )}
        </div>

        <label className="cell-editor-field">
          Название
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Напр. Жёлтый импульс"
          />
        </label>
        <label className="cell-editor-field">
          Описание эффекта
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Что делает суб-клетка…"
          />
        </label>

        <div className="cell-modal-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canCreate}
            onClick={submit}
          >
            Создать
          </button>
        </div>
      </div>
    </div>
  );
}
