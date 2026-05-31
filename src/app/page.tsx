"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Biohazard, Bone, ChessQueen, CircleHelp, Crosshair, Gem, HeartPulse, Shield, ShieldAlert, Skull, Sparkles, Swords, Wand2, Zap } from "lucide-react";
import { loadMockOwnedSphereIds, loadMockOwnedUnitIds } from "@/dev/mock-bfh/mockApi";
import { loadOwnedSphereIds } from "@/features/bfh/loadSpheres";
import { loadOwnedUnitIds } from "@/features/bfh/loadUnits";
import { getArchetypeLabel, getCostByRarity, sampleSpheres, sampleUnits, toSphereAsset, BfhSphereAsset, BfhUnitAsset } from "@/features/game/assets";
import { chooseReward, endTurn, getCurrentIntent, newRun, playCard, removeCardReward } from "@/features/game/engine";
import { normalizeGameState } from "@/features/game/normalize";
import { Card, EnemyIntent, GameState } from "@/features/game/types";
import { buildHelpEntries, enemyIntentHelp, enemyStatusHelp, enemyStatusLabel } from "@/features/game/help";
import { makeUnitCard } from "@/features/game/cards";
import { makeRelicFromSphere } from "@/features/game/relics";
import { enrichSphereAssets, enrichUnitAssets } from "@/features/game/enrichAssets";
import { clearGame, loadGame, saveGame } from "@/lib/storage/localGameStorage";

type AssetSource = "mock" | "bfh";

const iconSize = 16;
const ENABLE_MOCK = process.env.NEXT_PUBLIC_ENABLE_MOCK === "true";

const BFH_TYPE_LABELS = ["ロード", "アニマ", "ブレイカー", "ガーディアン", "オラクル"];

function stripGeneratedTypeSuffix(name: string): string {
  return name.replace(new RegExp(`の(?:${BFH_TYPE_LABELS.join("|")})$`), "").trim();
}

function getPreferredDisplayName(rawName: string): string {
  const withoutType = stripGeneratedTypeSuffix(rawName || "");
  const jpMatch = withoutType.match(/[一-龯々ぁ-んァ-ヶー＝・]+(?:[一-龯々ぁ-んァ-ヶー＝・\s]*)?$/u);
  const japaneseName = jpMatch?.[0]?.trim();
  return japaneseName || withoutType.trim() || rawName;
}

