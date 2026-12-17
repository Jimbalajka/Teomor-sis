import { useSkillTree } from './SkillTreeContext';
import { RulesPanel } from './RulesPanel';

export function RulesView() {
  const { state } = useSkillTree();
  const level = state.level > 0 ? state.level : 1;
  return (
    <div className="rules-view">
      <header className="rules-view-head">
        <h2>Памятка за стол</h2>
        <p className="muted">Эталон: v3/docs/CORE.md — ядро v3 (аура, таблицы, одежда)</p>
      </header>
      <RulesPanel expanded level={level} />
    </div>
  );
}
