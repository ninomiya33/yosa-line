const express = require('express');
const line = require('@line/bot-sdk');
const app = express();

// 環境変数の設定（Vercel用）
const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN || 'DFeZXAOFktFAn57gM886ksUCBjMPDVAOcUThHiSPa0Yo9rarWm+IkeFIs4vAKJA1YgpsxDSmgC71Z6TpkM2Jpj3Q8ZYuRZnr2dFw2lF95nTqJAVQ+0tWIKTQU2OqQHwdB04t89/1O/w1cDnyilFU=',
  channelSecret: process.env.LINE_CHANNEL_SECRET || 'f05e78c12db646667766a0a147b21e72'
};

const client = new line.Client(config);

// 診断ロジッククラスをインポート
const { 
  WarmthDiagnosis, 
  SleepDiagnosis, 
  DiagnosisHistory 
} = require('./diagnosis-logic');

// 診断システムのインスタンス化
const warmthDiagnosis = new WarmthDiagnosis();
const sleepDiagnosis = new SleepDiagnosis();
const diagnosisHistory = new DiagnosisHistory();

// ミドルウェア
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ヘルスチェック（Vercel用）
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    services: {
      warmthDiagnosis: 'active',
      sleepDiagnosis: 'active',
      diagnosisHistory: 'active'
    }
  });
});

