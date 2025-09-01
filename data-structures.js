/**
 * 温活AIシステム - データ構造定義
 * 本格版：AIが自由入力を解釈して専門家として返すシステム
 */

/**
 * 通知設定
 */
class NotificationSettings {
  constructor() {
    this.daily = {
      morning: "09:00",
      evening: "21:00"
    };
    this.weekly = {
      frequency: 2, // 週2回
      days: ["monday", "thursday"]
    };
  }
}

/**
 * ユーザープロフィール
 */
class UserProfile {
  constructor(userId) {
    this.userId = userId;
    this.name = '';
    this.age = 0;
    this.cyclePhase = 'unknown';
    this.risks = [];
    this.goals = [];
    this.chatHistory = [];
    this.trustLevel = 0;
    this.lastInteraction = new Date();
    this.notificationSettings = new NotificationSettings();
    this.conversationStep = 1; // カウンセリング会話のステップ
    this.currentTopic = ''; // 現在の相談トピック
    this.previousContext = null; // 前の会話コンテキスト
  }
}

/**
 * 日次エントリー
 */
class DailyEntry {
  constructor(userId, date) {
    this.entryId = `${userId}_${date}`;
    this.userId = userId;
    this.date = date; // YYYY-MM-DD
    this.rawText = ''; // ユーザーの自由入力
    this.metrics = {
      cold: 0,      // 0-4 (冷えの主観強度)
      fatigue: 0,   // 0-4 (倦怠感・眠気)
      mood: 0,      // -2 to +2 (気分)
      cyclePhase: 'unknown' // "menstruation" | "pms" | "ovulation" | "follicular" | "unknown"
    };
    this.risks = []; // ["fever", "dizziness", "palpitations", "skin_issue", "pregnancy", "postpartum", "hypertension"]
    this.advice = {
      today: '',     // 今日の即効ケア
      thisWeek: '',  // 今週の短期ケア
      caution: ''    // 注意サイン/禁忌
    };
    this.suggestion = {
      yomogi: {
        recommend: false,
        minutes: 20,  // 20 | 30 | 40
        herbs: []      // ["よもぎ", "生姜", "ラベンダー"]
      }
    };
    this.createdAt = new Date();
  }
}

/**
 * よもぎ蒸し推奨ロジック
 */
class YomogiRecommendation {
  static getRecommendConditions() {
    return {
      cold: 2,        // 冷え2以上
      fatigue: 2,     // 疲労2以上
      maxRisks: 0     // リスク0個
    };
  }
  
  static getDurationMapping() {
    return {
      cold: {
        1: 20,  // 冷え1 → 20分
        2: 25,  // 冷え2 → 25分
        3: 30,  // 冷え3 → 30分
        4: 40   // 冷え4 → 40分
      }
    };
  }
  
  static getHerbBlends() {
    return {
      cold: ["よもぎ", "生姜"],
      pms: ["よもぎ", "ラベンダー", "カモミール"],
      fatigue: ["よもぎ", "ローズマリー"],
      swelling: ["よもぎ", "とうもろこしのひげ"]
    };
  }
}

/**
 * リスクフラグ定義
 */
const RiskFlags = {
  fever: "発熱",
  dizziness: "めまい・ふらつき",
  palpitations: "動悸・胸痛",
  skinIssue: "皮膚疾患・炎症",
  pregnancy: "妊娠中",
  postpartum: "産後",
  hypertension: "高血圧",
  acuteInflammation: "急性炎症"
};

/**
 * 生理周期フェーズ
 */
const CyclePhases = {
  menstruation: "生理中",
  pms: "生理前",
  ovulation: "排卵期",
  follicular: "卵胞期",
  unknown: "不明"
};

module.exports = {
  UserProfile,
  DailyEntry,
  NotificationSettings,
  YomogiRecommendation,
  RiskFlags,
  CyclePhases
};
