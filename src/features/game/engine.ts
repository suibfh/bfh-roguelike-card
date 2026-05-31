import { BfhSphereAsset, BfhUnitAsset, shuffle } from "./assets";
import { makeUnitCards, rewardPoolWithUnits, starterDeck } from "./cards";
import { makeRelicFromSphere } from "./relics";
import { RewardEvent, Card, Enemy, EnemyStatusName, GameState, Relic } from "./types";

const handSize = 5;

function hasRelic(state: GameState, type: Relic["effect"]["type"]): Relic | undefined {
  return state.relics.find((relic) => relic.effect.type === type);
}

function getMaxEnergyForCombatTurn(turn: number, floor: number): number {
  const isBossFloor = floor >= 5;
  if (isBossFloor) return Math.min(5, turn >= 2 ? 4 : 3);
  return turn >= 2 ? 4 : 3;
}

function applyEnergyRelics(baseEnergy: number, turn: number, state: Pick<GameState, "relics" | "playerHp" | "playerMaxHp">): number {
  let energy = baseEnergy;
  const firstTurnEnergy = state.relics.find((relic) => relic.effect.type === "firstTurnEnergy" || relic.effect.type === "artifactOverdrive");
  if (turn === 0 && firstTurnEnergy) energy += firstTurnEnergy.effect.value;
  const lowHpEnergy = state.relics.find((relic) => relic.effect.type === "lowHpEnergy");
  if (lowHpEnergy && state.playerHp <= Math.floor(state.playerMaxHp / 2)) energy += lowHpEnergy.effect.value;
  return energy;
}

function makeEnemy(floor: number, event?: RewardEvent): Enemy {
  const category = event?.category;

  if (floor === 3) {
    const base: Enemy = {
      name: "エリート甲殻兵",
      maxHp: 76,
      hp: 76,
      block: 0,
      turn: 0,
      statuses: [],
      isElite: true,
      strength: 0,
      statusResistance: 1,
      traits: [{ label: "エリート耐性", description: "状態異常の持続値が1減る。" }],
      intents: [
        { type: "block", label: "硬化", value: 16 },
        { type: "bigAttack", label: "大振り", value: 23 },
        { type: "buff", label: "鼓舞", value: 3 },
        { type: "attack", label: "攻撃", value: 14 }
      ]
    };
    return applyEventThemeToEnemy(base, category, floor);
  }

  if (floor >= 5) {
    const boss: Enemy = {
      name: "ボス魔神",
      maxHp: 104,
      hp: 104,
      block: 0,
      turn: 0,
      statuses: [],
      isElite: true,
      strength: 0,
      statusResistance: 1,
      traits: [{ label: "エリート耐性", description: "状態異常の持続値が1減る。" }],
      intents: [
        { type: "status", label: "呪圧", value: 30 },
        { type: "bigAttack", label: "ブレイブバースト", value: 28 },
        { type: "block", label: "結界", value: 18 },
        { type: "multiAttack", label: "連撃", value: 18 }
      ]
    };
    return applyEventThemeToEnemy(boss, category, floor);
  }

  const hp = 34 + floor * 8;
  const normal: Enemy = {
    name: floor % 2 === 0 ? "甲殻兵" : "魔獣",
    maxHp: hp,
    hp,
    block: 0,
    turn: 0,
    statuses: [],
    strength: 0,
    statusResistance: 0,
    traits: [],
    intents: floor % 2 === 0
      ? [
          { type: "block", label: "防御", value: 8 + floor },
          { type: "attack", label: "攻撃", value: 7 + floor },
          { type: "bigAttack", label: "強攻撃", value: 13 + floor * 2 }
        ]
      : [
          { type: "attack", label: "攻撃", value: 7 + floor },
          { type: "bigAttack", label: "強攻撃", value: 13 + floor * 2 },
          { type: "block", label: "防御", value: 8 + floor }
        ]
  };
  return applyEventThemeToEnemy(normal, category, floor);
}

