# 05 Implementation Plan

## Current priority

Improve the game by taking the strongest parts of Slay the Spire while keeping the BFH asset identity.

The current focus is not to add many cards. The focus is to make each turn ask a clear question:

- Is the enemy attacking?
- Is the enemy blocking?
- Is the enemy preparing a special action?
- Which status card answers that intent?
- Is it better to take a reward card or remove a weak card?

## v10 scope

### 1. Enemy intent

Enemies now expose their next action. The player should use this visible intent to choose cards.

Intent types:

- attack: normal damage
- bigAttack: large damage
- block: gains block
- buff: increases future attack power
- status: special disruptive action

Status interactions:

- Injury weakens attack and bigAttack.
- Weakness reduces enemy block gain.
- Curse changes bigAttack, buff, and status into a weak attack.
- Paralysis skips the enemy action.
- Poison deals end-of-turn damage.
- Sickness slightly weakens block and increases poison damage by a small amount.

### 2. Elite and boss pressure

Floor 3 is an elite enemy.
Floor 5 is a boss enemy.

Elite and boss enemies have status resistance. Status cards still work, but their duration is reduced.

This prevents status cards from solving every fight in the same way.

### 3. Card removal

After combat, the player can either:

- take one of three reward cards
- remove one existing deck card

This imports one of the strongest Slay the Spire decisions: improving the deck by making it smaller.

### 4. Hand rule

Keep the current rule:

- At end of turn, all remaining hand cards are discarded.
- Next turn draws back up to 5.

Do not add hand retention yet. It makes weak cards linger and makes balance harder.

## Next candidates

1. Improve enemy intent variety.
2. Add more elite/boss gimmicks.
3. Add shops/events for card removal and healing.
4. Make sphere relics more build-changing.
5. Add asset image support with lightweight image URLs.

## v12 実装メモ

- 敵intent、状態異常、スフィアにヘルプ表示を追加する。
- 呪圧は実効果を持たせる。ブロック-5、次のプレイヤーターン中カード効果30%低下。
- エリート耐性は状態異常ターンを1短縮する。
- 硬化/防御/結界は敵ブロック獲得として扱う。
- 手札持ち越し系スフィアは当面生成しない。
- 病気による状態異常全体の強化は次フェーズで検討する。


## v13: ヘルプUIと数値表現

- PC: 各カード、敵行動、状態異常、スフィアの「?」にホバーすると短い説明を表示する。
- スマホ: ヘルプタブを開くと、状態異常・敵行動・敵効果・スフィア・ルールを表で確認できる。
- 効果説明では「弱める」「強くする」だけで終わらせず、可能な限り数値を入れる。
- 呪圧: ブロック-5。次のプレイヤーターン中、カードのダメージ・ブロック・次攻撃強化が70%。
- 怪我: 敵攻撃ダメージ30%減少。
- 弱体: 敵ブロック獲得量50%。
- 呪い: 敵の強攻撃・強化・呪圧を約45%の弱攻撃に変える。


## v14 update

- タイトルを `Brave the Spire` に変更。
- ヘルプはホバーを廃止し、ヘルプ辞典UIに統一。
- 病気は単体では控えめだが、他状態異常の効きを強めるコンボ起点にする。
- Normal: 5戦+ボス。Tower: 将来のスコア競争用モードとして検討。
