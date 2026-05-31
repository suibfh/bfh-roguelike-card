# 04 Card Generation Rules

## 基本方針

ユニットは固有カードを生む。

スフィアはレリックを生む。

共通カードはブレフロ状態異常をベースにする。

同じアセットIDからは、何度遊んでも同じカード性能・レリック性能を生成する。

## 固定seed

カード生成では実行時乱数を使わない。

```txt
seed = hash("card-rule-v1:" + assetId + ":" + typeName + ":" + rarity)
```

スフィアレリック生成も同じ考え方にする。

```txt
seed = hash("sphere-rule-v1:" + sphereId + ":" + rarity)
```

## 初期ピック

```txt
ユニット候補 10体 → 3体選択
スフィア候補 5個 → 1個選択
```

ユニットは初期デッキの固有カードになる。

スフィアはラン中の常時レリックになる。

## 初期デッキ

```txt
状態異常カード 8枚
選択ユニット固有カード 3枚
合計11枚
```

状態異常カードの内訳。

```txt
毒 x2
怪我 x2
弱体 x1
病気 x1
麻痺 x1
呪い x1
```

防御カードを直接入れず、怪我・麻痺・呪いで敵の行動を崩す。

## 状態異常カード

### 毒

```txt
1コスト
3ダメージ
毒3付与
```

毒は敵ターン終了時にダメージを与え、毎ターン1減る。

### 怪我

```txt
1コスト
4ダメージ
怪我2付与
```

怪我中は敵の攻撃ダメージが30%低下する。

### 弱体

```txt
1コスト
4ダメージ
弱体2付与
```

弱体中は敵のブロック獲得量が半減する。

### 病気

```txt
1コスト
2ダメージ
病気2付与
```

病気中は敵のブロック獲得量-3、毒ダメージ+1。

病気は単体では強すぎないようにし、毒や弱体と合わせて価値が出る補助寄りにする。

### 麻痺

```txt
2コスト
麻痺1付与
```

麻痺中は敵の次行動を1回止める。

効果が強いため2コストにする。

### 呪い

```txt
2コスト
5ダメージ
呪い1付与
```

呪い中は敵の強攻撃・防御などの特殊行動を1回数値つきで低下させる。

## 5タイプ

```txt
ロード
アニマ
ブレイカー
ガーディアン
オラクル
```

## ステータスからタイプを決める

```txt
HP軸     = HP / 4
攻撃軸   = max(物攻, 魔攻)
防御軸   = 防御
回復軸   = 魔防
敏捷補正 = 敏捷 * 11
```

敏捷は単独タイプにせず、ブレイカーとオラクルの補正に使う。

## rarity別コスト

```txt
C: 1
U: 1
R: 2
E: 2
L: 3
```

## スフィアレリック

スフィアは状態異常を直接強化しすぎない。

役割はデッキの回し方、手札、エネルギー、ブロックを変えること。

```txt
startBlock:
各戦闘開始時、ブロックを得る。

firstTurnEnergy:
各戦闘の1ターン目だけ、エネルギー+1。

drawEveryThreeCards:
1ターンにカードを3枚使うたび、カードを1枚引く。

retainOne:
ターン終了時、手札を1枚だけ持ち越す。

twoCostDamage:
2コスト以上カードのダメージ増加。

lowHpEnergy:
HP半分以下ならターン開始時エネルギー+1。

artifactOverdrive:
神器用。1ターン目エネルギー+1、戦闘開始時3ブロック。
```

## 画像URL

メタデータの `image` はそのまま使わない。

必ず軽量画像URL変換関数を通す。

## v10 balance notes

The shared status cards are now the base action set. They should remain broadly useful, but not individually decisive.

- Poison: steady damage over time.
- Injury: answer to attack intent.
- Weakness: answer to block intent.
- Sickness: weak support status. Do not make it a major damage amplifier.
- Paralysis: strong defensive answer, therefore 2 cost.
- Curse: answer to special intent, therefore 2 cost.

The player should learn status usage from enemy intent rather than from help text.

## Enemy intent design

Enemy intent is the main Slay the Spire element to import first. It makes each turn readable and gives the player a reason to choose different status cards.

Enemies should be designed so that each status card has at least one useful target situation.

## Card removal

Card removal is allowed after combat as an alternative to taking a reward. This supports deck compression and prevents reward cards from always being correct.

## v12: 状態異常・敵効果説明

- 毒: 敵ターン終了時に値ぶんダメージ。毎ターン1減る。病気中は毒ダメージ+1。
- 怪我: 敵の攻撃ダメージを30%低下。
- 弱体: 敵のブロック獲得量を半減。
- 病気: 敵のブロック獲得量-2、毒ダメージ+1、麻痺成功率100%。
- 麻痺: 通常50%成功。病気中の敵には100%成功。成功すると敵の次行動を止める。
- 呪い: 敵の強攻撃・防御・強化・呪圧を弱攻撃に変える。

敵効果はPCではヘルプマークのホバーで説明を出し、スマホではヘルプタブの用語表で確認できるようにする。カード本文は圧迫しない。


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