function applyEventThemeToEnemy(enemy: Enemy, category: RewardEvent["category"] | undefined, floor: number): Enemy {
  if (!category) return enemy;

  const keepHp = (name: string, traits: Enemy["traits"], intents: Enemy["intents"], extras: Partial<Enemy> = {}): Enemy => ({
    ...enemy,
    ...extras,
    name,
    traits: [...(enemy.traits ?? []), ...(traits ?? [])],
    intents
  });

  if (category === "armory") {
    return keepHp(
      floor >= 5 ? "武具庫の覇者" : "武具庫の破壊者",
      [{ label: "武具庫", description: "攻撃行動が多い。怪我や呪いで被ダメージを抑えやすい。" }],
      [
        { type: "attack", label: "攻撃", value: 9 + floor },
        { type: "multiAttack", label: "連撃", value: 11 + floor * 2 },
        { type: "bigAttack", label: floor >= 5 ? "ブレイブバースト" : "大振り", value: 15 + floor * 3 }
      ]
    );
  }

  if (category === "altar") {
    return keepHp(
      floor >= 5 ? "瘴気の大司祭" : "瘴気の司祭",
      [{ label: "瘴気", description: "呪圧と防御を使う。病気・弱体・呪いで行動を崩しやすい。" }],
      [
        { type: "status", label: "呪圧", value: 30 },
        { type: "block", label: "硬化", value: 9 + floor * 2 },
        { type: "attack", label: "攻撃", value: 7 + floor * 2 }
      ],
      { statusResistance: Math.max(enemy.statusResistance ?? 0, floor >= 3 ? 1 : 0) }
    );
  }

  if (category === "vault") {
    return keepHp(
      floor >= 5 ? "封印庫の番人" : "封印庫の守衛",
      [{ label: "封印庫", description: "硬い防御と特殊行動を使う。弱体と呪いが特に有効。" }],
      [
        { type: "block", label: floor >= 4 ? "結界" : "硬化", value: 12 + floor * 2 },
        { type: "status", label: "呪圧", value: 30 },
        { type: "bigAttack", label: "大振り", value: 12 + floor * 2 }
      ],
      { statusResistance: Math.max(enemy.statusResistance ?? 0, 1) }
    );
  }

  if (category === "deepCorridor") {
    return keepHp(
      floor >= 5 ? "深層の追跡者" : "深層の影",
      [{ label: "深層回廊", description: "行動パターンが読みづらい。敵の次行動を見て状態異常を使い分ける。" }],
      [
        { type: "multiAttack", label: "連撃", value: 10 + floor * 2 },
        { type: "block", label: "硬化", value: 8 + floor * 2 },
        { type: "buff", label: "鼓舞", value: 2 },
        { type: "bigAttack", label: floor >= 5 ? "ブレイブバースト" : "大振り", value: 14 + floor * 2 }
      ],
      { statusResistance: Math.max(enemy.statusResistance ?? 0, floor >= 3 ? 1 : 0) }
    );
  }

  return keepHp(
    floor >= 5 ? "静域の守護者" : "静域の魔獣",
    [{ label: "休息地", description: "突出した弱点は少ない。今のデッキで安定して戦えるかを試される。" }],
    [
      { type: "attack", label: "攻撃", value: 7 + floor },
      { type: "block", label: "防御", value: 8 + floor },
      { type: "bigAttack", label: "大振り", value: 12 + floor * 2 }
    ]
  );
}

function currentIntent(enemy: Enemy) {
  return enemy.intents[enemy.turn % enemy.intents.length];
}

function drawCards(state: GameState, count: number): GameState {
  let drawPile = [...state.drawPile];
  let discardPile = [...state.discardPile];
  const hand = [...state.hand];

  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      drawPile = shuffle(discardPile);
      discardPile = [];
    }
    const card = drawPile.shift();
    if (card) hand.push(card);
  }

  return { ...state, drawPile, discardPile, hand };
}

