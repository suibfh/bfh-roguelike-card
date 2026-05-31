# BFH Roguelike Card MVP

ブレヒロ資産をカードローグライクに変換する前提のMVPです。

現段階ではBFH API連携前の検証用として、localhostでモック資産を使って動かします。ラン状態はlocalStorageに保存します。

## 起動

```bash
npm install
npm run dev
```

ブラウザで開きます。

```txt
http://localhost:3000
```

## 現在できること

- モックBFHユニットからランダム10体を提示
- 3体選択してラン開始
- 共通攻撃4枚、共通防御4枚、ユニット固有カード3枚で開始
- エネルギー3、手札5枚のカードバトル
- 敵の行動予告
- 勝利後の3択報酬
- デッキ強化

## 検証コード

検証専用データは `src/dev/` に隔離しています。

本番ロジックは `src/features/` と `src/lib/` に置きます。

依存方向は `dev -> features -> lib` のみです。

## 次にやること

- BFHログイン
- GET /v1/me/units 取得
- GET /v1/me/spheres 取得
- モック資産を実APIレスポンスへ差し替え
- カード画像表示
- スフィアレリック実装
- Vercel公開
