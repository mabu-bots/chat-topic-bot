# 雑談お題 Bot（chat-topic-bot）

内蔵のお題バンク (100 件以上) からランダムにお題を出し、登録したチャンネルには毎日決まった時刻に「今日のお題」を自動投稿する Discord Bot です。メンバーがお題を追加することもできます。

## 機能

- **その場でお題**: `/topic` でランダムなお題を 1 つ投稿。直近に出たお題は避けます (プールを使い切ったら履歴をリセット)。
- **毎日の自動投稿**: `/topic-set` で登録したチャンネルに、毎日指定時刻 (`TIMEZONE` 基準、既定 Asia/Tokyo) に「今日のお題」を投稿。Bot が時刻後に起動した場合も、その日まだ投稿していなければ投稿します。
- **お題の追加**: メンバーが `/topic-add` でお題を追加可能。追加者名も記録されます。
- **状況確認**: `/topic-list` で投稿先の登録状況とお題の総数を表示。

## コマンド

| コマンド | 権限 | 内容 |
| --- | --- | --- |
| `/topic` | 全員 | ランダムなお題を 1 つ投稿する |
| `/topic-set [time]` | サーバー管理 (ManageGuild) | このチャンネルを毎日の投稿先に登録する。`time` は `21:00` 形式 (既定 21:00) |
| `/topic-add <text>` | 全員 | お題を追加する (最大 200 文字、サーバーあたり最大 100 件)。メンション記法を含むお題は追加できない |
| `/topic-remove <text>` | サーバー管理 (ManageGuild) | 追加されたお題を本文 (完全一致) または ID で削除する |
| `/topic-list` | 全員 | 登録状況とお題の総数を表示する (自分にだけ見える返信) |

## セットアップ (クイックスタート)

前提: Node.js 22 以上。

1. [Discord 開発者ポータル](https://discord.com/developers/applications) で
   アプリケーションを作成し、Bot を追加します。**特権インテントは不要**です
   (Guilds インテントのみで動作します)。
2. Bot をサーバーへ招待します。スコープは `bot` と `applications.commands`、
   権限は「メッセージを送信」が必要です。
3. `.env.example` を `.env` にコピーし、`DISCORD_TOKEN` と `CLIENT_ID` を
   設定します。開発中は `GUILD_ID` を設定するとコマンド登録が即時反映されます。
4. 起動します。コマンドは起動時に自動登録されます。

```bash
npm ci
npm run build
npm start
```

登録だけを先に行いたい場合は `npm run deploy` が使えます。

> **定期投稿は既定で無効です。** 有効化するには `.env` に
> `SCHEDULED_POSTS_ENABLED=true` を設定してください。投稿先チャンネルは
> コマンドで登録したものが状態ファイルに保存されます (ハードコードなし)。

### 環境変数

| 変数 | 必須 | 内容 |
| --- | --- | --- |
| `DISCORD_TOKEN` | ○ | Discord Bot のトークン |
| `CLIENT_ID` | ○ | アプリケーション (Bot) のクライアント ID |
| `GUILD_ID` | - | 設定すると、そのサーバーにだけコマンドを即時登録する (開発用) |
| `STATE_PATH` | - | 状態ファイルのパス。既定 `data/state.json` |
| `TIMEZONE` | - | 定期投稿・日時解釈のタイムゾーン (IANA 名)。既定 `Asia/Tokyo` |
| `SCHEDULED_POSTS_ENABLED` | - | 定期投稿の有効化フラグ。既定 `false` (勝手に投稿しない)。`true` で有効化 |
| `LOG_LEVEL` | - | `debug` / `info` / `warn` / `error`。既定 `info` |

## 常駐 (任意)

pm2 テンプレートは `deploy/ecosystem.config.cjs`、systemd ユニットは
`deploy/` 配下にあります。実値は含みません。`deploy/` のパスを環境に
合わせて調整してください。

```bash
pm2 start deploy/ecosystem.config.cjs
```

## 仕様メモ

- 状態は `data/state.json` (`STATE_PATH` で変更可) に原子的に保存します
  (tmp ファイル + rename)。破損時は元ファイルを退避して空の状態で起動します。
- 日付・時刻の判定は `TIMEZONE` (既定 `Asia/Tokyo`) 基準です。実行環境の
  タイムゾーンには依存しません。
- READY が 120 秒以上来ない場合はプロセスを終了し、プロセス管理ツールの
  再起動に委ねます (READY ウォッチドッグ)。
- プレゼンスは Playing で 1 分ごとに経過時間と現在時刻を交互表示します。
- スラッシュコマンドの実行ごとに標準出力へ 1 行のメタ情報を残します
  (入力テキストの内容は記録しません)。
- SIGINT / SIGTERM でタイマーを止めて正常終了します。

- 投稿先チャンネルが削除された・権限がない等、恒常的に投稿できない登録は
  自動で解除されます (一時的な失敗は次回チェックで再試行)。
- 投稿は at-least-once です: 送信成功と「投稿済み」保存の間にクラッシュ
  すると、その日のお題がもう一度投稿されることがあります。
- メンション注入対策として全送信でメンションは発火しません
  (`allowedMentions: { parse: [] }`)。

## 既存環境からの移行


- 旧環境変数名 (`DISCORD_TOKEN` / `CLIENT_ID` / `GUILD_ID` / `STATE_PATH` 等)
  はそのまま使えます。新規変数は追加のみです。
- **移行時に必須の追加設定**: 定期投稿を従来どおり動かすには
  `SCHEDULED_POSTS_ENABLED=true` を設定してください (未設定だと投稿は
  始まりません)。`TIMEZONE` は未設定で従来どおり `Asia/Tokyo` です。
- 状態ファイル形式は従来と同一です。既存の `data/state.json` をそのまま
  配置すれば変換なしで読み込めます。移行前にバックアップを取ってください。

## 開発

```bash
npm ci
npm run typecheck
npm test
npm run check   # レイヤー境界 + 公開スキャン + フォーマット
```

パリティ (従来機能との一致) の確認方法は [docs/parity.md](docs/parity.md)
を参照してください。ライセンスは [LICENSE](LICENSE) を参照してください。