function getEnemyStatus(enemy: Enemy, name: EnemyStatusName): number {
  return enemy.statuses.find((status) => status.name === name)?.value ?? 0;
}

function addEnemyStatus(enemy: Enemy, name: EnemyStatusName, value: number): Enemy {
  const adjustedValue = Math.max(1, value - (enemy.statusResistance ?? 0));
  const existing = enemy.statuses.find((status) => status.name === name);
  const statuses = existing
    ? enemy.statuses.map((status) => (status.name === name ? { ...status, value: Math.max(status.value, adjustedValue) } : status))
    : [...enemy.statuses, { name, value: adjustedValue }];
  return { ...enemy, statuses };
}

function tickEnemyStatuses(enemy: Enemy): Enemy {
  const statuses = enemy.statuses
    .map((status) => ({ ...status, value: status.value - 1 }))
    .filter((status) => status.value > 0);
  return { ...enemy, statuses };
}

function makeInitialState(selectedUnits: BfhUnitAsset[], selectedSpheres: BfhSphereAsset[], availableSpheres: BfhSphereAsset[]): GameState {
  const unitCards = makeUnitCards(selectedUnits);
  const deck = starterDeck(unitCards);
  const relics = selectedSpheres.map(makeRelicFromSphere);
  const baseEnergy = getMaxEnergyForCombatTurn(0, 1);
  const startBlockRelic = relics.find((relic) => relic.effect.type === "startBlock" || relic.effect.type === "artifactOverdrive");
  const initialLike = { relics, playerHp: 60, playerMaxHp: 60 };
  return {
    runId: crypto.randomUUID(),
    floor: 1,
    playerMaxHp: 60,
    playerHp: 60,
    playerBlock: startBlockRelic ? startBlockRelic.effect.type === "artifactOverdrive" ? 3 : startBlockRelic.effect.value : 0,
    energy: applyEnergyRelics(baseEnergy, 0, initialLike),
    maxEnergy: applyEnergyRelics(baseEnergy, 0, initialLike),
    deck,
    drawPile: shuffle(deck),
    discardPile: [],
    hand: [],
    exhaustPile: [],
    enemy: makeEnemy(1),
    nextAttackBonus: 0,
    blockedThisTurn: false,
    skillCardsPlayedThisCombat: 0,
    cardsPlayedThisTurn: 0,
    selectedUnits,
    selectedSpheres,
    availableSpheres,
    relics,
    status: "playing",
    rewardChoices: [],
    rewardEvent: undefined,
    playerStatuses: [],
    playerCardEffectPenalty: 1,
    playerCardEffectPenaltyTurns: 0,
    log: [
      selectedSpheres.length > 0 ? `${selectedSpheres[0].displayName}をレリックとして装備。${relics[0].description}` : "スフィアなしで開始。",
      "敵の次行動を見て、状態異常カードで攻撃・防御・特殊行動を崩す。"
    ]
  };
}

export function newRun(selectedUnits: BfhUnitAsset[] = [], availableSpheres: BfhSphereAsset[] = [], selectedSpheres: BfhSphereAsset[] = []): GameState {
  const initial = makeInitialState(selectedUnits, selectedSpheres, availableSpheres);
  return drawCards(initial, handSize);
}

