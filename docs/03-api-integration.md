# 03 API Integration

## 使うAPI

- GET /v1/me/units
- GET /v1/me/spheres

## 取得データの扱い

`/me/units` は所持ユニットIDの一覧。

`/me/spheres` は所持スフィアIDの一覧。

MVPではID先頭1文字からレアリティを判定する。

```txt
1: コモン
2: アンコモン
3: レア
4: エピック
5: レジェンダリー
```

スフィアは9桁以上を神器として暫定判定する。

## 後で差し替える場所

`src/dev/local-storage-demo/mockAssets.ts` を実API取得結果に置き換える。

画像、名称、属性などを取得できるAPIまたはマスターデータが使える場合は、`src/features/game/assets.ts` で補完する。
