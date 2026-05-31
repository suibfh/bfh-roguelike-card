# Mock asset policy

## 方針

実アセット検証では、API取得失敗時にmock assetへ自動fallbackしない。

理由は、接続中のウォレットが所持していないユニットやスフィアが表示されると、ゲームバランス確認とAPI連携確認が混ざってしまうため。

## 通常挙動

- BFHログイン前は候補を表示しない。
- BFHログイン後、「BFH資産を読み込む」で `/v1/me/units` と `/v1/me/spheres` を取得する。
- 取得成功時は、そのウォレットが所持するassetIdだけを候補抽選に使う。
- 取得失敗時はエラーメッセージを出す。
- アセット0件の場合は、空状態を表示する。

## mockを使う場合

`.env.local` で以下を明示する。

```env
NEXT_PUBLIC_ENABLE_MOCK=true
```

この場合だけ、開発用mock資産を読み込む。

## 本番

本番では以下にする。

```env
NEXT_PUBLIC_ENABLE_MOCK=false
```

または未設定にする。