export function playCard(state: GameState, cardId: string): GameState {
  if (state.status !== "playing") return state;
  const card = state.hand.find((c) => c.id === cardId);
  if (!card || card.cost > state.energy) return state;

  let enemy = { ...state.enemy, statuses: [...state.enemy.statuses] };
  let playerBlock = state.playerBlock;
  let nextAttackBonus = state.nextAttackBonus;
  let blockedThisTurn = state.blockedThisTurn;
  let skillCardsPlayedThisCombat = state.skillCardsPlayedThisCombat;
  let cardsPlayedThisTurn = state.cardsPlayedThisTurn + 1;
  const log = [...state.log];
  const effectMultiplier = (state.playerCardEffectPenaltyTurns ?? 0) > 0 ? (state.playerCardEffectPenalty ?? 1) : 1;

  const conditionalBonus = card.bonusIfBlockedThisTurn && blockedThisTurn ? card.bonusIfBlockedThisTurn : 0;
  const skillBonus = card.bonusPerSkillPlayed ? card.bonusPerSkillPlayed * skillCardsPlayedThisCombat : 0;

  if (card.damage) {
    let rawDamage = Math.max(1, Math.floor((card.damage + nextAttackBonus + conditionalBonus + skillBonus) * effectMultiplier));
    const twoCostDamage = hasRelic(state, "twoCostDamage");
    if (twoCostDamage && card.cost >= 2) rawDamage += twoCostDamage.effect.value;
    const statusDamageBonus = hasRelic(state, "statusDamageBonus");
    if (statusDamageBonus && card.kind === "status") rawDamage += statusDamageBonus.effect.value;
    const blocked = Math.min(enemy.block, rawDamage);
    const damage = rawDamage - blocked;
    enemy.block -= blocked;
    enemy.hp = Math.max(0, enemy.hp - damage);
    log.unshift(`${card.name}: ${rawDamage}ダメージ。敵HP ${enemy.hp}/${enemy.maxHp}。`);
    nextAttackBonus = 0;
  }

  if (card.block) {
    const cursePressureActive = (state.playerStatuses ?? []).some((status) => status.name === "cursePressure" && status.turns > 0);
    const baseBlock = Math.max(1, Math.floor(card.block * effectMultiplier));
    const gainedBlock = cursePressureActive ? Math.max(1, baseBlock - 5) : baseBlock;
    playerBlock += gainedBlock;
    blockedThisTurn = true;
    const pressureNote = cursePressureActive ? `（呪圧: ${baseBlock}→${gainedBlock}）` : "";
    log.unshift(`${card.name}: ${gainedBlock}ブロック${pressureNote}。合計 ${playerBlock}。`);
  }

  if (card.nextAttackBonus) {
    const gainedBonus = Math.max(1, Math.floor(card.nextAttackBonus * effectMultiplier));
    nextAttackBonus += gainedBonus;
    log.unshift(`${card.name}: 次の攻撃ダメージ+${gainedBonus}。`);
  }

  if (card.applyStatus) {
    const isEnemySick = getEnemyStatus(enemy, "sickness") > 0;
    const isBoss = state.floor >= 5;
    if (card.applyStatus.name === "paralysis") {
      const successRate = isBoss ? 0.5 : isEnemySick ? 1 : 0.5;
      if (Math.random() >= successRate) {
        log.unshift(`${card.name}: 麻痺付与に失敗。通常50%。病気中は100%、ボスは50%。`);
      } else {
        const before = getEnemyStatus(enemy, card.applyStatus.name);
        enemy = addEnemyStatus(enemy, card.applyStatus.name, card.applyStatus.value);
        const after = getEnemyStatus(enemy, card.applyStatus.name);
        log.unshift(`${card.name}: 麻痺${after}を付与（成功率${Math.round(successRate * 100)}%）。`);
        if (before === 0 && after > 0 && enemy.isElite) log.unshift("エリート耐性: 状態異常の持続が1短くなった。");
      }
    } else {
      let statusValue = card.applyStatus.value;
      if (isEnemySick && card.applyStatus.name === "curse") statusValue += 1;
      const before = getEnemyStatus(enemy, card.applyStatus.name);
      enemy = addEnemyStatus(enemy, card.applyStatus.name, statusValue);
      const after = getEnemyStatus(enemy, card.applyStatus.name);
      const label = card.applyStatus.name === "poison" ? "毒" : card.applyStatus.name === "injury" ? "怪我" : card.applyStatus.name === "weakness" ? "弱体" : card.applyStatus.name === "sickness" ? "病気" : card.applyStatus.name === "paralysis" ? "麻痺" : card.applyStatus.name === "curse" ? "呪い" : card.applyStatus.name;
      const sickNote = isEnemySick && card.applyStatus.name === "curse" ? "（病気中のため+1ターン）" : "";
      log.unshift(`${card.name}: ${label}${after}を付与${sickNote}${enemy.statusResistance ? `（エリート耐性で${statusValue}→${after}）` : ""}。`);
      if (before === 0 && after > 0 && enemy.isElite) log.unshift("エリート耐性: 状態異常の持続が1短くなった。");
    }
  }

  if (card.kind === "skill") skillCardsPlayedThisCombat += 1;

  let nextState: GameState = {
    ...state,
    energy: state.energy - card.cost,
    enemy,
    playerBlock,
    nextAttackBonus,
    blockedThisTurn,
    skillCardsPlayedThisCombat,
    cardsPlayedThisTurn,
    hand: state.hand.filter((c) => c.id !== cardId),
    discardPile: [...state.discardPile, card],
    log
  };

  if (card.draw) nextState = drawCards(nextState, card.draw);
  const thirdCardEnergy = hasRelic(nextState, "thirdCardEnergy") ?? hasRelic(nextState, "drawEveryThreeCards");
  if (thirdCardEnergy && nextState.cardsPlayedThisTurn > 0 && nextState.cardsPlayedThisTurn % 3 === 0) {
    nextState = {
      ...nextState,
      energy: nextState.energy + thirdCardEnergy.effect.value,
      log: [`${thirdCardEnergy.name}: 3枚目のカード使用後、エネルギー+${thirdCardEnergy.effect.value}。`, ...nextState.log]
    };
  }

  if (nextState.enemy.hp <= 0) return completeCombat(nextState);
  return nextState;
}