function getCompactCardDescription(description: string): string {
  return description
    .replace(/毒中は[^。]*。?/g, "")
    .replace(/弱体中は[^。]*。?/g, "")
    .replace(/怪我中は[^。]*。?/g, "")
    .replace(/病気中は[^。]*。?/g, "")
    .replace(/麻痺中は[^。]*。?/g, "")
    .replace(/呪い中は[^。]*。?/g, "")
    .replace(/ブロック獲得量が半減。?/g, "")
    .replace(/攻撃ダメージが30%低下。?/g, "")
    .replace(/回復量が低下。?/g, "")
    .replace(/次ターン行動不能。?/g, "")
    .replace(/特殊行動を封じる。?/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getKindLabel(kind: Card["kind"]): string {
  return kind.toUpperCase();
}

function StatusIcon({ name }: { name: string }) {
  switch (name) {
    case "毒":
    case "猛毒": return <Biohazard size={iconSize} />;
    case "怪我":
    case "骨折": return <Bone size={iconSize} />;
    case "弱体":
    case "衰弱": return <ShieldAlert size={iconSize} />;
    case "病気":
    case "病魔": return <HeartPulse size={iconSize} />;
    case "麻痺": return <Zap size={iconSize} />;
    case "呪い":
    case "呪怨": return <Skull size={iconSize} />;
    default: return <Sparkles size={iconSize} />;
  }
}

function CardKindIcon({ card }: { card: Card }) {
  if (card.kind === "status") return <StatusIcon name={card.name} />;
  if (card.kind === "attack") return <Swords size={iconSize} />;
  if (card.kind === "defense") return <Shield size={iconSize} />;
  if (card.kind === "setup") return <Activity size={iconSize} />;
  return <Wand2 size={iconSize} />;
}

function EnemyIntentIcon({ intent }: { intent: EnemyIntent }) {
  if (["硬化", "防御", "結界"].includes(intent.label)) return <Shield size={18} />;
  if (["鼓舞"].includes(intent.label)) return <Sparkles size={18} />;
  if (["呪圧"].includes(intent.label)) return <Skull size={18} />;
  if (["大振り", "強攻撃", "ブレイブバースト", "連撃"].includes(intent.label)) return <Crosshair size={18} />;
  return <Swords size={18} />;
}


function getBattleStatusLabel(name: string, enemyStatuses: { name: string; value: number }[] = []): string {
  const base = enemyStatusLabel(name);
  const isSick = enemyStatuses.some((status) => status.name === "sickness" && status.value > 0);
  if (!isSick) return base;
  switch (name) {
    case "poison": return "猛毒";
    case "injury": return "骨折";
    case "weakness": return "衰弱";
    case "sickness": return "病魔";
    case "curse": return "呪怨";
    default: return base;
  }
}

function playerStatusLabel(name: string): string {
  if (name === "cursePressure") return "呪圧";
  return name;
}

function cardClassName(card: Card) {
  const classes = ["card", `card-${card.kind}`];
  if (card.rarity) classes.push(`rarity-${card.rarity}`);
  if (card.cost >= 3) classes.push("card-high-cost");
  return classes.join(" ");
}

function AssetImage({ src, alt, fallback }: { src?: string; alt: string; fallback?: React.ReactNode }) {
  const [hasError, setHasError] = useState(false);
  const fallbackNode = fallback ?? <Sparkles size={28} />;

  if (!src || hasError) {
    return (
      <div className="assetImagePlaceholder" aria-label={`${alt} image fallback`}>
        <span className="assetFallbackIcon">{fallbackNode}</span>
      </div>
    );
  }

  return (
    <img
      className="assetImage"
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setHasError(true)}
    />
  );
}

function CardView({ card, actionLabel, disabled, onClick }: { card: Card; actionLabel: string; disabled?: boolean; onClick: () => void }) {
  const displayName = getPreferredDisplayName(card.name);
  const compactDescription = getCompactCardDescription(card.description);

  return (
    <button className={cardClassName(card)} disabled={disabled} onClick={onClick}>
      <div>
        <div className="cardTitle">{displayName}</div>
        <div className="cardMeta cardMetaTop">
          <span className="cardIcon"><CardKindIcon card={card} /></span>
          {card.archetype && <span>{getArchetypeLabel(card.archetype)}</span>}
          <span>{getKindLabel(card.kind)}</span>
          <span>COST {card.cost}</span>
        </div>
        <AssetImage src={card.imageUrl} alt={displayName} />
        <div className="cardText">{compactDescription}</div>
      </div>
      <div className="label">{actionLabel}</div>
    </button>
  );
}


function HelpTable({ entries, onClose }: { entries: ReturnType<typeof buildHelpEntries>; onClose: () => void }) {
  return (
    <section className="panel" style={{ marginBottom: 16, border: "1px solid rgba(255,255,255,0.18)" }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2>用語ヘルプ</h2>
          <p className="sub">状態異常、敵行動、レリック、基本ルールを確認する。</p>
        </div>
        <button className="secondary" onClick={onClose}>閉じる</button>
      </div>
      <div style={{ overflowX: "auto", marginTop: 12 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid rgba(255,255,255,0.18)" }}>分類</th>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid rgba(255,255,255,0.18)" }}>用語</th>
              <th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid rgba(255,255,255,0.18)" }}>効果</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, index) => (
              <tr key={`${entry.category}-${entry.term}-${index}`}>
                <td style={{ padding: 8, borderBottom: "1px solid rgba(255,255,255,0.1)", whiteSpace: "nowrap" }}>{entry.category}</td>
                <td style={{ padding: 8, borderBottom: "1px solid rgba(255,255,255,0.1)", whiteSpace: "nowrap" }}>{entry.term}</td>
                <td style={{ padding: 8, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>{entry.short}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}


function getRewardEventIcon(category?: string): string {
  switch (category) {
    case "armory": return "⚔";
    case "altar": return "☠";
    case "vault": return "◆";
    case "sanctuary": return "✦";
    case "deepCorridor": return "▣";
    default: return "◆";
  }
}

export default function Home() {
  const [state, setState] = useState<GameState | null>(null);
  const [unitCandidates, setUnitCandidates] = useState<BfhUnitAsset[]>([]);
  const [sphereCandidates, setSphereCandidates] = useState<BfhSphereAsset[]>([]);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [selectedSphereId, setSelectedSphereId] = useState<string | undefined>();
  const [ownedUnitIds, setOwnedUnitIds] = useState<string[]>([]);
  const [ownedSphereIds, setOwnedSphereIds] = useState<string[]>([]);
  const [assetSource, setAssetSource] = useState<AssetSource>(ENABLE_MOCK ? "mock" : "bfh");
  const [isBfhLoggedIn, setIsBfhLoggedIn] = useState(false);
  const [apiMessage, setApiMessage] = useState(ENABLE_MOCK ? "モックアセットを使用中です。" : "BFHログイン後、所持アセットのみ表示します。");
  const [isLoadingAssets, setIsLoadingAssets] = useState(false);
  const [isRemovingCard, setIsRemovingCard] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  useEffect(() => {
    const saved = loadGame();
    if (saved) {
      setState(normalizeGameState(saved));
    }

    void checkBfhSession();
    if (ENABLE_MOCK) {
      void loadMockAssets();
    }
  }, []);

  useEffect(() => {
    if (state) saveGame(normalizeGameState(state));
  }, [state]);

  const normalizedState = state ? normalizeGameState(state) : null;
  const intent = useMemo(() => (normalizedState ? getCurrentIntent(normalizedState) : null), [normalizedState]);

  async function checkBfhSession() {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      const data = (await response.json()) as { loggedIn?: boolean };
      setIsBfhLoggedIn(Boolean(data.loggedIn));
    } catch {
      setIsBfhLoggedIn(false);
    }
  }

  function loginWithBfh() {
    window.location.href = "/api/auth/login";
  }

  async function logoutFromBfh() {
    await fetch("/api/auth/logout", { method: "POST" });
    setIsBfhLoggedIn(false);
    if (ENABLE_MOCK) {
      await loadMockAssets();
    } else {
      setAssetSource("bfh");
      setOwnedUnitIds([]);
      setOwnedSphereIds([]);
      setUnitCandidates([]);
      setSphereCandidates([]);
      setSelectedUnitIds([]);
      setSelectedSphereId(undefined);
      setApiMessage("ログアウトしました。BFHログイン後、所持アセットのみ表示します。");
    }
  }

  async function buildCandidates(unitIds: string[], sphereIds: string[]) {
    if (unitIds.length === 0) {
      setUnitCandidates([]);
      setSphereCandidates([]);
      return;
    }

    const baseUnits = sampleUnits(unitIds, 10);
    const baseSpheres = sampleSpheres(sphereIds, 5);

    setUnitCandidates(baseUnits);
    setSphereCandidates(baseSpheres);

    const [enrichedUnits, enrichedSpheres] = await Promise.all([
      enrichUnitAssets(baseUnits),
      enrichSphereAssets(baseSpheres),
    ]);

    setUnitCandidates(enrichedUnits as BfhUnitAsset[]);
    setSphereCandidates(enrichedSpheres as BfhSphereAsset[]);
  }

  async function loadMockAssets() {
    if (!ENABLE_MOCK) {
      setApiMessage("モックは無効です。BFHログイン後、所持アセットのみ表示します。");
      return;
    }
    const [units, spheres] = await Promise.all([loadMockOwnedUnitIds(), loadMockOwnedSphereIds()]);
    setAssetSource("mock");
    setOwnedUnitIds(units);
    setOwnedSphereIds(spheres);
    await buildCandidates(units, spheres);
    setSelectedUnitIds([]);
    setSelectedSphereId(undefined);
    setApiMessage(`モックアセットを読み込みました。ユニット${units.length}件 / スフィア${spheres.length}件`);
  }

  async function loadBfhAssets() {
    setIsLoadingAssets(true);
    setApiMessage("BFH APIから資産を取得中です。");

    try {
      const [units, spheres] = await Promise.all([
        loadOwnedUnitIds(),
        loadOwnedSphereIds()
      ]);

      if (units.length < 3) {
        throw new Error("Game Startにはユニットが最低3体必要です。");
      }

      setIsBfhLoggedIn(true);
      setAssetSource("bfh");
      setOwnedUnitIds(units);
      setOwnedSphereIds(spheres);
      await buildCandidates(units, spheres);
      setSelectedUnitIds([]);
      setSelectedSphereId(undefined);
      setApiMessage(`BFH APIから取得しました。ユニット${units.length}件 / スフィア${spheres.length}件`);
    } catch (error) {
      setApiMessage(error instanceof Error ? error.message : "BFH API取得に失敗しました。");
    } finally {
      setIsLoadingAssets(false);
    }
  }

  const rerollCandidates = () => {
    setSelectedUnitIds([]);
    setSelectedSphereId(undefined);
    void buildCandidates(ownedUnitIds, ownedSphereIds);
  };

  const resetSetup = () => {
    clearGame();
    setState(null);
    setSelectedUnitIds([]);
    setSelectedSphereId(undefined);
    void buildCandidates(ownedUnitIds, ownedSphereIds);
  };

  const toggleUnit = (unitId: string) => {
    setSelectedUnitIds((current) => {
      if (current.includes(unitId)) return current.filter((id) => id !== unitId);
      if (current.length >= 3) return current;
      return [...current, unitId];
    });
  };

  const startRun = () => {
    const selectedUnits = unitCandidates.filter((unit) => selectedUnitIds.includes(unit.id));
    if (selectedUnits.length !== 3) return;
    const spheres = ownedSphereIds.map(toSphereAsset);
    const selectedSpheres = sphereCandidates.filter((sphere) => sphere.id === selectedSphereId);
    setState(newRun(selectedUnits, spheres, selectedSpheres));
  };

  if (!normalizedState) {
    return (
      <main className="page">
        <div className="header">
          <div>
            <h1 className="h1">Brave the Spire</h1>
            <p className="sub">ローグライクカードゲーム『Brave the Spire』へようこそ。
不思議なレリックの力を駆使し、試練へ挑め。</p>
          </div>
          <button className="secondary" onClick={rerollCandidates} disabled={ownedUnitIds.length === 0}>候補を引き直す</button>
        </div>

        <section className="panel">
          <div className="row" style={{ justifyContent: "space-between", gap: 12, alignItems: "flex-end" }}>
            <div style={{ flex: 1 }}>
              <h2>アセット読み込み</h2>
              <p className="sub">BFHログイン後、APIで所持ユニット・スフィアを参照。</p>
              <p className="sub">現在: {assetSource === "bfh" ? "BFH API" : "モック"} / {apiMessage}</p>
            </div>
            {ENABLE_MOCK ? (
              <button className="secondary" onClick={() => void loadMockAssets()} disabled={isLoadingAssets}>モックに戻す</button>
            ) : null}
          </div>

          <div className="row" style={{ gap: 12, marginTop: 12 }}>
            {!isBfhLoggedIn ? (
              <button className="primary" onClick={loginWithBfh}>BFHでログイン</button>
            ) : (
              <>
                <button className="primary" onClick={() => void loadBfhAssets()} disabled={isLoadingAssets}>
                  {isLoadingAssets ? "取得中" : "BFHアセットを読み込む"}
                </button>
                <button className="secondary" onClick={() => void logoutFromBfh()} disabled={isLoadingAssets}>ログアウト</button>
              </>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <h2>ユニットを3体選択</h2>
              <p className="sub">選んだ3体は、固有カードとして初期デッキに入る。</p>
            </div>
            <button className="primary" disabled={selectedUnitIds.length !== 3 || !selectedSphereId} onClick={startRun}>Game Start</button>
          </div>

          <div className="unitGrid">
            {unitCandidates.length === 0 ? (
              <div className="panel" style={{ gridColumn: "1 / -1" }}>
                <p className="sub">表示できるユニット候補がありません。BFHログイン後に「BFHアセットを読み込む」を押してください。</p>
              </div>
            ) : null}
            {unitCandidates.map((unit) => {
              const selected = selectedUnitIds.includes(unit.id);
              const generatedCard = makeUnitCard(unit);
              return (
                <button className={`unitCard ${selected ? "selected" : ""}`} key={unit.id} onClick={() => toggleUnit(unit.id)}>
                  <div className="cardTitle">{getPreferredDisplayName(unit.displayName)}</div>
                  <div className="cardMeta cardMetaTop"><span className="cardIcon"><Sparkles size={16} /></span><span>{getArchetypeLabel(unit.archetype)}</span><span>{unit.rarityLabel}</span><span>COST {getCostByRarity(unit.rarity)}</span></div>
                  <AssetImage src={unit.imageUrl} alt={getPreferredDisplayName(unit.displayName)} />
                  <div className="cardText">固有カードを1枚生成。</div>
                  <div className="cardText"><strong>{getPreferredDisplayName(generatedCard.name)}</strong>: {getCompactCardDescription(generatedCard.description)}</div>
                  <div className="label">{selected ? "選択中" : "クリックで選択"}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 24 }}>
            <h2>スフィアを1個選択</h2>
            <p className="sub">選んだスフィアは、永続的にプレイヤーを強化するレリックになる。</p>
            <div className="unitGrid">
              {sphereCandidates.length === 0 ? (
                <div className="panel" style={{ gridColumn: "1 / -1" }}>
                  <p className="sub">表示できるスフィア候補がありません。スフィア未所持の場合は、今後の無スフィアルール対応までGame Startできません。</p>
                </div>
              ) : null}
              {sphereCandidates.map((sphere) => {
                const selected = selectedSphereId === sphere.id;
                const relic = makeRelicFromSphere(sphere);
                return (
                  <button className={`unitCard ${selected ? "selected" : ""}`} key={sphere.id} onClick={() => setSelectedSphereId(sphere.id)}>
                    <div className="cardTitle">{getPreferredDisplayName(sphere.displayName)}</div>
                    <div className="cardMeta cardMetaTop"><span className="cardIcon"><Gem size={16} /></span><span>{sphere.rarityLabel}</span><span>{sphere.id}</span></div>
                    <AssetImage src={sphere.imageUrl} alt={getPreferredDisplayName(sphere.displayName)} fallback={<ChessQueen size={34} aria-hidden="true" />} />
                    <div className="cardText"><strong>{relic.name}</strong>: {relic.description}</div>
                    <div className="label">{selected ? "選択中" : "クリックで選択"}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    );
  }

  const reset = () => {
    resetSetup();
  };
  if (!state) {
    return (
      <main className="page">
        <div className="panel">読み込み中...</div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="header">
        <div>
          <h1 className="h1">Brave the Spire</h1>
          <p className="sub">ローグライクカードゲーム『Brave the Spire』へようこそ。
不思議なレリックの力を駆使し、試練へ挑め。</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="secondary" onClick={() => setIsHelpOpen((value) => !value)}><span className="buttonInline"><CircleHelp size={16} />ヘルプ</span></button>
          <button className="secondary" onClick={reset}>New Game</button>
        </div>
      </div>

      {isHelpOpen && <HelpTable entries={buildHelpEntries(state?.relics ?? [])} onClose={() => setIsHelpOpen(false)} />}

      <div className="grid">
        <section className="panel">
          <div className="row">
            <div className="stat"><div className="label">階層</div><div className="value">{state.floor}/5</div></div>
            <div className="stat"><div className="label">HP</div><div className="value">{state.playerHp}/{state.playerMaxHp}</div></div>
            <div className="stat"><div className="label">ブロック</div><div className="value">{state.playerBlock}</div></div>
            <div className="stat"><div className="label">エネルギー</div><div className="value">{state.energy}/{state.maxEnergy}</div></div>
          </div>
          {(state.playerStatuses ?? []).length > 0 && (
            <div className="statusBadges playerStatusBadges">
              {(state.playerStatuses ?? []).map((status) => {
                const label = playerStatusLabel(status.name);
                return <span className="statusBadge playerStatusBadge" key={status.name}><StatusIcon name={label} />{label}{status.value}% / {status.turns}T</span>;
              })}
            </div>
          )}

          <div className="enemyIntent">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>{state.enemy.name}</strong>
              <span>HP {state.enemy.hp}/{state.enemy.maxHp} / ブロック {state.enemy.block}</span>
            </div>
            {intent && <div className="intentBadge"><EnemyIntentIcon intent={intent} /><span>次の敵行動: {intent.label} {intent.value}</span></div>}
            <div className="statusBadges">
              {(state.enemy.statusResistance ?? 0) > 0 && <span className="statusBadge eliteStatusBadge"><ShieldAlert size={iconSize} />エリート耐性</span>}
              {(state.enemy.traits ?? []).map((trait) => (
                <span className="statusBadge enemyTraitBadge" key={trait.label}><Sparkles size={iconSize} />{trait.label}</span>
              ))}
              {(state.enemy.statuses ?? []).map((status) => {
                const label = getBattleStatusLabel(status.name, state.enemy.statuses ?? []);
                return <span className="statusBadge" key={status.name}><StatusIcon name={label} />{label}{status.value}</span>;
              })}
            </div>
          </div>

          {state.status === "playing" && (
            <>
              <div className="cards">
                {(state.hand ?? []).map((card) => (
                  <CardView key={card.id} card={card} disabled={card.cost > state.energy} actionLabel={card.cost > state.energy ? "コスト不足" : "クリックで使用"} onClick={() => setState(playCard(state, card.id))} />
                ))}
              </div>
              <div className="actions">
                <button className="primary" onClick={() => setState(endTurn(state))}>ターン終了</button>
              </div>
            </>
          )}

          {state.status === "reward" && (
            <div>
              <div className="rewardEventPanel">
                <div className={`rewardEventIcon rewardEvent-${state.rewardEvent?.category ?? "vault"}`}>{getRewardEventIcon(state.rewardEvent?.category)}</div>
                <div>
                  <p className="eyebrow">After Battle</p>
                  <h2>{state.rewardEvent?.title ?? "戦利品を選ぶ"}</h2>
                  <p>{state.rewardEvent?.description ?? "戦いを終え、次の試練へ向かう前に一つ選択できる。"}</p>
                  {state.rewardEvent?.nextEnemyHint && <p className="eventHint">{state.rewardEvent.nextEnemyHint}</p>}
                </div>
              </div>
              <div className="row rewardActionRow" style={{ justifyContent: "space-between" }}>
                <h2>{isRemovingCard ? "手放すカードを1枚選ぶ" : "獲得するカードを1枚選ぶ"}</h2>
                <button className="secondary" onClick={() => setIsRemovingCard((value) => !value)}>{isRemovingCard ? "報酬選択に戻る" : "カードを削除する"}</button>
              </div>
              {!isRemovingCard ? (
                <div className="rewardGrid">
                  {(state.rewardChoices ?? []).map((card) => (
                    <CardView key={card.id} card={card} actionLabel="獲得する" onClick={() => setState(chooseReward(state, card.id))} />
                  ))}
                </div>
              ) : (
                <div className="rewardGrid">
                  {(state.deck ?? []).map((card) => (
                    <CardView key={card.id} card={card} actionLabel="削除する" onClick={() => { setIsRemovingCard(false); setState(removeCardReward(state, card.id)); }} />
                  ))}
                </div>
              )}
            </div>
          )}

          {state.status === "won" && <h2>踏破成功</h2>}
          {state.status === "lost" && <h2>敗北</h2>}
        </section>

        <aside className="panel">
          <h2>選択ユニット</h2>
          <div className="deckList">
            {(state.selectedUnits ?? []).map((unit) => <div className="deckItem" key={unit.id}>{getPreferredDisplayName(unit.displayName)} / {unit.rarityLabel}</div>)}
          </div>
          <h2>レリック</h2>
          <div className="deckList">
            {(state.relics ?? []).length === 0 && <div className="deckItem">なし</div>}
            {(state.relics ?? []).map((relic) => <div className="deckItem" key={relic.id}>{relic.name}: {relic.description}</div>)}
          </div>
          <h2>ログ</h2>
          <div className="log">
            {(state.log ?? []).map((item, index) => <div className="logItem" key={`${item}-${index}`}>{item}</div>)}
          </div>
          <h2>デッキ</h2>
          <div className="deckList">
            {(state.deck ?? []).map((card) => <div className="deckItem" key={card.id}>{getPreferredDisplayName(card.name)}: {getCompactCardDescription(card.description)}</div>)}
          </div>
        </aside>
      </div>
    </main>
  );
}
