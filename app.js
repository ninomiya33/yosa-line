// 環境変数の読み込み
require('dotenv').config();

const express = require('express');
const line = require('@line/bot-sdk');
const { AIExtractor } = require('./ai-extractor');
const { v4: uuidv4 } = require('uuid');
const ConversationFlowManager = require('./conversation-flow');

const app = express();

// LINE Bot設定
const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN || 'DFeZXAOFktFAn57gM886ksUCBjMPDVAOcUThHiSPa0Yo9rarWm+IkeFIs4wfx7nHn9ZQWKo2ourXBp4Y7vAKJA1YgpsxDSmgC71Z6TpkM2Jpj3Q8ZYuRZnr2dFw2lF95nTqJAVQ+0tWIKTQU2OqQHwdB04t89/1O/w1cDnyilFU=',
  channelSecret: process.env.LINE_CHANNEL_SECRET || 'f05e78c12db646667766a0a147b21e72'
};

const client = new line.Client(config);
const aiExtractor = new AIExtractor();
const conversationFlow = new ConversationFlowManager();

// メモリ内データストレージ（本格版ではFirestore等に置き換え）
const userProfiles = new Map();
const dailyEntries = new Map();
const conversationSessions = new Map();

// スプレッドシートの初期化
const SheetsLogger = require('./sheets-logger.js');
const sheetsLogger = new SheetsLogger();

// アプリケーション起動時にスプレッドシートのヘッダーを設定
setTimeout(async () => {
  try {
    await sheetsLogger.setupHeaders();
    console.log('✅ スプレッドシートの初期化が完了しました');
  } catch (error) {
    console.error('❌ スプレッドシート初期化エラー:', error);
  }
}, 2000);

// ミドルウェア
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));

// LINE Webhook
app.post('/webhook', async (req, res) => {
  try {
    const events = req.body.events;
    
    if (!events || events.length === 0) {
      console.log('📥 LINE Webhook受信: 空のイベント配列');
      console.log('✅ 空のイベント配列 - 正常応答');
      return res.sendStatus(200);
    }

    console.log('📥 LINE Webhook受信:', JSON.stringify(req.body, null, 2));

    // 各イベントを処理
    await Promise.all(events.map(handleEvent));
    
    res.sendStatus(200);
  } catch (error) {
    console.error('❌ Webhook処理エラー:', error);
    res.sendStatus(500);
  }
});

// イベント処理
async function handleEvent(event) {
  try {
    if (event.type === 'message' && event.message.type === 'text') {
      const userId = event.source.userId;
      const message = event.message.text;
      
      console.log(`👤 ユーザー: ${userId}`);
      console.log(`💬 メッセージ: ${message}`);
      
      await handleUserMessage(userId, message, event.replyToken);
    }
  } catch (error) {
    console.error('❌ イベント処理エラー:', error);
  }
}

// ユーザーメッセージ処理
async function handleUserMessage(userId, message, replyToken) {
  try {
    console.log(`💬 メッセージ処理開始: ${userId}`);
    
    // 新しい会話フローシステムを使用（オンボーディング不要）
    await processConversationFlow(userId, message, replyToken);
    
    console.log(`✅ メッセージ処理完了: ${userId}`);
    
  } catch (error) {
    console.error('❌ メッセージ処理エラー:', error);
    
    try {
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '申し訳ございません。現在システムに問題が発生しています。しばらく時間をおいてから再度お試しください。'
      });
    } catch (replyError) {
      console.error('❌ エラーメッセージ送信失敗:', replyError);
    }
  }
}

