# Parity checklist — chat-topic-bot

| 項目 | 状態 | 検証 |
| --- | --- | --- |
| `/topic` `/topic-set` `/topic-add` `/topic-remove` `/topic-list` (5コマンド、オプション・説明・権限) | 維持 | parity fixture 完全一致 + commands テスト |
| お題バンク (7カテゴリ、100件以上) と重複回避ピッカー | 維持 | 文字列カタログ + topics/picker テスト |
| 毎日の自動投稿 (登録時刻・最終投稿日・at-least-once・恒常エラー時の登録解除) | 維持 (有効化フラグ追加) | schedule/store テスト + timezone テスト |
| 追加お題 (上限・メンション禁止・重複禁止・削除) | 維持 | commands/store テスト |
| プレゼンス・サイクル / READY ウォッチドッグ / 実行ログ | 維持 | presence/watchdog/execution-log テスト |
| 状態ファイル形式 (`channels`/`addedTopics`/`recentHistory`/`nextAddedSeq`) | 維持 | store テスト |

## 検証方法

- `tests/fixtures/parity.json` は従来実装 (original) から抽出した
  コマンド定義 JSON と、日本語ユーザー向け文字列カタログです。
  `tests/parity.test.ts` が (1) コマンド定義の完全一致、(2) 文字列
  カタログの全件が現行ソースに存在すること、を機械的に検証します。
- 従来テストは全件移植し、インポートパスだけ新レイヤーに合わせました。
- 状態ファイル形式は不変です。既存 `data/state.json` を変換なしで
  読み込めます (ストアのテストで形式互換を確認)。

## 意図的な変更点 (再設計)

- 定期投稿は `SCHEDULED_POSTS_ENABLED=true` を設定するまで始まらない
  (安全な既定値)。移行時はこの設定が必須です。
- タイムゾーンは `TIMEZONE` で変更可能 (既定 `Asia/Tokyo` で従来どおり)。
  コマンド説明文中の「日本時間」等の表記はパリティのため従来どおりです。
- 構造化ログ (`LOG_LEVEL`) と SIGINT/SIGTERM での graceful shutdown を追加。
  実行ログ `[exec]` の形式は従来どおりです。
- 個人インフラ情報 (稼働先・コミュニティ名等) を文書・コードから除去。
  ハードコードされたギルド/チャンネル/ユーザー ID は元々ありませんでした
  (投稿先はコマンド登録 + 状態ファイル、ギルド指定は `GUILD_ID` env)。
