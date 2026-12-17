/** Каталог частей конструктора из канона (квель / аспект / сигил / инструмент). */

import { ASPECT_COST, ASPECTS, aspectDescription } from './aspectData';
import type { GameCard } from './cardsData';
import {
  fatigueMaxForKvel,
  findCatalogKvel,
  listCatalogKvels,
  zoneLabel,
  type GiftZone,
} from './kvelData';
import { isKvelNodeId } from './ranks';
import {
  SIGIL_CATEGORIES,
  describeSigil,
  findSigilById,
  formatSigilCost,
} from './sigilData';
import type { SkillTreeData, SkillTreeState } from './types';

const PATH_RU = {
  general: 'общий',
  combat: 'бой',
  strategic: 'стратегия',
} as const;

function kvelProfession(zone: GiftZone, path: keyof typeof PATH_RU): string {
  return `${zoneLabel(zone)} · ${PATH_RU[path]}`;
}

/** Алхимические инструменты (0 усталости). */
export const ALCHEMY_INSTRUMENTS: GameCard[] = [
  {
    id: 'ins_alchemy_tools',
    category: 'instrument',
    name: 'Алхимические инструменты',
    cost: 0,
    profession: 'алхимия',
    description:
      'Полный набор алхимика: ступка, реторты, горелка, мерные флаконы. Носитель приёмов с аспектами кислоты/яда/крови; фокус ремесла = 0 уст.',
  },
  {
    id: 'ins_alchemy_kit',
    category: 'instrument',
    name: 'Алхимический набор',
    cost: 0,
    profession: 'алхимия',
    description:
      'Походный набор в кейсе. Позволяет готовить смеси и выпускать приёмы алхимии без лаборатории; тип действия — действие.',
  },
  {
    id: 'ins_alembic',
    category: 'instrument',
    name: 'Перегонный куб',
    cost: 0,
    profession: 'алхимия',
    description:
      'Стационарный/разборный аламбик. Усиливает длительные смеси и зачарование веществ; удобен с сигилами длительности.',
  },
  {
    id: 'ins_mortar',
    category: 'instrument',
    name: 'Ступка и пестик',
    cost: 0,
    profession: 'алхимия',
    description:
      'Измельчение реагентов. Ближний носитель: касание / присыпка; хорошо стыкуется с asp_acid, asp_bone, asp_blood.',
  },
  {
    id: 'ins_phials',
    category: 'instrument',
    name: 'Флаконы и реторты',
    cost: 0,
    profession: 'алхимия',
    range: '6 клеток',
    description:
      'Метательные и разбиваемые сосуды. Дальняя доставка смесей (как выстрел/конус через сигилы формы).',
  },
];

function buildKvelCards(): GameCard[] {
  return listCatalogKvels().map(({ id, zone, path, def }) => {
    const rank = 1;
    const fatigueMax = fatigueMaxForKvel(def, rank);
    const rankHint = def.ranks.length
      ? ` Пассивы: ${def.ranks.map((r) => `р${r.rank}`).join(', ')}.`
      : '';
    return {
      id,
      category: 'kvel' as const,
      name: def.name,
      cost: 0,
      rank,
      fatigueMax,
      profession: kvelProfession(zone, path),
      description: `${def.purpose} Лимит: ${def.limit ?? 'стандарт'}.${rankHint}`,
      mechanicalNote: def.limit,
    };
  });
}

function buildAspectCards(): GameCard[] {
  return ASPECTS.map((a) => ({
    id: a.id,
    category: 'aspect' as const,
    name: a.name.startsWith('Аспект') ? a.name : `Аспект ${a.name}`,
    cost: ASPECT_COST,
    states: a.woundType,
    description: aspectDescription(a),
    profession: a.family,
  }));
}

function buildShelfSigilCards(): GameCard[] {
  const out: GameCard[] = [];
  for (const cat of SIGIL_CATEGORIES) {
    for (const s of cat.sigils) {
      const numeric = typeof s.cost === 'number' ? s.cost : 0;
      const costLabel = formatSigilCost(s.cost);
      out.push({
        id: s.id,
        category: 'sigil',
        name: s.name,
        cost: numeric,
        profession: cat.label,
        description:
          typeof s.cost === 'string'
            ? `Цена: ${costLabel}. ${s.effect}`
            : s.effect,
        mechanicalNote: `Полка: ${cat.label}`,
      });
    }
  }
  return out;
}