// 初回オンボーディング処理
async function handleOnboarding(userId, message, replyToken) {
  const userProfile = getUserProfile(userId);
  
  if (!userProfile.onboardingStep) {
    // ステップ1: 目的選択
    userProfile.onboardingStep = 'goals';
    userProfile.goals = [];
    
    await client.replyMessage(replyToken, {
      type: 'text',
      text: `温活AIへようこそ！🎉

まず、あなたの目的を教えてください。
以下の項目から当てはまるものを選んでください：

1️⃣ 冷え性の改善
2️⃣ 睡眠の質向上
3️⃣ 生理痛の軽減
4️⃣ むくみの解消

番号で答えてください（例：1,3）`
    });
    
    updateUserProfile(userId, userProfile);
    return true;
  }
  
  if (userProfile.onboardingStep === 'goals') {
    // 目的の解析
    const goals = parseGoals(message);
    if (goals.length > 0) {
      userProfile.goals = goals;
      userProfile.onboardingStep = 'notification';
      
      await client.replyMessage(replyToken, {
        type: 'text',
        text: `目的を設定しました！✨

次に、通知の頻度を選んでください：

1️⃣ 毎日（朝9時・夜9時）
2️⃣ 週2回（月・木）
3️⃣ 週1回（月曜日）

番号で答えてください。`
      });
      
      updateUserProfile(userId, userProfile);
      return true;
    }
  }
  
  if (userProfile.onboardingStep === 'notification') {
    // 通知設定の解析
    const notifyPref = parseNotificationPreference(message);
    if (notifyPref) {
      userProfile.notifyPref = notifyPref;
      userProfile.onboardingStep = 'flags';
      
      await client.replyMessage(replyToken, {
        type: 'text',
        text: `通知設定を完了しました！🔔

最後に、以下の項目で当てはまるものがあれば教えてください：

1️⃣ 妊娠中
2️⃣ 産後6ヶ月以内
3️⃣ 高血圧
4️⃣ 皮膚疾患・炎症
5️⃣ 該当なし

番号で答えてください（例：1,3 または 5）`
      });
      
      updateUserProfile(userId, userProfile);
      return true;
    }
  }
  
  if (userProfile.onboardingStep === 'flags') {
    // フラグ設定の解析
    const flags = parseFlags(message);
    userProfile.flags = flags;
    userProfile.initialized = true;
    userProfile.onboardingStep = null;
    userProfile.createdAt = new Date();
    
    await client.replyMessage(replyToken, {
      type: 'text',
      text: `オンボーディング完了です！🎉

これで温活AIがあなた専用のアドバイスを提供できるようになりました。

今日の体調を自由に教えてください。
例：「手足が冷たくて、PMSで気分が落ち気味。眠りも浅かった」`
    });
    
    updateUserProfile(userId, userProfile);
    return true;
  }
  
  return false;
}

// 目的の解析
function parseGoals(message) {
  const goals = [];
  const goalMap = {
    '1': '冷え性の改善',
    '2': '睡眠の質向上', 
    '3': '生理痛の軽減',
    '4': 'むくみの解消'
  };
  
  const numbers = message.match(/\d/g);
  if (numbers) {
    numbers.forEach(num => {
      if (goalMap[num] && !goals.includes(goalMap[num])) {
        goals.push(goalMap[num]);
      }
    });
  }
  
  return goals;
}

// 通知設定の解析
function parseNotificationPreference(message) {
  if (message.includes('1')) {
    return { freq: 'daily', time: '09:00,21:00' };
  } else if (message.includes('2')) {
    return { freq: 'twice_week', time: 'monday,thursday' };
  } else if (message.includes('3')) {
    return { freq: 'weekly', time: 'monday' };
  }
  return null;
}

// フラグの解析
function parseFlags(message) {
  const flags = {
    pregnancy: false,
    postpartum: false,
    hypertension: false,
    skinIssue: false
  };
  
  if (message.includes('1')) flags.pregnancy = true;
  if (message.includes('2')) flags.postpartum = true;
  if (message.includes('3')) flags.hypertension = true;
  if (message.includes('4')) flags.skinIssue = true;
  
  return flags;
}

