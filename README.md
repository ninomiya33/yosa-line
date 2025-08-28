# LINE AI診断システム

温活年齢テストと睡眠処方箋を提供するLINE Botシステムです。キャラクター性のある診断結果で、ユーザーの健康意識向上をサポートします。

## 🌟 特徴

### 温活年齢テスト
- **5問の質問**で温活年齢を診断
- **キャラクター判定**：ぽかぽか温泉卵🥚、冷えカメさん🐢、燃えるサウナライオン🦁
- スコアに基づく改善提案とコース推薦

### 睡眠 今夜の処方箋
- **3問の質問**でその日の体調を診断
- **レベル制キャラクター**：おやすみ忍者🥷、ねむりの勇者⚔️、睡眠回復戦士🛡️
- 睡眠予報と今夜の処方箋を提供

### 共通機能
- シェア機能付きで友達にも勧めやすい
- 診断履歴の保存と改善状況の追跡
- ホットペッパーからの直接予約案内

## 🚀 デプロイ方法

### Vercelでのデプロイ（推奨）

1. **GitHubにプッシュ**
   ```bash
   git add .
   git commit -m "Initial commit: LINE AI診断システム"
   git push origin main
   ```

2. **Vercelでデプロイ**
   - [Vercel](https://vercel.com)にアクセス
   - GitHubリポジトリをインポート
   - 環境変数を設定：
     ```
     LINE_CHANNEL_ACCESS_TOKEN=your_line_channel_access_token
     LINE_CHANNEL_SECRET=your_line_channel_secret
     NODE_ENV=production
     ```

3. **LINE Developers Consoleで設定**
   - Webhook URL: `https://your-app.vercel.app/webhook`
   - Webhookの利用: 有効

### ローカル開発

1. **依存関係のインストール**
   ```bash
   npm install
   ```

2. **環境変数の設定**
   ```bash
   cp env.example .env.local
   # .env.localファイルを編集してLINE Botのトークンを設定
   ```

3. **サーバーの起動**
   ```bash
   npm run dev
   ```

4. **ngrokで外部公開（LINE Botテスト用）**
   ```bash
   npx ngrok http 3000
   ```

## 📁 ファイル構成

```
├── app.js                 # メインアプリケーション（Vercel用）
├── diagnosis-logic.js     # 診断ロジッククラス
├── package.json           # 依存関係とスクリプト
├── vercel.json           # Vercel設定
├── .gitignore            # Git除外設定
├── README.md             # このファイル
└── env.example           # 環境変数テンプレート
```

## 🔧 技術スタック

- **Node.js** - サーバーサイド
- **Express.js** - Webフレームワーク
- **LINE Bot SDK** - LINE API統合
- **Vercel** - ホスティング・デプロイ

## 📱 使用方法

1. **LINE Botを友達追加**
2. **診断開始**：数字の「1」または「2」を入力
3. **質問に回答**：表示される選択肢から選択
4. **結果確認**：キャラクター判定と改善提案を確認
5. **次のアクション**：予約、別の診断、または終了

## 🌐 API エンドポイント

- `GET /` - アプリケーション情報
- `GET /health` - ヘルスチェック
- `GET /api/stats` - 診断統計
- `POST /webhook` - LINE Webhook

## 🔒 環境変数

| 変数名 | 説明 | 必須 |
|--------|------|------|
| `LINE_CHANNEL_ACCESS_TOKEN` | LINE Channel Access Token | ✅ |
| `LINE_CHANNEL_SECRET` | LINE Channel Secret | ✅ |
| `NODE_ENV` | 環境設定（production/development） | ❌ |

## 📊 診断結果例

### 温活年齢テスト
```
🥚 あなたは「ぽかぽか温泉卵タイプ」

理想的な温活状態！体の芯まで温まっています

🎯 温活年齢: 実年齢−5歳
📊 スコア: 1/5点
🏥 おすすめ: メンテナンス温活コース

あなたは温活の達人！この調子で健康をキープしましょう！
```

### 睡眠処方箋
```
⚔️ あなたは「ねむりの勇者Lv2」！

☁️ 睡眠予報: 少し改善の余地あり → 温活で晴れに変えよう！

💊 今夜の処方箋
30分ショート温活で巡り改善

🏥 おすすめコース
ショート温活コース (所要時間: 30分)
```

## 🚨 トラブルシューティング

### よくある問題

1. **Webhook検証エラー**
   - 環境変数が正しく設定されているか確認
   - LINE Developers Consoleの設定を確認

2. **ビルドエラー**
   - Node.js 18以上を使用
   - 依存関係が正しくインストールされているか確認

3. **診断結果が表示されない**
   - ログを確認してエラーの詳細を把握
   - 診断ロジッククラスの動作を確認

## 📞 サポート

問題が発生した場合や、追加の機能が必要でしたら、お気軽にお声がけください。

## 📄 ライセンス

MIT License

## 🙏 謝辞

このプロジェクトは、LINE Bot APIとVercelの技術を活用して作成されています。
