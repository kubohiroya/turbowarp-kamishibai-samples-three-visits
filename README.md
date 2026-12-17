# 三人の訪問

TurboWarp 紙芝居の作品ソース、ビルド、GitHub Pages の公開設定を管理します。

- [作品の公開ページ](https://kubohiroya.github.io/turbowarp-kamishibai-samples-three-visits/)
- [移行元の Samples コミット](https://github.com/kubohiroya/turbowarp-kamishibai-samples/tree/d316974f90b6bb3e57e20b83cbf6abada5b0597c)
- [App 4.0.68 の公開版](https://github.com/kubohiroya/turbowarp-kamishibai-app/releases/tag/v4.0.68)

## ローカルビルド

`.nvmrc` の Node.js と `package.json` の pnpm を使います。`app-release.json` が指すコミットで App をチェックアウトし、App で `pnpm install --frozen-lockfile` と `pnpm run build:lib` を実行します。

```sh
pnpm install --frozen-lockfile
pnpm fetch:inputs
TURBOWARP_KAMISHIBAI_APP_ROOT=/path/to/verified-app pnpm build
```

`dist/pages/` が公開成果物です。移行時の版付きパスは `site/publication.json` にあります。新版に切り替えるときは、旧版を下の「過去の公開版」の手順で ZIP にして保存します。

## 過去の公開版

過去の公開版は、`legacy/pages-<版ID>` ブランチに残した公開時のスナップショットを `pnpm previous-pages:publish` で ZIP にし、GitHub Release（`pages-<日付>-<ハッシュ>`）に保存します。Pages には現行版と、各公開版の案内ページとメタデータ（`/<版ID>/`・`/<版ID>/metadata.json`）だけを配信し、旧版の URL は案内ページへ転送します。ただし、docs の教材・ガイドやサンプル集のカタログが直接参照している版は、`site/previous-pages.json` の `retainUrl` で Pages に残します。