// 新しい会話フロー処理
async function processConversationFlow(userId, message, replyToken) {
  try {
    console.log(`💬 会話フロー処理開始: ${userId}`);
    
    // 「相談スタート」メッセージの処理
    if (message === '相談スタート') {
      // 既存のセッションをクリアして新しいセッションを開始
      conversationSessions.delete(userId);
      const session = conversationFlow.initializeSession(userId);
      conversationSessions.set(userId, session);
      
      const response = conversationFlow.generateStartMessage();
      await client.replyMessage(replyToken, {
        type: 'text',
        text: response.text
      });
      console.log(`✅ 相談スタート処理完了: ${userId}`);
      return;
    }
    
    // セッション取得または初期化
    let session = conversationSessions.get(userId);
    if (!session) {
      session = conversationFlow.initializeSession(userId);
      conversationSessions.set(userId, session);
    }
    
    // 会話フローを進める
    const response = conversationFlow.advanceSession(session, message);
    
    // メッセージ送信
    await client.replyMessage(replyToken, {
      type: 'text',
      text: response.text
    });
    
    // セッション終了時の処理
    if (response.isEnd) {
      const sessionLog = conversationFlow.getSessionLog(session);
      console.log('📊 セッションログ:', JSON.stringify(sessionLog, null, 2));
      
      // スプレッドシートにセッションを保存
      await conversationFlow.saveSessionToSheets(session);
      
      conversationSessions.delete(userId);
    }
    
    console.log(`✅ 会話フロー処理完了: ${userId}`);
    
  } catch (error) {
    console.error('❌ 会話フロー処理エラー:', error);
    
    // エラー時のフォールバック
    await client.replyMessage(replyToken, {
      type: 'text',
      text: '申し訳ございません。もう一度最初から始めましょう。'
    });
    
    // セッションをリセット
    conversationSessions.delete(userId);
  }
}

// 日次エントリー処理（従来版 - 参考用）
async function processDailyEntry(userId, message, replyToken) {
  try {
    const userProfile = getUserProfile(userId);
    const today = new Date().toISOString().slice(0, 10);
    
      // すべてのメッセージを6ステップフローで処理
  await processCounselingFlow(userId, message, userProfile, replyToken);
    
  } catch (error) {
    console.error('❌ 日次エントリー処理エラー:', error);
    throw error;
  }
}

// カウンセリングモード判定
function shouldUseCounselingMode(message, userProfile) {
  // 温活関連の悩みを含むメッセージかチェック
  const warmthKeywords = ['冷え', '寒い', '温活', '温め', '温かい', '冷たい', '手足', 'お腹', '体調', '疲れ', 'だるい', '眠い', '睡眠', 'むくみ', '肩こり', '生理痛', '生理', 'PMS', 'むくみ', 'むくむ', 'むくんだ'];
  const hasWarmthKeyword = warmthKeywords.some(keyword => message.includes(keyword));
  
  // 質問形式でない場合（悩みの相談）
  const isQuestion = message.includes('？') || message.includes('?') || message.includes('教えて') || message.includes('どう');
  
  // 既にカウンセリングフローが開始されている場合は継続
  if (userProfile.conversationStep && userProfile.conversationStep > 1) {
    return true;
  }
  
  // デバッグ用ログ
  console.log('🔍 カウンセリングモード判定:');
  console.log('  - メッセージ:', message);
  console.log('  - 温活キーワード:', hasWarmthKeyword);
  console.log('  - 質問形式:', isQuestion);
  console.log('  - 会話ステップ:', userProfile.conversationStep);
  console.log('  - 結果:', hasWarmthKeyword && !isQuestion);
  
  return hasWarmthKeyword && !isQuestion;
}

  // カウンセリングフロー処理
  async function processCounselingFlow(userId, message, userProfile, replyToken) {
    try {
      console.log('💬 行動導向フロー開始');
      
      // 即座に「考え中」メッセージを送信
      await client.replyMessage(replyToken, {
        type: 'text',
        text: '🤔 あなたの気持ちを理解しています...\n\n少しお待ちくださいね 💕'
      });
      
      // 行動導向フロー応答生成
      const actionResponse = await aiExtractor.generateActionOrientedFlow(
        message, 
        userProfile.conversationStep || 1, 
        userProfile.previousContext
      );
      
      // 会話ステップ更新
      if (!userProfile.conversationStep || userProfile.conversationStep === 1) {
        // ステップ1から2へ
        userProfile.conversationStep = 2;
        userProfile.currentTopic = message;
        userProfile.previousContext = message;
      } else if (userProfile.conversationStep === 2) {
        // ステップ2から3へ
        userProfile.conversationStep = 3;
        userProfile.previousContext = `${userProfile.previousContext} → ${message}`;
      } else if (userProfile.conversationStep === 3) {
        // ステップ3から4へ
        userProfile.conversationStep = 4;
        userProfile.previousContext = `${userProfile.previousContext} → ${message}`;
      } else if (userProfile.conversationStep === 4) {
        // ステップ4から5へ
        userProfile.conversationStep = 5;
        userProfile.previousContext = `${userProfile.previousContext} → ${message}`;
      } else if (userProfile.conversationStep === 5) {
        // ステップ5から6へ
        userProfile.conversationStep = 6;
        userProfile.previousContext = `${userProfile.previousContext} → ${message}`;
      } else {
        // ステップ6完了後、リセット
        userProfile.conversationStep = 1;
        userProfile.currentTopic = '';
        userProfile.previousContext = null;
      }
      
      updateUserProfile(userId, userProfile);
      
      // LINE Botに回答送信
      console.log('📤 行動導向回答を送信中...');
      
      // ステップ6（最終ステップ）の場合は予約リンクも追加
      let responseText = actionResponse;
      if (userProfile.conversationStep === 1 && userProfile.previousContext === null) {
        // ステップ6完了後の場合、予約リンクを追加
        responseText += `\n\n🌿 **ヨサパーク レーヴでよもぎ蒸し体験**
予約はこちらから：https://beauty.hotpepper.jp/kr/slnH000550995/coupon/
初回限定クーポンもご利用いただけます✨`;
      }
      
      await client.pushMessage(userId, {
        type: 'text',
        text: responseText
      });
      console.log('✅ 行動導向回答送信完了');
      
    } catch (error) {
      console.error('❌ 行動導向フローエラー:', error);
      await client.pushMessage(userId, {
        type: 'text',
        text: '申し訳ありません。もう一度お聞かせください。'
      });
    }
  }

