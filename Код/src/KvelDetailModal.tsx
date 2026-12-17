import type { SkillNode } from './types';

/** Полное описание квеля: ранги + уникальные сигилы. */
export function KvelDetailModal({
  node,
  onClose,
}: {
  node: SkillNode;
  onClose: () => void;
}) {
  const d = node.kvelDetail;
  if (!d) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <div
        className="modal kvel-detail-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="kvel-detail-title"
      >
        <div className="kvel-detail-head">
          <div>
            <h2 id="kvel-detail-title" className="modal-title">
              {node.label}
            </h2>
            <p className="modal-sub">
              {d.purpose}
              {d.req ? ` · req: ${d.req}` : ''}
            </p>
          </div>
          <button type="button" className="kvel-detail-close" onClick={onClose}>
            Закрыть
          </button>
        </div>

        <section className="kvel-detail-section">
          <h3>Уровни квеля</h3>
          {d.ranks.length === 0 ? (
            <p className="kvel-detail-empty">Без ранговых пассивов — ранг = ранг дара.</p>
          ) : (
            <ul className="kvel-detail-list">
              {d.ranks.map((r) => (
                <li key={r.rank}>
                  <strong>р{r.rank}</strong> — {r.text}
                </li>
              ))}
            </ul>
          )}
          {d.limit && <p className="kvel-detail-limit">Лимит: {d.limit}</p>}
          {d.uniqueCount != null && (
            <p className="kvel-detail-limit">Уникальных сигилов: {d.uniqueCount}</p>
          )}
        </section>

        <section className="kvel-detail-section">
          <h3>Уникальные сигилы</h3>
          {d.uniqueSigils.length === 0 ? (
            <p className="kvel-detail-empty">Нет уникальных сигилов.</p>
          ) : (
            <ul className="kvel-detail-list">
              {d.uniqueSigils.map((s) => (
                <li key={`${s.rank}-${s.name}`}>
                  <strong>
                    р{s.rank} · {s.name}
                  </strong>
                  {s.cost != null ? ` · ${s.cost}` : ''} — {s.text}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