export function endTurn(state: GameState): GameState {
  if (state.status !== "playing") return state;
  let intent = currentIntent(state.enemy);
  let playerHp = state.playerHp;
  let playerBlock = state.playerBlock;
  let enemy = { ...state.enemy, block: 0, statuses: [...state.enemy.statuses] };
  const log = [...state.log];
  let nextPenalty = state.playerCardEffectPenalty ?? 1;
  let nextPenaltyTurns = Math.max(0, (state.playerCardEffectPenaltyTurns ?? 0) - 1);

  const poison = getEnemyStatus(enemy, "poison");
  if (poison > 0) {
    const sicknessBonus = getEnemyStatus(enemy, "sickness") > 0 ? 1 : 0;
    const poisonDamage = poison + sicknessBonus;
    enemy.hp = Math.max(0, enemy.hp - poisonDamage);
    log.unshift(`毒: 敵に${poisonDamage}ダメージ。敵HP ${enemy.hp}/${enemy.maxHp}。`);
  }

  if (enemy.hp <= 0) return completeCombat({ ...state, enemy, log });

  const paralysis = getEnemyStatus(enemy, "paralysis");
  if (paralysis > 0) {
    log.unshift("麻痺: 敵の行動を止めた。");
  } else {
    const curse = getEnemyStatus(enemy, "curse");
    if (curse > 0 && (intent.type === "bigAttack" || intent.type === "buff" || intent.type === "status")) {
      log.unshift(`呪い: 敵の${intent.label}を弱攻撃に変えた。`);
      intent = { type: "attack", label: "弱攻撃", value: Math.max(1, Math.floor(intent.value * 0.45)) };
    }

    if (intent.type === "attack" || intent.type === "bigAttack" || intent.type === "multiAttack") {
      const injury = getEnemyStatus(enemy, "injury");
      const strength = enemy.strength ?? 0;
      const sickness = getEnemyStatus(enemy, "sickness");
      const injuryMultiplier = injury > 0 ? (sickness > 0 ? 0.55 : 0.7) : 1;
      const attackValue = Math.max(1, Math.floor(Math.max(1, intent.value) * injuryMultiplier) + Math.max(0, strength));

      if (intent.type === "multiAttack") {
        const baseHits = 3;
        const hitReduction = Math.min(2, Math.floor(playerBlock / 10));
        const hits = Math.max(1, baseHits - hitReduction);
        const perHit = Math.max(1, Math.ceil(attackValue / baseHits));
        let totalDamage = 0;
        let totalBlocked = 0;
        for (let i = 0; i < hits; i++) {
          const blocked = Math.min(playerBlock, perHit);
          const damage = perHit - blocked;
          playerBlock -= blocked;
          totalBlocked += blocked;
          totalDamage += damage;
        }
        playerHp = Math.max(0, playerHp - totalDamage);
        const barrierNote = hitReduction > 0 ? `結界: ${baseHits}hit→${hits}hit。` : "";
        log.unshift(`敵の${intent.label}: ${perHit}×${hits}。${barrierNote}防御${totalBlocked}、被ダメージ${totalDamage}。`);
      } else {
        const blocked = Math.min(playerBlock, attackValue);
        const damage = attackValue - blocked;
        playerBlock -= blocked;
        playerHp = Math.max(0, playerHp - damage);
        log.unshift(`敵の${intent.label}: ${attackValue}ダメージ。被ダメージ ${damage}。`);
      }
    }

    if (intent.type === "block") {
      const weakness = getEnemyStatus(enemy, "weakness");
      const sickness = getEnemyStatus(enemy, "sickness");
      let blockValue = Math.max(1, intent.value);
      if (weakness > 0) blockValue = sickness > 0 ? Math.floor(blockValue * 0.25) : Math.floor(blockValue / 2);
      if (weakness <= 0 && sickness > 0) blockValue = Math.max(1, blockValue - 2);
      blockValue = Math.max(1, blockValue);
      enemy.block += blockValue;
      log.unshift(`敵の${intent.label}: 敵が${blockValue}ブロックを得た。`);
    }

    if (intent.type === "buff") {
      enemy.strength = (enemy.strength ?? 0) + intent.value;
      log.unshift(`敵の${intent.label}: 攻撃力が+${intent.value}された。`);
    }

    if (intent.type === "status") {
      nextPenalty = 0.7;
      nextPenaltyTurns = 1;
      log.unshift(`敵の${intent.label}: 次のプレイヤーターン中、カードのダメージ・ブロック・次攻撃強化が70%。カードで得るブロックはさらに-5。`);
    }
  }

  enemy = tickEnemyStatuses(enemy);

  if (playerHp <= 0) {
    return { ...state, playerHp, playerBlock: 0, enemy, hand: [], status: "lost", log: ["敗北。", ...log] };
  }

  const nextEnemyTurn = enemy.turn + 1;
  const baseEnergy = getMaxEnergyForCombatTurn(nextEnemyTurn, state.floor);
  const nextMaxEnergy = applyEnergyRelics(baseEnergy, nextEnemyTurn, { ...state, playerHp });
  const ended: GameState = {
    ...state,
    playerHp,
    playerBlock: 0,
    energy: nextMaxEnergy,
    maxEnergy: nextMaxEnergy,
    enemy: { ...enemy, turn: nextEnemyTurn },
    playerStatuses: nextPenaltyTurns > 0 ? [{ name: "cursePressure", value: 30, turns: nextPenaltyTurns }] : [],
    nextAttackBonus: 0,
    blockedThisTurn: false,
    cardsPlayedThisTurn: 0,
    discardPile: [...state.discardPile, ...state.hand],
    hand: [],
    playerCardEffectPenalty: nextPenalty,
    playerCardEffectPenaltyTurns: nextPenaltyTurns,
    log
  };
  return drawCards(ended, handSize);
}