// 従来のデータ抽出・アドバイス処理
async function processTraditionalFlow(userId, message, userProfile, replyToken) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    
    console.log('🔍 AI抽出器でデータ抽出開始');
    
    // 0. 即座に「考え中」メッセージを送信
    await client.replyMessage(replyToken, {
      type: 'text',
      text: '🤔 あなたの体調を分析中です...\n\n少しお待ちくださいね 💕'
    });
    
    // 1. AI抽出器でデータ抽出
    const metrics = await aiExtractor.extractMetrics(message, userProfile.flags);
    
    // 2. アドバイス生成とよもぎ提案を並列実行
    const [advice, yomogiSuggestion] = await Promise.all([
      aiExtractor.generateAdvice(metrics, userProfile.goals, message),
      aiExtractor.generateYomogiSuggestion(metrics, userProfile.flags)
    ]);
    
    // 4. エントリー保存
    const entry = {
      entryId: uuidv4(),
      userId: userId,
      date: today,
      rawText: message,
      metrics: metrics,
      risks: metrics.risks,
      advice: {
        today: advice,
        thisWeek: advice,
        caution: yomogiSuggestion.recommend ? '' : yomogiSuggestion.reason
      },
      suggestion: {
        yomogi: yomogiSuggestion
      },
      createdAt: new Date()
    };
    
    saveDailyEntry(entry);
    
    // 5. 本格的な回答を送信（pushMessageを使用）
    let replyText = advice;
    
    if (yomogiSuggestion.recommend) {
      replyText += `\n\n🌿 **よもぎ蒸し提案**
時間: ${yomogiSuggestion.minutes}分
頻度: ${yomogiSuggestion.frequency}
ハーブ: ${yomogiSuggestion.herbs.join('、')}
理由: ${yomogiSuggestion.reason}`;
    }
    
    // pushMessageで回答を送信（replyTokenは既に使用済み）
    try {
      console.log('📤 LINE Botに回答を送信中...');
      console.log('📝 送信テキスト:', replyText.substring(0, 100) + '...');
      
      await client.pushMessage(userId, {
        type: 'text',
        text: replyText
      });
      
      console.log('✅ LINE Botへの回答送信完了');
    } catch (pushError) {
      console.error('❌ LINE Botへの回答送信失敗:', pushError);
      // フォールバック: エラーメッセージを送信
      try {
        await client.pushMessage(userId, {
          type: 'text',
          text: '申し訳ございません。回答の送信に失敗しました。しばらく時間をおいてから再度お試しください。'
        });
      } catch (fallbackError) {
        console.error('❌ フォールバックメッセージ送信も失敗:', fallbackError);
      }
    }
    
    console.log('✅ 従来フロー処理完了');
    
  } catch (error) {
    console.error('❌ 従来フローエラー:', error);
    await client.pushMessage(userId, {
      type: 'text',
      text: '申し訳ありません。もう一度お聞かせください。'
    });
  }
}