function buildUniqueSigilCards(): GameCard[] {
  const out: GameCard[] = [];
  for (const { id: kvelId, def, zone, path } of listCatalogKvels()) {
    def.uniqueSigils.forEach((u, i) => {
      out.push({
        id: `usig_${kvelId}_${i + 1}`,
        category: 'sigil',
        name: u.name,
        cost: u.cost ?? 0,
        rank: u.rank,
        profession: def.name,
        description: `Уник «${def.name}» р${u.rank}. ${u.text}`,
        mechanicalNote: `${kvelProfession(zone, path)} · ${def.name}`,
      });
    });
  }
  return out;
}

/** Полный справочник частей для конструктора (без старого плейтеста). */
export function buildCanonPartCards(): GameCard[] {
  return [
    ...buildKvelCards(),
    ...buildAspectCards(),
    ...buildShelfSigilCards(),
    ...buildUniqueSigilCards(),
    ...ALCHEMY_INSTRUMENTS,
  ];
}

/** Части из открытого древа: квели по рангу узла + выбранные уники + полки. */
export function buildTreePartCards(
  state: SkillTreeState,
  treeData: SkillTreeData,
): GameCard[] {
  const out: GameCard[] = [];
  const seen = new Set<string>();
  const add = (c: GameCard) => {
    if (seen.has(c.id)) return;
    seen.add(c.id);
    out.push(c);
  };

  for (const id of state.allocatedNodes) {
    const node = treeData.nodes.find((n) => n.id === id);
    if (!node) continue;

    if (isKvelNodeId(id) || node.kvelDetail) {
      const rank = Math.max(1, state.nodeLevels[id] ?? node.level ?? 1);
      const entry = findCatalogKvel(id) ?? findCatalogKvel(node.label);
      const def = entry?.def;
      const fatigueMax = def ? fatigueMaxForKvel(def, rank) : 2;
      add({
        id: entry?.id ?? `tk_${id}`,
        category: 'kvel',
        name: def?.name ?? node.label,
        cost: 0,
        rank,
        fatigueMax,
        profession: node.zone,
        description:
          def?.purpose ??
          node.kvelDetail?.purpose ??
          node.description ??
          'Квель из древа.',
        mechanicalNote: def?.limit ?? node.kvelDetail?.limit,
      });

      const picks = state.nodeChoices[id] ?? [];
      for (const choice of node.choices ?? []) {
        if (!choice.id.startsWith('uniq_')) continue;
        for (const optId of picks) {
          const opt = choice.options.find((o) => o.id === optId);
          if (!opt) continue;
          const uniq = def?.uniqueSigils.find((u) => opt.label.includes(u.name));
          add({
            id: `ts_${opt.id}`,
            category: 'sigil',
            name: uniq?.name ?? opt.label.replace(/^р\d+\s*·\s*/, ''),
            cost: uniq?.cost ?? 1,
            rank: uniq?.rank ?? opt.minRank,
            profession: def?.name ?? node.label,
            description: opt.desc ?? uniq?.text ?? 'Уникальный сигил квеля.',
          });
        }
      }
    }

    const picks = state.nodeChoices[id] ?? [];
    for (const choice of node.choices ?? []) {
      if (!choice.id.startsWith('pick_') && !choice.id.includes('sigcat')) continue;
      for (const optId of picks) {
        const opt = choice.options.find((o) => o.id === optId);
        if (!opt) continue;
        const shelf = findSigilById(opt.id);
        const numeric =
          typeof shelf?.sigil.cost === 'number' ? shelf.sigil.cost : 1;
        add({
          id: opt.id.startsWith('sig_') ? opt.id : `ts_${opt.id}`,
          category: 'sigil',
          name: shelf?.sigil.name ?? opt.label,
          cost: numeric,
          description:
            opt.desc?.trim() ||
            (shelf ? describeSigil(shelf.sigil) : '') ||
            'Сигил с полки (из древа).',
          profession: shelf?.category.label ?? node.label,
          mechanicalNote: shelf
            ? `Полка: ${shelf.category.label}`
            : undefined,
        });
      }
    }
  }

  return out;
}
