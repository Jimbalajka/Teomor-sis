import type { ReactElement } from 'react';
import { CATEGORY_LABEL, type GameCard } from './cardsData';

function CellCostBadge({
  color,
  value,
  title,
}: {
  color: string;
  value: number;
  title: string;
}) {
  if (value <= 0) return null;
  return (
    <span className="card-cell-cost" title={title}>
      <span
        className="card-cell-tri"
        style={{ background: color }}
        aria-hidden
      />
      {value}
    </span>
  );
}

// Визуал карты: козырёк (название + цена + категория),
// строка параметров (урон/дальность/площадь/состояние), тело с описанием.
export function CardPreview({
  card,
  onClick,
  selected,
}: {
  card: GameCard;
  onClick?: () => void;
  selected?: boolean;
}) {
  const params = [
    card.damage && `⭐ ${card.damage}`,
    card.range && `⟶ ${card.range}`,
    card.area && `■ ${card.area}`,
    card.states && `✷ ${card.states}`,
  ].filter(Boolean) as string[];

  const costs = card.cellCosts;

  let costNode: ReactElement;
  if (costs) {
    const total =
      costs.aspect +
      costs.instrument +
      costs.sigil +
      (costs.purple ?? 0) +
      (costs.yellow ?? 0) +
      (costs.cyan ?? 0);
    costNode =
      total > 0 ? (
        <span className="card-cost card-cost-cells">
          <CellCostBadge
            color="var(--cell-red)"
            value={costs.aspect}
            title="Красные клетки"
          />
          <CellCostBadge
            color="var(--cell-green)"
            value={costs.instrument}
            title="Зелёные клетки"
          />
          <CellCostBadge
            color="var(--cell-blue)"
            value={costs.sigil}
            title="Синие клетки"
          />
          <CellCostBadge
            color="#a855f7"
            value={costs.purple ?? 0}
            title="Фиолетовые суб"
          />
          <CellCostBadge
            color="#eab308"
            value={costs.yellow ?? 0}
            title="Жёлтые суб"
          />
          <CellCostBadge
            color="#22d3ee"
            value={costs.cyan ?? 0}
            title="Голубые суб"
          />
        </span>
      ) : (
        <span className="card-cost">0 кл.</span>
      );
  } else if (card.category === 'kvel') {
    costNode = (
      <span className="card-cost">Макс {card.fatigueMax ?? 0}</span>
    );
  } else if (card.category === 'build') {
    costNode = <span className="card-cost">{card.cost} уст.</span>;
  } else if (card.cost === 0) {
    costNode = <span className="card-cost">—</span>;
  } else {
    costNode = <span className="card-cost">{card.cost} уст.</span>;
  }

  return (
    <div
      className={`card-tile cat-${card.category}${selected ? ' card-selected' : ''}`}
      onClick={onClick}
    >
      <div className="card-brow">
        {costNode}
        <span className="card-name">{card.name}</span>
        <span className="card-cat">{CATEGORY_LABEL[card.category]}</span>
      </div>

      {card.category === 'kvel' && card.rank != null && (
        <div className="card-params">Ранг Квеля: {card.rank}</div>
      )}
      {params.length > 0 && <div className="card-params">{params.join('  ·  ')}</div>}

      {card.mechanicalNote && (
        <div className="card-mech muted">{card.mechanicalNote}</div>
      )}
      <div className="card-body">{card.description}</div>
      {card.profession && <div className="card-prof">{card.profession}</div>}
    </div>
  );
}
