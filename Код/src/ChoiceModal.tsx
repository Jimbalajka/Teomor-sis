import { useMemo, useState } from 'react';
import type { NodeChoice, SkillNode } from './types';
import { useSkillTree } from './SkillTreeContext';

/** Полка (без minRank) — каждый ранг; уники — только на своём minRank. */
export function filterChoicesForRank(
  choices: NodeChoice[],
  already: string[],
  nextRank: number,
  isUpgrade: boolean,
): NodeChoice[] {
  return choices
    .map((c) => ({
      ...c,
      options: c.options.filter((o) => {
        if (already.includes(o.id)) return false;
        if (o.minRank == null) return true;
        return isUpgrade ? o.minRank === nextRank : o.minRank <= nextRank;
      }),
    }))
    .filter((c) => c.options.length > 0);
}

export function hasChoosableOptions(
  node: SkillNode,
  already: string[],
  nextRank: number,
  isUpgrade: boolean,
): boolean {
  return filterChoicesForRank(node.choices ?? [], already, nextRank, isUpgrade).length > 0;
}

// Универсальное всплывающее окно выбора при взятии / ранге узла.
export function ChoiceModal({
  node,
  onClose,
}: {
  node: SkillNode;
  onClose: () => void;
}) {
  const { dispatch, treeData, state } = useSkillTree();
  const choices = node.choices ?? [];
  const already = state.nodeChoices[node.id] ?? [];
  const isUpgrade = state.allocatedNodes.includes(node.id);
  const current = state.nodeLevels[node.id] ?? (isUpgrade ? 1 : 0);
  const nextRank = isUpgrade ? current + 1 : 1;
  const [picked, setPicked] = useState<Record<string, string[]>>({});

  const filteredChoices = useMemo(
    () => filterChoicesForRank(choices, already, nextRank, isUpgrade),
    [choices, already, nextRank, isUpgrade],
  );

  const toggle = (choiceId: string, optId: string, pick: number) => {
    setPicked((prev) => {
      const cur = prev[choiceId] ?? [];
      if (cur.includes(optId)) {
        return { ...prev, [choiceId]: cur.filter((x) => x !== optId) };
      }
      if (cur.length >= pick) {
        return { ...prev, [choiceId]: [...cur.slice(1), optId] };
      }
      return { ...prev, [choiceId]: [...cur, optId] };
    });
  };

  const complete = filteredChoices.every((c) => {
    const need = Math.min(c.pick, c.options.length);
    if (need === 0) return false;
    return (picked[c.id]?.length ?? 0) === need;
  });

  const confirm = () => {
    const flat = Object.values(picked).flat();
    if (flat.length === 0) return;
    if (isUpgrade) {
      dispatch({ type: 'UPGRADE_NODE', node, choices: flat });
    } else {
      dispatch({
        type: 'ALLOCATE_NODE',
        node,
        choices: { [node.id]: flat },
        treeData,
      });
    }
    onClose();
  };

  const empty = filteredChoices.length === 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-choice-cards" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{node.label}</h2>
        {node.description && <p className="modal-sub">{node.description}</p>}
        <p className="modal-sub">Ранг → р{nextRank}{already.length > 0 ? ` · уже взято: ${already.length}` : ''}</p>

        {empty ? (
          <p className="modal-sub">На этом ранге новых сигилов нет.</p>
        ) : (
          filteredChoices.map((c) => {
            const cur = picked[c.id] ?? [];
            const need = Math.min(c.pick, c.options.length);
            return (
              <section key={c.id} className="choice-block">
                <h3 className="choice-head">
                  {c.title}{' '}
                  <span className="choice-count">
                    ({cur.length}/{need})
                  </span>
                </h3>
                <div className="choice-options choice-options-cards">
                  {c.options.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`choice-opt choice-card${cur.includes(o.id) ? ' choice-opt-on' : ''}`}
                      onClick={() => toggle(c.id, o.id, need)}
                    >
                      <span className="choice-opt-label">{o.label}</span>
                      {o.desc && <span className="choice-opt-desc">{o.desc}</span>}
                    </button>
                  ))}
                </div>
              </section>
            );
          })
        )}

        <div className="choice-actions">
          <button className="btn" onClick={onClose}>
            Отмена
          </button>
          <button
            className="btn btn-primary"
            disabled={!complete || empty}
            onClick={confirm}
          >
            {isUpgrade ? 'Повысить' : 'Взять'}
          </button>
        </div>
      </div>
    </div>
  );
}
