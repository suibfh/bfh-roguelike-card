import { EnemyIntent, EnemyStatusName, Relic } from "./types";

export type HelpEntry = {
  term: string;
  category: "状態異常" | "敵行動" | "敵効果" | "ルール";
  short: string;
  detail: string;
};

export const statusHelpEntries: HelpEntry[] = [
  {
    term: "毒 / 猛毒",
    category: "状態異常",
    short: "敵ターン終了時に毒値ぶんダメージ。毎ターン1減少。病気中は猛毒になり、毒ダメージ+1。",
    detail: "例: 毒3なら敵ターン終了時に3ダメージ。その後、毒2になる。敵が病気なら猛毒として4ダメージ。"
  },
  {
    term: "怪我 / 骨折",
    category: "状態異常",
    short: "敵の攻撃ダメージを30%減らす。病気中は骨折になり、45%減らす。毎ターン1減少。",
    detail: "例: 敵の攻撃が20なら、怪我中は14ダメージ、病気+怪我なら骨折として11ダメージになる。"
  },
  {
    term: "弱体 / 衰弱",
    category: "状態異常",
    short: "敵のブロック獲得量を50%にする。病気中は衰弱になり、25%にする。毎ターン1減少。",
    detail: "例: 敵が16ブロックを得る行動なら、弱体中は8ブロック、病気+弱体なら衰弱として4ブロックになる。"
  },
  {
    term: "病気 / 病魔",
    category: "状態異常",
    short: "単体では敵のブロック獲得量-2。他の状態異常を強化する起点。",
    detail: "毒は猛毒、怪我は骨折、弱体は衰弱、呪いは呪怨として強化される。麻痺は通常50%、病気中なら100%。ボスへの麻痺は病気中でも50%。"
  },
  {
    term: "麻痺",
    category: "状態異常",
    short: "敵の次の行動を1回止める。通常50%、病気中なら100%。ボスは病気中でも50%。",
    detail: "成功すると敵の攻撃、防御、強化、特殊行動を1回スキップできる。"
  },
  {
    term: "呪い / 呪怨",
    category: "状態異常",
    short: "敵の強攻撃・強化・呪圧を約45%の弱攻撃へ変える。病気中に付与すると呪怨になり+1ターン。",
    detail: "例: ブレイブバースト28は、呪い中なら12ダメージ前後の弱攻撃になる。病気中に付与すると持続が1増える。"
  }
];

export const enemyHelpEntries: HelpEntry[] = [
  {
    term: "攻撃",
    category: "敵行動",
    short: "表示値ぶん攻撃する。怪我中は30%減少。病気+怪我なら45%減少。",
    detail: "例: 攻撃14なら14ダメージ。怪我中なら9ダメージ。病気+怪我なら7ダメージ。敵の攻撃力上昇がある場合は加算される。"
  },
  {
    term: "連撃",
    category: "敵行動",
    short: "小ダメージを3回に分けて攻撃する。ブロック10ごとに結界としてhit数を1減らす（最大2）。",
    detail: "例: 連撃18は6×3。ブロック10以上なら6×2、20以上なら6×1になる。怪我中は合計値が30%減少、病気+怪我なら45%減少。"
  },
  {
    term: "強攻撃 / 大振り / ブレイブバースト",
    category: "敵行動",
    short: "表示値ぶん大きい攻撃をする。怪我中は30%減少。病気+怪我なら45%減少。呪い中は約45%の弱攻撃化。",
    detail: "例: ブレイブバースト28は通常28ダメージ。怪我中なら19ダメージ。呪い中なら12ダメージ前後の弱攻撃になる。"
  },
  {
    term: "防御 / 硬化 / 結界",
    category: "敵行動",
    short: "表示値ぶんブロックを得る。硬化は中段階、結界は強防御。弱体中は50%。病気+弱体なら25%。病気のみなら-2。",
    detail: "例: 硬化16は16ブロック。弱体中は8ブロック。病気+弱体中は4ブロック。病気のみなら14ブロック。プレイヤー側はブロック10ごとに結界として連撃hit数を1減らす。"
  },
  {
    term: "鼓舞",
    category: "敵行動",
    short: "敵の攻撃力を表示値ぶん上げる。以降の攻撃に加算。呪い中は弱攻撃化。",
    detail: "例: 鼓舞3なら敵の攻撃力+3。以降の攻撃14は17ダメージになる。"
  },
  {
    term: "呪圧",
    category: "敵行動",
    short: "次のプレイヤーターン中、カード効果が70%になり、カードで得るブロックがさらに-5される。呪い中は弱攻撃化。",
    detail: "例: 10ダメージは7ダメージ、10ブロックは7ブロック後に-5されて2ブロック。ブロック獲得は最低1。"
  },

  {
    term: "武具庫 / 瘴気 / 封印庫 / 深層回廊 / 休息地",
    category: "敵効果",
    short: "戦闘後イベントの雰囲気は、次に出る敵の行動傾向と連動する。",
    detail: "武具庫は攻撃寄り、瘴気は呪圧・硬化寄り、封印庫は防御・特殊行動寄り、深層回廊は複数行動寄り、休息地は標準的な敵が出やすい。"
  },
  {
    term: "敵特性",
    category: "敵効果",
    short: "敵の状態欄に表示される、その敵固有の傾向。数値だけでなく対策を考えるための情報。",
    detail: "例: 武具庫なら攻撃行動が多いため怪我や呪いが有効。封印庫なら硬い防御と特殊行動が多いため弱体と呪いが有効。"
  },
  {
    term: "エリート耐性",
    category: "敵効果",
    short: "付与する状態異常の持続値が1減る。最低1は残る。",
    detail: "例: 毒3を付与すると毒2になる。麻痺1は最低値のため麻痺1のまま。"
  }
];

