// 温活年齢テストクラス
class WarmthDiagnosis {
  constructor() {
    this.questions = [
      {
        question: "朝の手足の冷えを感じますか？",
        options: ["はい", "いいえ"]
      },
      {
        question: "一年を通して靴下を履いて寝ることが多いですか？",
        options: ["はい", "いいえ"]
      },
      {
        question: "体調が悪いと肩や首より「お腹まわり」が冷えると感じますか？",
        options: ["はい", "いいえ"]
      },
      {
        question: "お風呂よりシャワーが多いですか？",
        options: ["はい", "いいえ"]
      },
      {
        question: "就寝前にスマホを1時間以上見ることが多いですか？",
        options: ["はい", "いいえ"]
      }
    ];
  }

  calculateResult(answers) {
    const score = answers.filter(answer => answer === "はい").length;
    
    let level, ageAdjustment, course, priority, character, characterEmoji, characterDescription;
    let improvementTips, motivationMessage, visualEffect;

    if (score <= 1) {
      level = "理想的";
      ageAdjustment = "実年齢−5歳";
      course = "メンテナンス温活コース";
      priority = "低";
      character = "ぽかぽか温泉卵";
      characterEmoji = "🥚";
      characterDescription = "理想的な温活状態！体の芯まで温まっています";
      improvementTips = [
        "現在の状態を維持するため、週1回の温活セルフケアを継続",
        "季節の変わり目は特に意識して温活を実践",
        "周りの人にも温活の大切さを教えてあげてください"
      ];
      motivationMessage = "あなたは温活の達人！この調子で健康をキープしましょう！";
      visualEffect = "🌡️ 温度計: ぽかぽか赤色 | 🎭 表情: リラックス満足";
    } else if (score <= 3) {
      level = "改善余地あり";
      ageAdjustment = "実年齢＋5歳";
      course = "深部温めコース（45分）";
      priority = "中";
      character = "冷えカメさん";
      characterEmoji = "🐢";
      characterDescription = "ゆっくり温めが必要な状態。でも大丈夫、改善できます！";
      improvementTips = [
        "毎日15分の温活習慣を作りましょう",
        "お風呂は湯船に浸かる習慣を",
        "朝の温活で1日をスタート"
      ];
      motivationMessage = "45分の深部温めで、今夜はぽかぽか睡眠が期待できます！";
      visualEffect = "🌡️ 温度計: 少し青みがかった状態 | 🎭 表情: 少し寒そう";
    } else {
      level = "緊急ケア必要";
      ageAdjustment = "実年齢＋10歳";
      course = "緊急温活コース（60分）";
      priority = "高";
      character = "燃えるサウナライオン";
      characterEmoji = "🦁";
      characterDescription = "熱を逃がさないよう注意が必要。でも心配いりません！";
      improvementTips = [
        "60分の集中温活で体の芯から温め直し",
        "毎日の温活習慣を確実に実践",
        "冷えの原因となる生活習慣を見直し"
      ];
      motivationMessage = "60分の集中温活で、今夜から体感が変わるはず！";
      visualEffect = "🌡️ 温度計: 青く冷え切った状態 | 🎭 表情: 寒そうで震えている";
    }

    return {
      score,
      level,
      ageAdjustment,
      course,
      priority,
      character,
      characterEmoji,
      characterDescription,
      improvementTips,
      motivationMessage,
      visualEffect,
      recommendation: `${characterEmoji} あなたは「${character}タイプ」\n\n${characterDescription}\n\n🎯 温活年齢: ${ageAdjustment}\n📊 スコア: ${score}/5点\n🏥 おすすめ: ${course}\n\n${motivationMessage}`,
      shareMessage: `🔥 温活年齢テスト結果\n\n${characterEmoji} 私は「${character}タイプ」でした！\n温活年齢: ${ageAdjustment}\n\nあなたも診断してみませんか？\n#温活年齢テスト #ヨサパークレーヴ`
    };
  }
}

