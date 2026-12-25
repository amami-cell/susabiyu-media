# データソースと永続化

store-portal の共有データ（店舗メモ `storeNotes`、販促施策台帳 `campaigns`、
その他の編集可能コレクション）は、サーバー側データソースを通じて読み書きします。
データソースは環境変数で切り替えます（`lib/server/datasource.ts`）。

| モード | 環境変数 | 用途 | 永続性 |
|---|---|---|---|
| `mock`（既定） | （なし） | 開発・デモ | プロセス内メモリ。**再起動で消える** |
| `file` | `DATA_SOURCE=file`（任意で `DATA_DIR`） | 自己ホスト／単一プロセス（Docker等） | JSONファイルに保存。再起動後も保持 |
| `http` | `DATA_SOURCE=http` ＋ `API_BASE=https://…` | サーバーレス／外部バックエンド委譲 | バックエンド次第 |

## 本番で永続化を有効にする

### A. 自己ホスト（単一プロセス）: `file` モード
```
DATA_SOURCE=file
DATA_DIR=/var/lib/store-portal   # 省略時はカレント配下 .data/
```
- 書き込みは一時ファイル→`rename` でアトミックに保存（`lib/server/filestore.ts`）。
- 起動時に `DATA_DIR/state.json` を読み込み、無ければシード（`lib/mockData.ts`）から生成。
- **スキーマ追加に強い**：後から新しいコレクションを足しても、既存の保存データを壊さずシードから補完します（既存データは保持）。
- 注意：読み取り専用FSやコールドスタートのサーバーレス環境では使えません（その場合は `http`）。

### B. サーバーレス／外部API: `http` モード
```
DATA_SOURCE=http
API_BASE=https://your-backend.example.com
```
- クライアント・各ページのコードは変更不要。`http` 実装（`lib/server/datasource.ts`）が
  `API_BASE` のエンドポイントへ `getState` / `versions` / `update` / `create` を委譲します。

## 動作確認済み
- `file` モードで作成（`/api/mutate` create）→ `state.json` に保存 → プロセス再起動後も保持、
  を実機確認済み。新規コレクションのシード補完も確認済み。

## データ鮮度
各データソースの最終収集時刻は「データ品質・利益漏れ」ページの**データ鮮度**パネルで確認できます
（`lib/freshness.ts`）。14日以上経過したソースは「要更新」として警告します。
