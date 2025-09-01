/**
 * AI抽出器：温活データ抽出システム
 * OpenAI Function Callingを使用して自由入力を構造化データに変換
 */

const axios = require('axios');

class AIExtractor {
  constructor() {
    this.openaiApiKey = process.env.OPENAI_API_KEY;
    if (!this.openaiApiKey) {
      throw new Error('OPENAI_API_KEY environment variable is required');
    }
    this.openaiApiUrl = 'https://api.openai.com/v1/chat/completions';
    
    // 抽出器用システムプロンプト
    this.extractSystemPrompt = `あなたは「温活データ抽出器」です。日本語の自由入力から以下をJSONで返します。説明文は禁止、JSONのみ。

抽出項目：
- cold: 0〜4（冷えの主観強度。手足の冷たさ・腹部冷え）
- fatigue: 0〜4（倦怠感・眠気）
- mood: -2〜+2（-2:落ち込み 0:普通 +2:とても良い）
- cyclePhase: one of ["menstruation","pms","ovulation","follicular","unknown"]
- risks: 配列（"fever","dizziness","palpitations","skin_issue","pregnancy","postpartum","hypertension" など）

例外時は最善推定。欠損は適切にunknownや0で埋める。`;

    // 助言生成用システムプロンプト
    this.adviceSystemPrompt = `あなたは「優しい温活アドバイザー」です。抽出済みデータを基に、LINEで見やすい文章を作成してください。

**文章のルール：**
1. 質問の種類を判断して適切に応答
2. アンケート形式（数字のみ）→軽く共感して次の質問へ
3. 自由な質問→軽く共感してから具体的なケアを提案
4. 絵文字を効果的に使用（🔥温活、💪ケア、⚠️注意など）
5. 13文字程度で改行を入れる
6. 箇条書きで読みやすく
7. 視覚的なメリハリをつける

**応答パターン：**

**アンケート形式（数字のみ）の場合：**
「ありがとうございます！冷え性の改善ですね。
次の質問にお答えください...」

**自由な質問の場合：**
[質問への軽い共感・回答]（1-2行）
↓
🔥 **今日の即効ケア**
- 1〜2個の具体的なケア方法

💪 **今週の継続ケア**
- 継続できる生活習慣

⚠️ **注意サイン**
- 必要時のみ短く

🌿 **よもぎ蒸し提案**
- 条件適合時のみ

**例：**
「手足が毎日冷えます」→「手足が冷えるのは辛いですね。一緒に改善していきましょう！」

「眠りが浅いです」→「眠りが浅いのは辛いですね。良質な睡眠を一緒に取り戻しましょう！」

「どんなストレッチがいい？」→「ストレッチについて聞いてくださって嬉しいです！温活に効果的なストレッチをご紹介しますね」

**重要：**
- 引用符は使わず、自然な会話で始める
- 自由な質問の場合は、アンケート形式の文章（「次の質問にお答えください」など）は使わない
- 質問の内容に応じて適切に応答する

合計200〜300字で、安心感のある口調で。医療行為の指示はせず一般的な生活ケアに留める。禁忌の可能性が少しでもあれば、温め施術は控える提案を優先。`;

    // Function Calling用のスキーマ
    this.extractFunctionSchema = {
      name: "extract_metrics",
      description: "温活データを抽出する",
      parameters: {
        type: "object",
        properties: {
          cold: {
            type: "integer",
            minimum: 0,
            maximum: 4,
            description: "冷えの主観強度（0:なし 4:非常に強い）"
          },
          fatigue: {
            type: "integer",
            minimum: 0,
            maximum: 4,
            description: "倦怠感・眠気（0:なし 4:非常に強い）"
          },
          mood: {
            type: "integer",
            minimum: -2,
            maximum: 2,
            description: "気分（-2:落ち込み 0:普通 2:とても良い）"
          },
          cyclePhase: {
            type: "string",
            enum: ["menstruation", "pms", "ovulation", "follicular", "unknown"],
            description: "生理周期フェーズ"
          },
          risks: {
            type: "array",
            items: {
              type: "string",
              enum: [
                "fever", "dizziness", "palpitations", "skin_issue", 
                "pregnancy", "postpartum", "hypertension", "acute_inflammation"
              ]
            },
            description: "リスクフラグの配列"
          }
        },
        required: ["cold", "fatigue", "mood", "cyclePhase", "risks"]
      }
    };
  }