function makeRewardEvent(state: GameState): RewardEvent {
  const floor = state.floor;
  const patterns: RewardEvent[] = [
    {
      category: "armory",
      title: "古びた武具庫",
      description: "崩れかけた棚に、まだ力を失っていない戦技の記憶が眠っている。",
      nextEnemyHint: "次は攻撃行動の多い敵が現れやすい。怪我や呪いが有効。"
    },
    {
      category: "altar",
      title: "瘴気の祭壇",
      description: "黒い霧が渦を巻く。危うい力ほど、深い階層では頼りになる。",
      nextEnemyHint: "次は呪圧や硬化を使う敵が現れやすい。病気・弱体・呪いが有効。"
    },
    {
      category: "vault",
      title: "封印庫",
      description: "封印の隙間からカードの気配が漏れている。選ぶ力が、この先の戦い方を変える。",
      nextEnemyHint: "次は硬い防御と特殊行動を使う敵が現れやすい。弱体と呪いが有効。"
    },
    {
      category: "sanctuary",
      title: "小さな休息地",
      description: "静かな灯りが足元を照らす。不要な一枚を手放すなら、今がいい。",
      nextEnemyHint: "次は標準的な敵が現れやすい。デッキ全体の安定性が試される。"
    },
    {
      category: "deepCorridor",
      title: "深層回廊",
      description: `第${floor}階層の奥で、次の試練へ続く扉が開いた。`,
      nextEnemyHint: "次は複数行動を使い分ける敵が現れやすい。敵の次行動を見て対策する。"
    }
  ];
  return patterns[Math.abs((state.runId.length + floor + state.enemy.name.length) % patterns.length)];
}