// 睡眠 今夜の処方箋クラス
class SleepDiagnosis {
  constructor() {
    this.questions = [
      {
        question: "昨夜の睡眠時間は？",
        options: ["6時間未満", "6〜7時間", "7時間以上"]
      },
      {
        question: "起床時の疲労感は？",
        options: ["強い", "少し", "ない"]
      },
      {
        question: "今日のストレス度は？",
        options: ["高", "中", "低"]
      }
    ];
  }

  calculateResult(answers) {
    const [sleep, fatigue, stress] = answers;
    
    let recommendation, course, duration, priority, urgency, professionalCare;
    let character, characterEmoji, characterLevel, sleepForecast, prescription;
    let selfCareTips, motivationMessage, visualEffect;

    // 睡眠キャラクター判定
    if (sleep === "7時間以上" && fatigue === "ない" && stress === "低") {
      character = "おやすみ忍者";
      characterEmoji = "🥷";
      characterLevel = "Lv3";
      sleepForecast = "☀️ 快眠予報: 今夜は完璧な睡眠が期待できます";
      prescription = "セルフケアでOK！週末に回数券で調整を";
      course = "メンテナンス温活コース";
      duration = "30分";
      priority = "低";
      urgency = "低";
      professionalCare = false;
      motivationMessage = "あなたは睡眠の達人！この調子で健康をキープしましょう！";
      visualEffect = "🌙 睡眠レベル: 満月 | 🎭 表情: すやすや安らか";
    } else if (sleep === "6〜7時間" && fatigue === "少し" && stress === "中") {
      character = "ねむりの勇者";
      characterEmoji = "⚔️";
      characterLevel = "Lv2";
      sleepForecast = "☁️ 睡眠予報: 少し改善の余地あり → 温活で晴れに変えよう！";
      prescription = "30分ショート温活で巡り改善";
      course = "ショート温活コース";
      duration = "30分";
      priority = "中";
      urgency = "中";
      professionalCare = false;
      motivationMessage = "30分の温活で今夜の睡眠が変わる！勇者レベルアップのチャンス！";
      visualEffect = "🌙 睡眠レベル: 半月 | 🎭 表情: 少し疲れ気味";
    } else {
      character = "睡眠回復戦士";
      characterEmoji = "🛡️";
      characterLevel = "Lv1";
      sleepForecast = "🌧 睡眠予報: 疲れ大雨 → 温活で虹をかけよう！";
      prescription = "よもぎ蒸し45分＋深呼吸法";
      course = "緊急温活コース";
      duration = "45分";
      priority = "高";
      urgency = "高";
      professionalCare = true;
      motivationMessage = "45分の集中温活で、今夜はスヤスヤ睡眠が確定！戦士レベルアップ！";
      visualEffect = "🌙 睡眠レベル: 新月 | 🎭 表情: 疲れ切っている";
    }

    // セルフケアのポイント
    if (character === "おやすみ忍者") {
      selfCareTips = [
        "現在の睡眠リズムを維持",
        "軽いストレッチで体をほぐす",
        "リラックスタイムを大切に"
      ];
    } else if (character === "ねむりの勇者") {
      selfCareTips = [
        "ぬるめの白湯で体を温める",
        "就寝1時間前はスマホをOFF",
        "軽い温活で体をほぐす"
      ];
    } else {
      selfCareTips = [
        "よもぎ蒸しで体の芯から温める",
        "深呼吸法でリラックス",
        "就寝環境を整える"
      ];
    }

    return {
      recommendation: prescription,
      course,
      duration,
      priority,
      urgency,
      professionalCare,
      character,
      characterEmoji,
      characterLevel,
      sleepForecast,
      prescription,
      selfCareTips,
      motivationMessage,
      visualEffect,
      shareMessage: `🌙 睡眠 今夜の処方箋\n\n${characterEmoji} 私は「${character}${characterLevel}」でした！\n${sleepForecast}\n\nあなたも診断してみませんか？\n#睡眠処方箋 #ヨサパークレーヴ`
    };
  }
}