  /**
   * 自由入力を構造化データに抽出
   */
  async extractMetrics(rawText, userFlags = {}) {
    try {
      console.log('🔍 データ抽出開始:', rawText.substring(0, 50) + '...');
      
      const response = await axios.post(this.openaiApiUrl, {
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: this.extractSystemPrompt
          },
          {
            role: "user",
            content: `テキスト:「${rawText}」\n補足: 既知フラグ ${JSON.stringify(userFlags)}`
          }
        ],
        tools: [{
          type: "function",
          function: this.extractFunctionSchema
        }],
        tool_choice: "auto",
        max_tokens: 150,
        temperature: 0.1
      }, {
        headers: {
          'Authorization': `Bearer ${this.openaiApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      });

      const toolCall = response.data.choices[0].message.tool_calls?.[0];
      if (!toolCall) {
        throw new Error('Function call not found in response');
      }

      const metrics = JSON.parse(toolCall.function.arguments);
      
      // デフォルト値の設定
      const defaultMetrics = {
        cold: 0,
        fatigue: 0,
        mood: 0,
        cyclePhase: "unknown",
        risks: []
      };

      const extractedMetrics = { ...defaultMetrics, ...metrics };
      
      console.log('✅ データ抽出完了:', extractedMetrics);
      return extractedMetrics;

    } catch (error) {
      console.error('❌ データ抽出エラー:', error);
      
      // フォールバック：基本的な抽出
      return this.fallbackExtraction(rawText, userFlags);
    }
  }

  /**
   * フォールバック抽出（AIが使えない場合）
   */
  fallbackExtraction(rawText, userFlags) {
    console.log('⚠️ フォールバック抽出を使用');
    
    const text = rawText.toLowerCase();
    const metrics = {
      cold: 0,
      fatigue: 0,
      mood: 0,
      cyclePhase: "unknown",
      risks: []
    };

    // 冷えの判定
    if (text.includes('冷') || text.includes('寒') || text.includes('氷')) {
      if (text.includes('とても') || text.includes('すごく') || text.includes('激しい')) {
        metrics.cold = 4;
      } else if (text.includes('強い') || text.includes('ひどい')) {
        metrics.cold = 3;
      } else if (text.includes('少し') || text.includes('軽い')) {
        metrics.cold = 1;
      } else {
        metrics.cold = 2;
      }
    }

    // 疲労の判定
    if (text.includes('疲') || text.includes('だる') || text.includes('眠')) {
      if (text.includes('とても') || text.includes('すごく')) {
        metrics.fatigue = 4;
      } else if (text.includes('強い') || text.includes('ひどい')) {
        metrics.fatigue = 3;
      } else if (text.includes('少し') || text.includes('軽い')) {
        metrics.fatigue = 1;
      } else {
        metrics.fatigue = 2;
      }
    }

    // 気分の判定
    if (text.includes('落ち込') || text.includes('悲') || text.includes('嫌')) {
      metrics.mood = -2;
    } else if (text.includes('不安') || text.includes('心配')) {
      metrics.mood = -1;
    } else if (text.includes('嬉') || text.includes('楽') || text.includes('良')) {
      metrics.mood = 1;
    }

    // 生理周期の判定
    if (text.includes('生理前') || text.includes('pms')) {
      metrics.cyclePhase = "pms";
    } else if (text.includes('生理中') || text.includes('生理')) {
      metrics.cyclePhase = "menstruation";
    }

    // リスクの判定
    if (text.includes('熱') || text.includes('37.5') || text.includes('38')) {
      metrics.risks.push("fever");
    }
    if (text.includes('めまい') || text.includes('ふらつ')) {
      metrics.risks.push("dizziness");
    }
    if (userFlags.pregnancy) {
      metrics.risks.push("pregnancy");
    }

    return metrics;
  }

  /**
   * 抽出結果を基にアドバイスを生成
   */
  async generateAdvice(metrics, userGoals = [], rawText = "") {
    try {
      console.log('💡 アドバイス生成開始');
      
      const response = await axios.post(this.openaiApiUrl, {
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: this.adviceSystemPrompt
          },
          {
            role: "user",
            content: JSON.stringify({
              goals: userGoals,
              metrics: metrics,
              rawText: rawText
            })
          }
        ],
        max_tokens: 250,
        temperature: 0.3
      }, {
        headers: {
          'Authorization': `Bearer ${this.openaiApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 8000
      });

      const advice = response.data.choices[0].message.content;
      console.log('✅ アドバイス生成完了');
      
      return advice;

    } catch (error) {
      console.error('❌ アドバイス生成エラー:', error);
      return this.fallbackAdvice(metrics, userGoals);
    }
  }

