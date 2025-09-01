# 🌿 温活特化AI抽出システム

**AIが自由入力を解釈して専門家として返す本格版**

温活に関する自由記述を、AIが構造化データに変換し、専門家レベルのアドバイスを提供するLINE Botシステムです。

## ✨ 主要機能

### **🤖 AI抽出器（OpenAI Function Calling）**
- **自由入力解析**: 自然言語を構造化データに変換
- **高精度抽出**: 冷え・疲労・気分・生理周期・リスクフラグを自動判定
- **フォールバック機能**: AIが使えない場合の基本的な抽出ロジック

### **💡 専門家アドバイス生成**
- **即効ケア**: 今日すぐできる改善方法
- **短期ケア**: 今週継続する取り組み
- **注意サイン**: 禁忌・医療機関受診の目安
- **よもぎ蒸し提案**: 体調に応じた最適な施術プラン

### **👤 パーソナライズ機能**
- **初回オンボーディング**: 目的・通知設定・禁忌フラグの設定
- **個別最適化**: ユーザーの目標と体調に合わせたアドバイス
- **継続サポート**: 日々の体調変化の追跡

### **📊 データログ機能**
- **Google Sheets連携**: 会話ログの自動保存
- **統計分析**: 相談内容の分析と改善点の特定
- **セキュリティ**: 環境変数による安全な認証

## 🏗️ システムアーキテクチャ

```
LINE Bot → Webhook → AI抽出器 → アドバイス生成 → データ保存 → 返信
    ↓
OpenAI Function Calling (GPT-3.5-turbo)
    ↓
構造化データ + 専門家アドバイス
    ↓
Google Sheets (ログ保存)
```

### **データ構造**
- **ユーザープロファイル**: 目的・通知設定・禁忌フラグ
- **日次エントリー**: 体調・抽出データ・アドバイス・よもぎ蒸し提案
- **リスク管理**: 発熱・妊娠・急性炎症等の禁忌チェック
- **会話ログ**: スプレッドシートへの自動保存

## 🚀 セットアップ

### 1. 依存関係のインストール
```bash
npm install
```

### 2. 環境変数の設定
`.env`ファイルを作成し、以下の環境変数を設定してください：

```bash
# OpenAI API設定
OPENAI_API_KEY=your_openai_api_key_here

# LINE Bot設定
LINE_CHANNEL_ACCESS_TOKEN=your_line_channel_access_token_here
LINE_CHANNEL_SECRET=your_line_channel_secret_here

# Google Sheets設定（オプション）
GOOGLE_SPREADSHEET_ID=your_google_spreadsheet_id_here
GOOGLE_SERVICE_ACCOUNT_KEY={"type":"service_account","project_id":"your_project_id","private_key_id":"your_private_key_id","private_key":"-----BEGIN PRIVATE KEY-----\nyour_private_key_here\n-----END PRIVATE KEY-----\n","client_email":"your_client_email","client_id":"your_client_id","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_x509_cert_url":"your_client_x509_cert_url"}

# サーバー設定
PORT=3000
NODE_ENV=production
```

**⚠️ セキュリティ重要事項:**
- `.env`ファイルは絶対にGitにコミットしないでください
- APIキーは機密情報です。公開リポジトリにアップロードしないでください
- 本番環境では、環境変数を適切に管理してください

### 3. ローカル開発サーバーの起動
```bash
npm start
```

### 4. ngrokで外部公開（LINE Botテスト用）
```bash
npx ngrok http 3000
```

## 🚀 Vercelデプロイ

### 1. Vercel CLIのインストール
```bash
npm i -g vercel
```

### 2. Vercelにログイン
```bash
vercel login
```

### 3. プロジェクトをデプロイ
```bash
vercel
```

### 4. 環境変数の設定（Vercel Dashboard）
Vercel Dashboardで以下の環境変数を設定してください：

- `OPENAI_API_KEY`
- `LINE_CHANNEL_ACCESS_TOKEN`
- `LINE_CHANNEL_SECRET`
- `GOOGLE_SPREADSHEET_ID` (オプション)
- `GOOGLE_SERVICE_ACCOUNT_KEY` (オプション)

### 5. 自動デプロイの設定
GitHubリポジトリと連携することで、プッシュ時に自動デプロイされます。

## 🔧 技術仕様

### **AI抽出器（ai-extractor.js）**
- **OpenAI Function Calling**: 構造化データ抽出の高精度化
- **フォールバック抽出**: 基本的なキーワードベース抽出
- **禁忌チェック**: よもぎ蒸しの安全性確保

### **会話フロー管理（conversation-flow.js）**
- **状態管理**: 6ステップの会話フロー制御
- **テンプレート化**: 選択肢ベースの分かりやすい会話
- **データ保存**: セッション情報の管理

### **メインアプリケーション（app.js）**
- **Webhook処理**: LINE Botからのメッセージ受信
- **データ管理**: メモリ内ストレージ（本格版ではFirestore等）
- **LINE Bot統合**: メッセージ返信・エラーハンドリング

### **データログ（sheets-logger.js）**
- **Google Sheets API**: 会話ログの自動保存
- **統計機能**: 相談内容の分析
- **エラーハンドリング**: API認証失敗時の適切な処理

### **データ構造（data-structures.js）**
- **型定義**: ユーザープロファイル・日次エントリー
- **よもぎ蒸しロジック**: 推奨条件・分数設定・ハーブブレンド
- **リスク管理**: 禁忌フラグ・安全基準

## 📊 API エンドポイント

### **ヘルスチェック**
```bash
GET /health
```

### **統計情報取得**
```bash
GET /sheets-stats
```

### **LINE Webhook**
```bash
POST /webhook
```

## 🔍 トラブルシューティング

### **Google Sheets API認証エラー**
- 環境変数`GOOGLE_SERVICE_ACCOUNT_KEY`が正しく設定されているか確認
- サービスアカウントキーのJSON形式が正しいか確認
- スプレッドシートの共有設定を確認

### **LINE Bot応答なし**
- `LINE_CHANNEL_ACCESS_TOKEN`と`LINE_CHANNEL_SECRET`を確認
- Webhook URLが正しく設定されているか確認
- VercelのデプロイURLが最新か確認

### **OpenAI API エラー**
- `OPENAI_API_KEY`が有効か確認
- API使用量制限に達していないか確認
- モデル名が正しいか確認（`gpt-3.5-turbo`）

## 📈 パフォーマンス最適化

- **レスポンス速度**: GPT-3.5-turbo使用で高速化
- **エラーハンドリング**: 各APIの失敗時の適切な処理
- **メモリ管理**: セッション情報の適切なクリーンアップ
- **スケーラビリティ**: Vercelのサーレスアーキテクチャ

## 🤝 貢献

プルリクエストやイシューの報告を歓迎します！

## 📄 ライセンス

MIT License
