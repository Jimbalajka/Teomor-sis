import { useEffect, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { SkillTreeProvider } from './SkillTreeContext';
import { SkillTree } from './SkillTree';
import { Sidebar } from './Sidebar';
import { CharacterSheet } from './CharacterSheet';
import { CardsView } from './CardsView';
import { ConstructorView } from './ConstructorView';
import { CellEditorView } from './CellEditorView';
import { RulesView } from './RulesView';
import { GMView } from './GMView';
import { useIsPhone } from './useIsPhone';
import type { View } from './views';

export type { View } from './views';

export default function App() {
  const isPhone = useIsPhone();
  const [editMode, setEditMode] = useState(false);
  const [view, setView] = useState<View>('tree');
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [view]);

  useEffect(() => {
    if (!isPhone) setNavOpen(false);
  }, [isPhone]);

  // На телефоне редактор раскладки не нужен игрокам.
  useEffect(() => {
    if (isPhone && editMode) setEditMode(false);
  }, [isPhone, editMode]);

  const onView = (v: View) => {
    setView(v);
    setNavOpen(false);
  };

  return (
    <SkillTreeProvider>
      <div className={`app${isPhone ? ' app-phone' : ''}`}>
        {isPhone && (
          <button
            type="button"
            className="phone-nav-toggle"
            aria-label="Меню"
            onClick={() => setNavOpen(true)}
          >
            ☰
          </button>
        )}
        {isPhone && navOpen && (
          <button
            type="button"
            className="phone-nav-backdrop"
            aria-label="Закрыть меню"
            onClick={() => setNavOpen(false)}
          />
        )}
        <Sidebar
          editMode={editMode}
          onToggleEdit={() => setEditMode((v) => !v)}
          view={view}
          onView={onView}
          isPhone={isPhone}
          phoneOpen={navOpen}
          onPhoneClose={() => setNavOpen(false)}
        />
        <main className={`canvas${view === 'tree' ? ' canvas-tree' : ''}`}>
          {view === 'tree' && (
            <ReactFlowProvider>
              <SkillTree editMode={editMode} />
            </ReactFlowProvider>
          )}
          {view === 'sheet' && <CharacterSheet />}
          {view === 'cards' && <CardsView />}
          {view === 'constructor' && <ConstructorView />}
          {view === 'cells' && <CellEditorView />}
          {view === 'rules' && <RulesView />}
          {view === 'gm' && !isPhone && <GMView />}
          {view === 'gm' && isPhone && (
            <div className="phone-blocked muted">
              Панель мастера на телефоне скрыта. Открой с ПК.
            </div>
          )}
        </main>
      </div>
    </SkillTreeProvider>
  );
}