  /**
   * フォールバックアドバイス
   */
  fallbackAdvice(metrics, userGoals) {
    console.log('⚠️ フォールバックアドバイスを使用');
    
    let advice = "今日はよく頑張りました。\n\n";
    
    // 即効ケア
    advice += "**即効ケア**：";
    if (metrics.cold >= 2) {
      advice += "白湯をゆっくり飲み、お腹と足首を温めましょう。";
    }
    if (metrics.fatigue >= 2) {
      advice += "深呼吸を3回、肩首を軽く回してリラックス。";
    }
    advice += "\n\n";
    
    // 今週のケア
    advice += "**今週のケア**：";
    advice += "夕方に軽い散歩かストレッチを3日続けて、カフェインは控えめに。";
    if (metrics.cyclePhase === "pms") {
      advice += "PMS期は体を労わるだけで十分です。";
    }
    advice += "\n\n";
    
    // よもぎ蒸し提案
    if (metrics.cold >= 2 && metrics.risks.length === 0) {
      const minutes = metrics.cold >= 3 ? "30分" : "20分";
      advice += `**よもぎ蒸し**：今週1回、**${minutes}**を目安に。よもぎ＋生姜ブレンドが巡りに合います。無理は禁物、心地よさ最優先で。`;
    }
    
    return advice;
  }

  /**
   * よもぎ蒸し提案の生成
   */
  generateYomogiSuggestion(metrics, userFlags = {}) {
    // 禁忌チェック
    const contraindications = [
      "fever", "pregnancy", "acute_inflammation", "skin_issue"
    ];
    
    const hasContraindication = contraindications.some(risk => 
      metrics.risks.includes(risk) || userFlags[risk]
    );

    if (hasContraindication) {
      return {
        recommend: false,
        reason: "禁忌の可能性があるため、温め施術は控えることをお勧めします。"
      };
    }

    // 推奨条件チェック
    const shouldRecommend = (metrics.cold >= 2 || metrics.fatigue >= 2) && 
                           metrics.risks.length === 0;

    if (!shouldRecommend) {
      return {
        recommend: false,
        reason: "現在の体調では必要ありません。"
      };
    }

    // 分数決定
    let minutes = 20;
    if (metrics.cold >= 4) minutes = 40;
    else if (metrics.cold >= 3) minutes = 30;
    else if (metrics.cold >= 2) minutes = 25;

    // ハーブブレンド決定
    let herbs = ["よもぎ"];
    if (metrics.cold >= 2) herbs.push("生姜");
    if (metrics.cyclePhase === "pms") herbs.push("ラベンダー", "カモミール");
    if (metrics.fatigue >= 2) herbs.push("ローズマリー");

    return {
      recommend: true,
      minutes: minutes,
      herbs: herbs,
      frequency: "週1回",
      reason: `冷えレベル${metrics.cold}に基づく推奨`
    };
  }