export const ruleHelpEntries: HelpEntry[] = [
  {
    term: "ターン終了時の手札",
    category: "ルール",
    short: "残った手札はすべて捨てる。次ターンは5枚引き直す。",
    detail: "手札持ち越しは現在の基本ルールでは使わない。デッキを回す判断を重視する。"
  },
  {
    term: "次の攻撃カード",
    category: "ルール",
    short: "次に使う攻撃ダメージへ加算。ターン終了時に消える。",
    detail: "次ターンへは持ち越さない。今のターン中に攻撃カードと組み合わせる効果。"
  }
];

export function enemyStatusLabel(name: string): string {
  switch (name) {
    case "poison": return "毒";
    case "injury": return "怪我";
    case "weakness": return "弱体";
    case "sickness": return "病気";
    case "paralysis": return "麻痺";
    case "curse": return "呪い";
    default: return name;
  }
}

export function enemyStatusHelp(name: EnemyStatusName, value: number): string {
  const label = enemyStatusLabel(name);
  const base = statusHelpEntries.find((entry) => entry.term === label);
  return base ? `${label}${value}: ${base.short}` : `${label}${value}`;
}

export function enemyIntentHelp(intent: EnemyIntent): string {
  const label = intent.label;
  if (["硬化", "防御", "結界"].includes(label)) return `${label}${intent.value}: 敵が${intent.value}ブロックを得る。弱体中は${Math.floor(intent.value / 2)}、病気+弱体中は${Math.floor(intent.value * 0.25)}。`;
  if (["大振り", "強攻撃", "ブレイブバースト"].includes(label)) return `${label}${intent.value}: 敵が${intent.value}ダメージ攻撃。怪我中は${Math.floor(intent.value * 0.7)}、病気+怪我なら${Math.floor(intent.value * 0.55)}、呪い中は約${Math.max(1, Math.floor(intent.value * 0.45))}の弱攻撃。`;
  if (["連撃"].includes(label)) return `${label}${intent.value}: 3hit攻撃。通常は約${Math.ceil(intent.value / 3)}×3。ブロック10ごとにhit数-1（最大2）。怪我中は合計${Math.floor(intent.value * 0.7)}、病気+怪我なら${Math.floor(intent.value * 0.55)}。`;
  if (["鼓舞"].includes(label)) return `${label}${intent.value}: 敵の攻撃力+${intent.value}。以降の攻撃に加算。`;
  if (["呪圧"].includes(label)) return "呪圧: 次のプレイヤーターン中、カード効果70%、カードで得るブロック-5。呪い中は弱攻撃化。";
  return `${label}${intent.value}: 敵が${intent.value}ダメージ攻撃。怪我中は${Math.floor(intent.value * 0.7)}。`;
}

export const relicRuleHelpEntry: HelpEntry = {
  term: "レリック",
  category: "ルール",
  short: "持っているだけで永続的にプレイヤーを強化する。",
  detail: "ピックしたスフィアはレリックになる。個別のレリック効果はバトル画面のレリック欄とログで確認する。"
};

export function buildHelpEntries(_relics: Relic[] = []): HelpEntry[] {
  return [
    ...statusHelpEntries,
    ...enemyHelpEntries,
    ...ruleHelpEntries,
    relicRuleHelpEntry
  ];
}