// ユーザープロファイル管理
function getUserProfile(userId) {
  if (!userProfiles.has(userId)) {
    const { UserProfile } = require('./data-structures');
    const newProfile = new UserProfile(userId);
    
    // 従来の構造との互換性を保つ
    newProfile.nickname = null;
    newProfile.notifyPref = { freq: 'daily', time: '09:00' };
    newProfile.flags = {
      pregnancy: false,
      postpartum: false,
      hypertension: false,
      skinIssue: false
    };
    newProfile.initialized = false;
    newProfile.onboardingStep = null;
    newProfile.createdAt = new Date();
    newProfile.lastActive = new Date();
    
    userProfiles.set(userId, newProfile);
  }
  
  const profile = userProfiles.get(userId);
  profile.lastActive = new Date();
  return profile;
}

function updateUserProfile(userId, profile) {
  userProfiles.set(userId, profile);
}

// 日次エントリー管理
function saveDailyEntry(entry) {
  const key = `${entry.userId}_${entry.date}`;
  dailyEntries.set(key, entry);
}

function getDailyEntry(userId, date) {
  const key = `${userId}_${date}`;
  return dailyEntries.get(key);
}

// ヘルスチェックエンドポイント
app.get('/health', (req, res) => {
  const health = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    services: {
      aiExtractor: 'active (OpenAI Function Calling)',
      lineBot: 'active',
      userProfiles: `active (${userProfiles.size} users)`,
      dailyEntries: `active (${dailyEntries.size} entries)`
    },
    aiSystem: 'AI抽出器統合版'
  };
  
  res.json(health);
});

// 統計エンドポイント
app.get('/api/stats', (req, res) => {
  const stats = {
    totalUsers: userProfiles.size,
    activeUsers: Array.from(userProfiles.values()).filter(p => p.initialized).length,
    totalEntries: dailyEntries.size,
    todayEntries: Array.from(dailyEntries.values()).filter(e => 
      e.date === new Date().toISOString().slice(0, 10)
    ).length,
    systemStatus: 'operational'
  };
  
  res.json(stats);
});

// スプレッドシート統計情報取得エンドポイント
app.get('/sheets-stats', async (req, res) => {
  try {
    const stats = await sheetsLogger.getStatistics();
    res.json(stats);
  } catch (error) {
    console.error('❌ スプレッドシート統計情報取得エラー:', error);
    res.status(500).json({ error: '統計情報の取得に失敗しました' });
  }
});

// ルートエンドポイント
app.get('/', (req, res) => {
  res.json({
    message: '温活特化AI抽出システム',
    version: '2.0.0',
    description: 'AIが自由入力を解釈して専門家として返す本格版',
    endpoints: {
      health: '/health',
      stats: '/api/stats',
      webhook: '/webhook'
    }
  });
});

// サーバー起動
const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'production') {
  // ローカル開発環境
  app.listen(PORT, () => {
    console.log(`🚀 温活特化AI抽出システム (本格版) が起動しました: http://localhost:${PORT}`);
    console.log(`🔗 Webhook URL: http://localhost:${PORT}/webhook`);
    console.log(`🤖 AI抽出器による専門家レベルの温活アドバイス`);
    console.log(`• 自由入力を構造化データに変換`);
    console.log(`• OpenAI Function Callingによる高精度抽出`);
    console.log(`• よもぎ蒸し提案ロジック統合`);
    console.log(`• 禁忌チェック機能`);
  });
} else {
  // 本番環境（Vercel等）
  module.exports = app;
}
