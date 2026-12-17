import { findInstrumentById, type CraftOption } from './instrumentData';

/**
 * Всплывающее окно выбора конкретного ремесленного набора.
 * Ремесленные инструменты — отдельная карточка на каждый навык
 * (Мощь / Моторика / Стержень / Разум), а какой именно набор —
 * игрок выбирает здесь.
 */
export function CraftPickModal({
  instrumentId,
  selected,
  onPick,
  onClose,
}: {
  instrumentId: string;
  selected?: string;
  onPick: (optionId: string) => void;
  onClose: () => void;
}) {
  const def = findInstrumentById(instrumentId);
  const options: CraftOption[] = def?.craftOptions ?? [];
  if (!def || options.length === 0) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{def.name}</h2>
        <p className="modal-sub">Владение: {def.mastery}. Выберите набор.</p>

        <div className="craft-pick-list">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              className={`craft-pick-item${selected === o.id ? ' is-picked' : ''}`}
              onClick={() => {
                onPick(o.id);
                onClose();
              }}
            >
              {o.name}
            </button>
          ))}
        </div>

        <div className="ctor-actions">
          <button type="button" onClick={onClose}>
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}