function completeCombat(state: GameState): GameState {
  const rewards = shuffle(rewardPoolWithUnits(state.selectedUnits)).slice(0, 3);
  return {
    ...state,
    status: "reward",
    rewardChoices: rewards,
    rewardEvent: makeRewardEvent(state),
    hand: [],
    log: [`${state.enemy.name}を倒した。新たな選択肢が現れた。`, ...state.log]
  };
}

function goNextFloor(state: GameState, deck: Card[], logHead: string): GameState {
  const floor = state.floor + 1;
  if (floor > 5) {
    return { ...state, deck, status: "won", log: ["ダンジョン踏破。", logHead, ...state.log] };
  }
  const enemy = makeEnemy(floor, state.rewardEvent);
  const baseEnergy = getMaxEnergyForCombatTurn(0, floor);
  const startBlockRelic = state.relics.find((relic) => relic.effect.type === "startBlock" || relic.effect.type === "artifactOverdrive");
  const startBlock = startBlockRelic ? startBlockRelic.effect.type === "artifactOverdrive" ? 3 : startBlockRelic.effect.value : 0;
  const nextEnergy = applyEnergyRelics(baseEnergy, 0, state);
  const next: GameState = {
    ...state,
    floor,
    deck,
    enemy,
    playerBlock: startBlock,
    energy: nextEnergy,
    maxEnergy: nextEnergy,
    nextAttackBonus: 0,
    blockedThisTurn: false,
    skillCardsPlayedThisCombat: 0,
    cardsPlayedThisTurn: 0,
    drawPile: shuffle(deck),
    discardPile: [],
    hand: [],
    rewardChoices: [],
    rewardEvent: undefined,
    playerStatuses: [],
    playerCardEffectPenalty: 1,
    playerCardEffectPenaltyTurns: 0,
    status: "playing",
    log: [`${logHead} 第${floor}階層へ。${state.rewardEvent?.nextEnemyHint ? ` ${state.rewardEvent.nextEnemyHint}` : ""}`, ...state.log]
  };
  return drawCards(next, handSize);
}

export function chooseReward(state: GameState, rewardId: string): GameState {
  if (state.status !== "reward") return state;
  const reward = state.rewardChoices.find((c) => c.id === rewardId);
  const deck = reward ? [...state.deck, reward] : state.deck;
  return goNextFloor(state, deck, `${reward?.name ?? "報酬なし"}を獲得。`);
}

export function removeCardReward(state: GameState, cardId: string): GameState {
  if (state.status !== "reward") return state;
  const target = state.deck.find((card) => card.id === cardId);
  const deck = state.deck.filter((card) => card.id !== cardId);
  return goNextFloor(state, deck.length > 0 ? deck : state.deck, `${target?.name ?? "カード"}を削除。`);
}

export function getCurrentIntent(state: GameState) {
  return currentIntent(state.enemy);
}
