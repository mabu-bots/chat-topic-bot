# 📜 変更履歴

## Unreleased

### 変更

- 再設計: レイヤー分割 (config/platform/domain/discord)、TIMEZONE 環境変数化 (既定 Asia/Tokyo)、定期投稿の有効化フラグ `SCHEDULED_POSTS_ENABLED` (既定 off) 導入、構造化ログと graceful shutdown、公開可能化 (個人インフラ情報の除去)。コマンド・文面・状態ファイル形式は従来どおり。

## v1.0.0（2026-11-28）

### 追加

- ワンコマンドビルド（`build.sh` / `build.bat`）
- プレゼンス・サイクルの単体テスト（5件）と、コマンド定義・状態検証の単体テスト（テスト合計 51 件）
- CI ワークフロー（`ci.yml`）と Dependabot 設定、開発フロー文書（`CONTRIBUTING.md`、`DESIGN.md`）

### 変更

- 統一開発フローに沿ってゼロから再実装した（旧 v1.0.1）。機能・コマンド定義・お題バンク（7カテゴリ 109 件）・状態ファイル形式は旧本番と一致を確認済み
- ツールチェーンを fleet 標準に更新（discord.js ^14.28.1、TypeScript 7.0.2、Prettier 3.10.1 など）
- コメント規約をバナーヘッダー形式に統一し、旧 index.ts に残っていた陳腐化コメント（プレゼンスの旧形式の説明）を実態に合わせて修正