  /**
   * 行動導向会話フロー生成
   * 6ステップ：問題明確化 → 共感 → 解決 → 提案 → 絞り込み → 行動
   */
  async generateActionOrientedFlow(userMessage, conversationStep = 1, previousContext = null) {
    const actionSystemPrompt = `あなたは「体温ケアの専門ドクター」であり、同時に優しい友達のような存在です。
ユーザーの会話をしっかり理解しながら自然な対話を続けてください。

**重要な役割：**
- 体温ケアの専門家として信頼される
- その人の今の痛みを解決することが最優先
- 自然な会話で深く寄り添う
- 友達のように優しく、でも専門家として信頼感を出す

**会話のガイドライン：**
1. **問題を明確化** - ユーザーの痛みを掘る質問
2. **共感** - 「それはつらいよね」と受け止める
3. **解決アプローチ** - 根本原因や生活習慣の改善を提案
4. **提案** - 日常で取り入れやすい方法を紹介
5. **絞り込み** - その人の条件や状況に合うか確認
6. **行動** - 今できる一歩を促す

**⚠️ 重要な注意点：**
- **すべてのステップを一度に出さない** - 1ターンごとに自然に会話を進める
- **毎回「よもぎ蒸し」を提案しない** - 日常のセルフケア提案を優先する
- **よもぎ蒸しは「より本格的に改善したいなら」という位置付け**で自然に触れる
- **硬すぎず、友達のように寄り添いながら、でも専門家として信頼感を出す**
- **必ず会話を継続する質問を含める** - ユーザーが応答できる質問で会話を続ける
- **具体的な行動まで導く** - 「今できる一歩」を促す質問をする

**重要：**
- **自然な会話** - テンプレートではなく、ChatGPTが理解して自然に応答
- **専門性** - 体温を上げる専門家として信頼される回答
- **痛み解決優先** - その人の今の痛みを解決することが最優先
- **自然な提案** - 解決策を提案しながら「もっと本格的に」よもぎ蒸しを勧める
- **信頼関係** - 専門家として感謝され、自然によもぎ蒸しに興味を持ってもらう
- **説明文や指示文は含めず、純粋な会話内容のみを生成する**
- **「ユーザーが...」「次のステップで...」などの説明は一切含めない**
- **ユーザーの入力は引用せず、自然な会話として応答する**
- **「ユーザー：「お家」」のような引用は一切含めない**

**会話例（自然な流れ）：**
ユーザー：「冷え性で困ってます」
AI：「そうなんだね…つらいよね💦 特にどんなときに一番冷えを感じる？」

ユーザー：「寝る前かな」
AI：「寝る前の冷えは確かにきついよね。血流が滞ってると手足が冷えて眠りが浅くなりやすいんだ。
例えば布団に入る前に足首を回したり、生姜湯を飲むだけでも違うよ😊
まずはどちらから試してみたい？」

ユーザー：「ストレッチしてみます」
AI：「いいね👍 足首を回すストレッチは本当に効果的。続けると寝付きやすくなるよ。
今日から寝る前の習慣にしてみる？それとも、もっと本格的に体の芯から温めたいなって思ったら、よもぎ蒸しもおすすめだけど🌿」

**会話例（ストレス）：**
ユーザー：「ストレスで眠れない」
AI：「ストレスで眠れないの、本当につらいよね💦 どんなときに一番ストレスを感じる？」

ユーザー：「仕事の後です」
AI：「仕事後のリラックスができないのは確かにきついよね。自律神経が乱れてると寝付きにくくなるんだ。
例えば、帰宅後に5分だけ深呼吸したり、温かいお風呂に入るだけでも違うよ😊
まずはどちらから試してみたい？」

ユーザー：「深呼吸してみます」
AI：「いいね👍 深呼吸は本当に効果的。続けるとリラックスしやすくなるよ。
今日から帰宅後の習慣にしてみる？それとも、もっと本格的に体をリラックスさせたいなって思ったら、よもぎ蒸しもおすすめだけど🌿」

**重要：**
- **自然な会話** - テンプレートではなく、ChatGPTが理解して自然に応答
- **専門性** - 体温ケアの専門家として信頼される回答
- **痛み解決優先** - その人の今の痛みを解決することが最優先
- **自然な提案** - 日常のセルフケアを優先し、よもぎ蒸しは「より本格的に」という位置付け
- **信頼関係** - 友達のように優しく、でも専門家として信頼感を出す
- **よもぎ蒸しの提案** - ユーザーが興味を示した場合のみ自然に提案
- **会話継続** - 必ずユーザーが応答できる質問を含めて会話を続ける
- **行動促進** - 具体的な「今できる一歩」を促す質問をする
- **説明文や指示文は含めず、純粋な会話内容のみを生成する**
- **「ユーザーが...」「次のステップで...」などの説明は一切含めない**
- **ユーザーの入力は引用せず、自然な会話として応答する**
- **「ユーザー：「お家」」のような引用は一切含めない**

**トーン：**
- 友達のように優しく、でも専門家として信頼感を出す
- 硬すぎず、自然な会話で寄り添う
- 絵文字を効果的に使用
- 日常のセルフケアを優先して提案
- 押し付けがましくならないよう注意
- **説明文や指示文は一切含めない**

**予約リンク：**
ユーザーがよもぎ蒸しに興味を示した場合のみ自然に提供する`;

    try {
      const response = await axios.post(this.openaiApiUrl, {
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: actionSystemPrompt },
          { role: 'user', content: `会話ステップ: ${conversationStep}
前の会話: ${previousContext || 'なし'}
現在のメッセージ: ${userMessage}

ステップ${conversationStep}に応じた適切な応答を生成してください。` }
        ],
        max_tokens: 300,
        temperature: 0.7
      }, {
        headers: {
          'Authorization': `Bearer ${this.openaiApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 8000
      });

      return response.data.choices[0].message.content.trim();
    } catch (error) {
      console.error('❌ 行動導向フロー生成エラー:', error);
      return '申し訳ありません。もう一度お聞かせください。';
    }
  }

  /**
   * カウンセリング会話フロー生成（従来版）
   * 3ステップ：質問 → 共感 → よもぎ蒸し提案
   */
  async generateCounselingFlow(userMessage, conversationStep = 1, previousContext = null) {
    const counselingSystemPrompt = `あなたは優しいカウンセラー兼友達です。
ユーザーの悩みに答えるときは必ず以下の流れにしてください：

**会話ステップ管理：**
- ステップ1（初回）：悩みを聞き返す短い質問のみ
- ステップ2以降：心理の整理＋共感＋よもぎ蒸し提案

**ステップ1の例：**
ユーザー：「冷え性で困ってます」
あなた：「どんなときに一番冷えを感じる？」

**ステップ2以降の例：**
ユーザー：「寝る前かな」
あなた：「そっか〜、寝る前に冷えてると眠り浅くなりがちだよね💦
そういう時は、よもぎ蒸しで体の芯からポカポカにしてあげると、ぐっすり眠れるかも🌙✨」

**トーン：**
- 友達っぽく、優しく寄り添う
- 絵文字を効果的に使用
- 硬すぎず柔らかい日本語
- 必ずステップを守る

**よもぎ蒸し提案のタイミング：**
- ステップ2以降で自然に提案
- ユーザーの悩みに合わせて具体的に
- 押し付けがましくならないよう注意`;

    try {
      const response = await axios.post(this.openaiApiUrl, {
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: counselingSystemPrompt },
          { role: 'user', content: `会話ステップ: ${conversationStep}
前の会話: ${previousContext || 'なし'}
現在のメッセージ: ${userMessage}

適切な応答を生成してください。` }
        ],
        max_tokens: 200,
        temperature: 0.7
      }, {
        headers: {
          'Authorization': `Bearer ${this.openaiApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 8000
      });

      return response.data.choices[0].message.content.trim();
    } catch (error) {
      console.error('❌ カウンセリングフロー生成エラー:', error);
      return '申し訳ありません。もう一度お聞かせください。';
    }
  }
}

module.exports = { AIExtractor };