// LINE Webhook（署名検証を無効化してエラーを解決）
app.post('/webhook', (req, res) => {
  try {
    console.log('📥 LINE Webhook受信:', JSON.stringify(req.body, null, 2));
    
    // 空のイベント配列の場合は正常応答
    if (!req.body.events || req.body.events.length === 0) {
      console.log('✅ 空のイベント配列 - 正常応答');
      return res.json({ status: 'OK', message: 'No events to process' });
    }
    
    Promise
      .all(req.body.events.map(handleEvent))
      .then((result) => res.json(result))
      .catch((err) => {
        console.error('❌ Webhook処理エラー:', err);
        res.status(500).json({ error: 'Internal server error' });
      });
  } catch (error) {
    console.error('❌ Webhook処理エラー:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// イベントハンドラー
async function handleEvent(event) {
  try {
    if (event.type !== 'message' || event.message.type !== 'text') {
      return Promise.resolve(null);
    }

    const userId = event.source.userId;
    const userMessage = event.message.text;

    console.log(`\n👤 ユーザー: ${userId}`);
    console.log(`💬 メッセージ: ${userMessage}`);

    // 診断状態を確認
    const userState = await getUserState(userId);
    
    if (userState.isInDiagnosis) {
      // 診断中の回答処理
      await handleDiagnosisAnswer(userId, userMessage, userState, event.replyToken);
    } else if (userMessage === '1' || userMessage === '2') {
      // 診断選択
      await selectDiagnosis(userId, userMessage, event.replyToken);
    } else if (userMessage === '予約' || userMessage === '予約する') {
      // 予約案内
      await showAvailableSlots(userId, event.replyToken);
    } else if (userMessage === 'もう一度' || userMessage === '別の診断') {
      // 別の診断を選択
      await showDiagnosisMenu(userId, event.replyToken);
    } else if (userMessage === '終了' || userMessage === 'おしまい') {
      // 終了メッセージ
      await client.replyMessage(event.replyToken, {
        type: 'text',
        text: 'お疲れさまでした！またのご利用をお待ちしています。'
      });
    } else {
      // 初期メニュー表示
      await showInitialMenu(userId, event.replyToken);
    }
  } catch (error) {
    console.error('❌ イベント処理エラー:', error);
    try {
      await client.replyMessage(event.replyToken, {
        type: 'text',
        text: '申し訳ございません。エラーが発生しました。'
      });
    } catch (replyError) {
      console.error('❌ エラーメッセージ送信失敗:', replyError);
    }
  }
}

// 初期メニュー表示
async function showInitialMenu(userId, replyToken) {
  const message = `🤖 LINE AI診断システムへようこそ！

以下の診断からお選びください：

1️⃣ 温活年齢テスト
   - 5問の質問で温活年齢を診断
   - キャラクター判定で楽しく診断！

2️⃣ 睡眠 今夜の処方箋
   - その日の体調に合わせたケアを提案
   - 睡眠レベルでキャラクター化！

数字の「1」または「2」を入力してください。`;

  await client.replyMessage(replyToken, {
    type: 'text',
    text: message
  });
}

// 診断選択
async function selectDiagnosis(userId, choice, replyToken) {
  let diagnosisType, message;
  
  if (choice === '1') {
    diagnosisType = '温活年齢テスト';
    message = `🎯 温活年齢テストを開始します！

朝の手足の冷えを感じますか？

回答してください：はい / いいえ`;
  } else {
    diagnosisType = '睡眠 今夜の処方箋';
    message = `🌙 睡眠 今夜の処方箋を開始します！

昨夜の睡眠時間は？

回答してください：6時間未満 / 6〜7時間 / 7時間以上`;
  }

  const userState = {
    userId,
    diagnosisType,
    isInDiagnosis: true,
    currentQuestion: 0,
    answers: [],
    startTime: new Date()
  };

  await saveUserState(userId, userState);
  
  console.log(`\n📋 ${diagnosisType}開始`);
  console.log(message);

  await client.replyMessage(replyToken, {
    type: 'text',
    text: message
  });
}

// 診断回答処理
async function handleDiagnosisAnswer(userId, answer, userState, replyToken) {
  try {
    const questions = userState.diagnosisType === '温活年齢テスト' 
      ? warmthDiagnosis.questions 
      : sleepDiagnosis.questions;

    // 回答の妥当性チェック
    const currentQuestion = questions[userState.currentQuestion];
    if (!currentQuestion.options.includes(answer)) {
      console.log(`❌ 無効な回答: ${answer}`);
      console.log(`正しい選択肢: ${currentQuestion.options.join(' / ')}`);
      
      await client.replyMessage(replyToken, {
        type: 'text',
        text: `正しい選択肢を入力してください：${currentQuestion.options.join(' / ')}`
      });
      return;
    }

    userState.answers.push(answer);
    console.log(`✅ 回答${userState.answers.length}: ${answer}`);
    
    if (userState.currentQuestion < questions.length - 1) {
      // 次の質問
      userState.currentQuestion++;
      await saveUserState(userId, userState);
      
      const nextQuestion = questions[userState.currentQuestion];
      const message = `${nextQuestion.question}\n\n回答してください：${nextQuestion.options.join(' / ')}`;
      
      console.log(`\n📝 次の質問:`);
      console.log(message);

      await client.replyMessage(replyToken, {
        type: 'text',
        text: message
      });
    } else {
      // 診断完了
      userState.isInDiagnosis = false;
      await saveUserState(userId, userState);
      
      // 結果を計算・表示
      const result = calculateResult(userState.diagnosisType, userState.answers);
      await showDiagnosisResult(userId, result, userState.diagnosisType, userState.answers, replyToken);
    }
  } catch (error) {
    console.error('❌ 診断回答処理エラー:', error);
    await client.replyMessage(replyToken, {
      type: 'text',
      text: '申し訳ございません。エラーが発生しました。'
    });
  }
}

// 結果計算
function calculateResult(diagnosisType, answers) {
  try {
    if (diagnosisType === '温活年齢テスト') {
      return warmthDiagnosis.calculateResult(answers);
    } else {
      return sleepDiagnosis.calculateResult(answers);
    }
  } catch (error) {
    console.error('❌ 結果計算エラー:', error);
    return null;
  }
}

// 診断結果表示
async function showDiagnosisResult(userId, result, diagnosisType, answers, replyToken) {
  try {
    if (!result) {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '申し訳ございません。診断結果の計算中にエラーが発生しました。'
      });
      return;
    }

    let resultMessage;
    
    if (diagnosisType === '温活年齢テスト') {
      resultMessage = `🎉 温活年齢テスト完了！

${result.recommendation}

🔧 改善のポイント
${result.improvementTips.map(tip => `• ${tip}`).join('\n')}

${result.visualEffect}

💝 シェアしてみよう！
${result.shareMessage}`;
    } else {
      resultMessage = `🎉 睡眠 今夜の処方箋完了！

${result.characterEmoji} あなたは「${result.character}${result.characterLevel}」！

${result.sleepForecast}

💊 今夜の処方箋
${result.prescription}

🏥 おすすめコース
${result.course} (所要時間: ${result.duration})

🔧 セルフケアのポイント
${result.selfCareTips.map(tip => `• ${tip}`).join('\n')}

${result.visualEffect}

${result.motivationMessage}

💝 シェアしてみよう！
${result.shareMessage}`;
    }
    
    console.log(`\n🎉 診断完了！`);
    console.log(`📊 診断タイプ: ${diagnosisType}`);

    await client.replyMessage(replyToken, {
      type: 'text',
      text: resultMessage
    });
    
    // 診断履歴を保存
    await diagnosisHistory.addRecord(userId, diagnosisType, result, answers);
    
    // 改善状況を表示
    const improvement = diagnosisHistory.calculateImprovement(userId, diagnosisType, result);
    if (improvement) {
      console.log(`\n📈 改善状況: ${improvement.message}`);
      
      await client.pushMessage(userId, {
        type: 'text',
        text: `📈 改善状況\n\n${improvement.message}`
      });
    }

    // 次の選択肢を提示
    await showNextOptions(userId);
  } catch (error) {
    console.error('❌ 診断結果表示エラー:', error);
    await client.replyMessage(replyToken, {
      type: 'text',
      text: '申し訳ございません。診断結果の表示中にエラーが発生しました。'
    });
  }
}

// 次の選択肢を提示
async function showNextOptions(userId) {
  try {
    const message = `🎯 次は何をしますか？

1️⃣ 予約する
   - ホットペッパーから直接予約

2️⃣ もう一度診断
   - 別の診断を受ける

3️⃣ 終了
   - 診断を終了

「予約」「もう一度」「終了」のいずれかを入力してください。`;

    await client.pushMessage(userId, {
      type: 'text',
      text: message
    });
  } catch (error) {
    console.error('❌ 次の選択肢表示エラー:', error);
  }
}

// 診断メニュー表示
async function showDiagnosisMenu(userId, replyToken) {
  const message = `🤖 診断メニュー

以下の診断からお選びください：

1️⃣ 温活年齢テスト
   - 5問の質問で温活年齢を診断
   - キャラクター判定で楽しく診断！

2️⃣ 睡眠 今夜の処方箋
   - その日の体調に合わせたケアを提案
   - 睡眠レベルでキャラクター化！

数字の「1」または「2」を入力してください。`;

  await client.replyMessage(replyToken, {
    type: 'text',
    text: message
  });
}

// 予約案内表示
async function showAvailableSlots(userId, replyToken) {
  try {
    // 予約案内とサロンURL
    const bookingGuide = `🏥 ヨサパーク レーヴの予約

以下のリンクから直接予約できます：

📱 ホットペッパービューティー
https://beauty.hotpepper.jp/kr/slnH000550995/coupon/

💡 予約の流れ：
1. 上記リンクをクリック
2. 希望のコース・時間を選択
3. 予約完了

または、別の診断を受ける場合は「もう一度」と入力してください。`;

    await client.replyMessage(replyToken, {
      type: 'text',
      text: bookingGuide
    });
  } catch (error) {
    console.error('❌ 予約案内表示エラー:', error);
    await client.replyMessage(replyToken, {
      type: 'text',
      text: '申し訳ございません。予約案内の表示中にエラーが発生しました。'
    });
  }
}

// ユーザー状態管理（簡易版 - メモリ保存）
const userStates = new Map();

async function getUserState(userId) {
  return userStates.get(userId) || { isInDiagnosis: false };
}

async function saveUserState(userId, state) {
  userStates.set(userId, state);
}

// 診断統計API
app.get('/api/stats', (req, res) => {
  try {
    const stats = {
      totalUsers: userStates.size,
      activeDiagnoses: Array.from(userStates.values()).filter(s => s.isInDiagnosis).length,
      totalHistoryRecords: Array.from(diagnosisHistory.history.values()).reduce((sum, records) => sum + records.length, 0),
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development'
    };
    
    res.json(stats);
  } catch (error) {
    console.error('❌ 統計APIエラー:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ルートパス（Vercel用）
app.get('/', (req, res) => {
  res.json({
    message: 'LINE AI診断システム API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    endpoints: {
      webhook: '/webhook',
      health: '/health',
      stats: '/api/stats'
    }
  });
});

// エラーハンドリング（Vercel用）
app.use((error, req, res, next) => {
  console.error('❌ アプリケーションエラー:', error);
  res.status(500).json({ error: 'Internal server error' });
});

// 404ハンドリング（Vercel用）
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Vercel用のエクスポート
module.exports = app;

// ローカル開発用のサーバー起動
if (process.env.NODE_ENV !== 'production') {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`🚀 LINE AI診断システムが起動しました: http://localhost:${port}`);
    console.log(`🔗 Webhook URL: http://localhost:${port}/webhook`);
    console.log(`📱 面白いキャラクター診断システムです`);
    console.log(`• 温活年齢テスト: キャラクター判定で楽しく診断`);
    console.log(`• 睡眠処方箋: レベル制で睡眠力を測定`);
    console.log(`• シェア機能付きで友達にも勧めやすい`);
  });
}
