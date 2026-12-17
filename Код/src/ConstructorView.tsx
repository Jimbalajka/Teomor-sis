import { useEffect, useMemo, useState } from 'react';
import { CardConstructor } from './BuildCardPanel';
import { CardPreview } from './CardPreview';
import {
  loadCatalogFromStorage,
  saveCatalogToStorage,
  type GameCard,
} from './cardsData';
import { buildTreePartCards } from './constructorCatalog';
import { useSkillTree } from './SkillTreeContext';

export function ConstructorView() {
  const { state, treeData } = useSkillTree();
  const [cards, setCards] = useState<GameCard[]>(loadCatalogFromStorage);
  const [editBuild, setEditBuild] = useState<GameCard | null>(null);
  const treeCards = useMemo(
    () => buildTreePartCards(state, treeData),
    [state, treeData],
  );

  const library = cards.filter((c) => c.category !== 'build');
  const builds = cards.filter((c) => c.category === 'build');

  useEffect(() => {
    saveCatalogToStorage(cards);
  }, [cards]);

  useEffect(() => {
    const refresh = () => setCards(loadCatalogFromStorage());
    window.addEventListener('teomor-catalog-updated', refresh);
    return () => window.removeEventListener('teomor-catalog-updated', refresh);
  }, []);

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
    setEditBuild(null);
  };

  const deleteBuild = (id: string) => {
    setCards((cs) => cs.filter((c) => c.id !== id));
    if (editBuild?.id === id) setEditBuild(null);
  };

  return (
    <div className="cards-view">
      <div className="ctor-header-stats muted">
        Части из древа: <b>{treeCards.length}</b> · Справочник:{' '}
        <b>{library.length}</b> · Сохранённые приёмы: <b>{builds.length}</b>
      </div>

      <CardConstructor
        library={library}
        treeCards={treeCards}
        onSave={saveBuild}
        editCard={editBuild}
        onCancelEdit={() => setEditBuild(null)}
      />

      {builds.length > 0 && (
        <div className="tree-cards">
          <h3 className="tree-cards-title">Сохранённые приёмы</h3>
          <p className="muted ctor-saved-hint">
            Нажми на карту, чтобы отредактировать состав или описание.
          </p>
          <div className="cards-grid ctor-saved-grid">
            {builds.map((c) => (
              <div key={c.id} className="ctor-saved-item">
                <CardPreview
                  card={c}
                  selected={editBuild?.id === c.id}
                  onClick={() => setEditBuild(c)}
                />
                <button
                  type="button"
                  className="btn btn-mini2 ctor-delete"
                  onClick={() => deleteBuild(c.id)}
                >
                  Удалить
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