// 診断履歴管理
class DiagnosisHistory {
  constructor() {
    this.history = new Map();
  }

  addRecord(userId, diagnosisType, result, answers) {
    if (!this.history.has(userId)) {
      this.history.set(userId, []);
    }

    const record = {
      id: this.generateId(),
      date: new Date(),
      diagnosisType,
      result,
      answers,
      improvement: this.calculateImprovement(userId, diagnosisType, result)
    };

    this.history.get(userId).push(record);
    return record;
  }

  getHistory(userId, limit = 5) {
    if (!this.history.has(userId)) {
      return [];
    }
    
    return this.history.get(userId)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, limit);
  }

  calculateImprovement(userId, diagnosisType, currentResult) {
    if (!this.history.has(userId)) {
      return null;
    }

    const previousRecords = this.history.get(userId)
      .filter(record => record.diagnosisType === diagnosisType)
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (previousRecords.length === 0) {
      return null;
    }

    const previousResult = previousRecords[0].result;
    
    if (diagnosisType === '温活年齢テスト') {
      const scoreDiff = previousResult.score - currentResult.score;
      if (scoreDiff > 0) {
        return {
          type: 'improvement',
          message: `🎉 前回より${scoreDiff}点改善しました！温活の効果が出ています！`,
          scoreDiff
        };
      } else if (scoreDiff < 0) {
        return {
          type: 'decline',
          message: `⚠️ 前回より${Math.abs(scoreDiff)}点悪化しました。温活習慣を見直しましょう。`,
          scoreDiff
        };
      } else {
        return {
          type: 'maintained',
          message: '🔄 前回と同じスコアを維持しています。継続が大切です！',
          scoreDiff: 0
        };
      }
    } else if (diagnosisType === '睡眠 今夜の処方箋') {
      // 睡眠診断の改善判定
      const currentLevel = parseInt(currentResult.characterLevel.replace('Lv', ''));
      const previousLevel = parseInt(previousResult.characterLevel.replace('Lv', ''));
      const levelDiff = currentLevel - previousLevel;
      
      if (levelDiff > 0) {
        return {
          type: 'improvement',
          message: `🎉 レベルアップ！前回Lv${previousLevel} → 今回Lv${currentLevel}！睡眠力が向上しています！`,
          levelDiff
        };
      } else if (levelDiff < 0) {
        return {
          type: 'decline',
          message: `⚠️ レベルダウン。前回Lv${previousLevel} → 今回Lv${currentLevel}。今夜の温活で回復しましょう！`,
          levelDiff
        };
      } else {
        return {
          type: 'maintained',
          message: '🔄 同じレベルを維持しています。安定した睡眠リズムですね！',
          levelDiff: 0
        };
      }
    }

    return null;
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  formatHistoryForDisplay(history) {
    if (history.length === 0) {
      return 'まだ診断履歴がありません。';
    }

    let message = '📊 診断履歴\n\n';
    history.forEach((record, index) => {
      const date = new Date(record.date).toLocaleDateString('ja-JP');
      message += `${index + 1}. ${date}: ${record.diagnosisType}\n`;
      
      if (record.diagnosisType === '温活年齢テスト') {
        message += `   ${record.result.characterEmoji} ${record.result.character}タイプ\n`;
        message += `   スコア: ${record.result.score}/5点\n`;
        message += `   判定: ${record.result.level}\n`;
      } else {
        message += `   ${record.result.characterEmoji} ${record.result.character}${record.result.characterLevel}\n`;
        message += `   コース: ${record.result.course}\n`;
        message += `   優先度: ${record.result.priority}\n`;
      }

      if (record.improvement) {
        message += `   📈 ${record.improvement.message}\n`;
      }
      
      message += '\n';
    });

    return message;
  }
}

module.exports = {
  WarmthDiagnosis,
  SleepDiagnosis,
  DiagnosisHistory
};
