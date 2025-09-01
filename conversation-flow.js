/**
 * 会話フロー管理システム
 * 完全テンプレ型（選択肢方式）で迷わず進める会話フロー
 */

const SheetsLogger = require('./sheets-logger.js');

class ConversationFlowManager {
  constructor() {
    this.states = {
      START: 'START',
      PROBLEM: 'PROBLEM',
      EMPATHY: 'EMPATHY',
      DETAIL: 'DETAIL',
      SOLUTIONS: 'SOLUTIONS',
      NARROWING: 'NARROWING',
      ACTION: 'ACTION',
      YOMOGI_RECOMMEND: 'YOMOGI_RECOMMEND'
    };

    this.topics = {
      COLD: '冷え性',
      SHOULDER: '肩こり',
      SWELLING: 'むくみ',
      SLEEP: '睡眠',
      PERIOD: '生理痛',
      FATIGUE: '疲労'
    };

    this.solutions = {
      IMMEDIATE: '即効',
      HABIT: '習慣',
      PROFESSIONAL: '本格'
    };

    // スプレッドシートロガーを初期化
    this.sheetsLogger = new SheetsLogger();
  }

  /**
   * 会話セッションを初期化
   */
  initializeSession(userId) {
    return {
      user_id: userId,
      session_id: this.generateSessionId(),
      current_state: this.states.START,
      topic: null,
      problem_detail: null,
      chosen_solution: null,
      reminder: null,
      states: [],
      created_at: new Date().toISOString()
    };
  }

  /**
   * セッションID生成
   */
  generateSessionId() {
    const date = new Date().toISOString().split('T')[0];
    const random = Math.random().toString(36).substring(2, 7);
    return `${date}-${random}`;
  }

  /**
   * 現在の状態に応じたメッセージを生成
   */
  generateMessage(session, userInput = null) {
    const state = session.current_state;
    
    // 状態ログを記録
    this.logState(session, state, userInput);

    switch (state) {
      case this.states.START:
        return this.generateStartMessage();
      
      case this.states.PROBLEM:
        return this.generateProblemMessage(session, userInput);
      
      case this.states.EMPATHY:
        return this.generateEmpathyMessage(session);
      
      case this.states.DETAIL:
        return this.generateDetailMessage(session, userInput);
      
      case this.states.SOLUTIONS:
        return this.generateSolutionsMessage(session, userInput);
      
      case this.states.NARROWING:
        return this.generateNarrowingMessage(session, userInput);
      
      case this.states.ACTION:
        return this.generateActionMessage(session, userInput);
      
      case this.states.YOMOGI_RECOMMEND:
        return this.generateYomogiRecommendMessage(session, userInput);
      
      default:
        return this.generateStartMessage();
    }
  }

  /**
   * START状態のメッセージ
   */
  generateStartMessage() {
    return {
      text: `AI温活ドクターです🌿

温活で解決できる悩みを6つ用意しました。
いま一番つらいことはどれですか？

1️⃣ 冷え性（手足が冷たい）
2️⃣ 肩こり（首肩が重い）
3️⃣ むくみ（足がパンパン）
4️⃣ 睡眠（眠りが浅い）
5️⃣ 生理痛（PMSでつらい）
6️⃣ 疲労（だるさが取れない）

番号で選んでください👇`,
      options: ['1', '2', '3', '4', '5', '6'],
      nextState: this.states.PROBLEM
    };
  }

  /**
   * PROBLEM状態のメッセージ
   */
  generateProblemMessage(session, userInput) {
    // ユーザーの選択をトピックに設定
    const topicMap = {
      '1': this.topics.COLD,
      '2': this.topics.SHOULDER,
      '3': this.topics.SWELLING,
      '4': this.topics.SLEEP,
      '5': this.topics.PERIOD,
      '6': this.topics.FATIGUE
    };
    
    session.topic = topicMap[userInput] || this.topics.COLD;

    const problemMessages = {
      [this.topics.COLD]: `どんな時に一番冷える？

1️⃣ 寝る前  2️⃣ 朝起きた直後  3️⃣ デスクワーク中  4️⃣ 外出時`,
      
      [this.topics.SHOULDER]: `どの場面で肩こりを感じる？

1️⃣ PC作業中  2️⃣ スマホを見ている時  3️⃣ 家事の後  4️⃣ 運転中`,
      
      [this.topics.SWELLING]: `いつむくみを感じる？

1️⃣ 夕方  2️⃣ 朝起きた時  3️⃣ 長時間座った後  4️⃣ 立ち仕事の後`,
      
      [this.topics.SLEEP]: `どの睡眠の問題が一番つらい？

1️⃣ 寝付きが悪い  2️⃣ 夜中に目が覚める  3️⃣ 朝スッキリ起きられない  4️⃣ 眠りが浅い`,
      
      [this.topics.PERIOD]: `生理のどの時期が一番つらい？

1️⃣ 生理前（PMS）  2️⃣ 生理中  3️⃣ 生理後  4️⃣ 排卵期`,
      
      [this.topics.FATIGUE]: `どのタイミングで疲れを感じる？

1️⃣ 朝起きた時  2️⃣ 仕事中  3️⃣ 夕方  4️⃣ 夜寝る前`
    };

    return {
      text: problemMessages[session.topic],
      options: ['1', '2', '3', '4'],
      nextState: this.states.EMPATHY
    };
  }

  /**
   * EMPATHY状態のメッセージ
   */
  generateEmpathyMessage(session) {
    const problemDetails = {
      [this.topics.COLD]: {
        '1': '寝る前',
        '2': '朝起きた直後',
        '3': 'デスクワーク中',
        '4': '外出時'
      },
      [this.topics.SHOULDER]: {
        '1': 'PC作業中',
        '2': 'スマホを見ている時',
        '3': '家事の後',
        '4': '運転中'
      },
      [this.topics.SWELLING]: {
        '1': '夕方',
        '2': '朝起きた時',
        '3': '長時間座った後',
        '4': '立ち仕事の後'
      },
      [this.topics.SLEEP]: {
        '1': '寝付きが悪い',
        '2': '夜中に目が覚める',
        '3': '朝スッキリ起きられない',
        '4': '眠りが浅い'
      },
      [this.topics.PERIOD]: {
        '1': '生理前（PMS）',
        '2': '生理中',
        '3': '生理後',
        '4': '排卵期'
      },
      [this.topics.FATIGUE]: {
        '1': '朝起きた時',
        '2': '仕事中',
        '3': '夕方',
        '4': '夜寝る前'
      }
    };

    const lastInput = session.states[session.states.length - 1]?.input;
    const problemDetail = problemDetails[session.topic]?.[lastInput] || 'その症状';
    session.problem_detail = problemDetail;

    // 詳細質問を追加
    const detailQuestions = {
      [this.topics.COLD]: `さらに詳しく教えてください。

1️⃣ 手足が冷える
2️⃣ お腹が冷える
3️⃣ 全身が冷える
4️⃣ 特定の部位が冷える`,
      
      [this.topics.SHOULDER]: `さらに詳しく教えてください。

1️⃣ 首が痛い
2️⃣ 肩が重い
3️⃣ 背中が痛い
4️⃣ 腕がしびれる`,
      
      [this.topics.SWELLING]: `さらに詳しく教えてください。

1️⃣ 足首がむくむ
2️⃣ ふくらはぎがむくむ
3️⃣ 顔がむくむ
4️⃣ 手がむくむ`,
      
      [this.topics.SLEEP]: `さらに詳しく教えてください。

1️⃣ 寝付きに時間がかかる
2️⃣ 夜中に目が覚める
3️⃣ 朝スッキリ起きられない
4️⃣ 眠りが浅い`,
      
      [this.topics.PERIOD]: `さらに詳しく教えてください。

1️⃣ お腹が痛い
2️⃣ 腰が痛い
3️⃣ 気分が落ち込む
4️⃣ イライラする`,
      
      [this.topics.FATIGUE]: `さらに詳しく教えてください。

1️⃣ 体が重い
2️⃣ 頭がボーッとする
3️⃣ やる気が出ない
4️⃣ 集中力が続かない`
    };

    return {
      text: `なるほど、**${session.topic}/${problemDetail}** は本当にしんどいよね。

${detailQuestions[session.topic]}`,
      options: ['1', '2', '3', '4'],
      nextState: this.states.DETAIL
    };
  }

  /**
   * DETAIL状態のメッセージ
   */
  generateDetailMessage(session, userInput) {
    const detailNames = {
      [this.topics.COLD]: {
        '1': '手足が冷える',
        '2': 'お腹が冷える',
        '3': '全身が冷える',
        '4': '特定の部位が冷える'
      },
      [this.topics.SHOULDER]: {
        '1': '首が痛い',
        '2': '肩が重い',
        '3': '背中が痛い',
        '4': '腕がしびれる'
      },
      [this.topics.SWELLING]: {
        '1': '足首がむくむ',
        '2': 'ふくらはぎがむくむ',
        '3': '顔がむくむ',
        '4': '手がむくむ'
      },
      [this.topics.SLEEP]: {
        '1': '寝付きに時間がかかる',
        '2': '夜中に目が覚める',
        '3': '朝スッキリ起きられない',
        '4': '眠りが浅い'
      },
      [this.topics.PERIOD]: {
        '1': 'お腹が痛い',
        '2': '腰が痛い',
        '3': '気分が落ち込む',
        '4': 'イライラする'
      },
      [this.topics.FATIGUE]: {
        '1': '体が重い',
        '2': '頭がボーッとする',
        '3': 'やる気が出ない',
        '4': '集中力が続かない'
      }
    };

    const detailName = detailNames[session.topic]?.[userInput] || 'その症状';
    session.detail = detailName;

    return {
      text: `なるほど、**${session.topic}/${session.problem_detail}/${detailName}** ですね。

同じ悩みの人も多くて、原因は**血流・自律神経・体温低下**が絡むことが多いんです。

すぐ始められる対策を3つ用意しました。気になる番号を選んでください👇

${this.getSolutionOptions(session.topic)}`,
      options: ['1', '2', '3'],
      nextState: this.states.SOLUTIONS
    };
  }

  /**
   * 解決策の選択肢を取得
   */
  getSolutionOptions(topic) {
    const allSolutions = {
      [this.topics.COLD]: [
        '1️⃣ 即効：**足首ぐるぐる30回＋ふくらはぎ押し**（2分）',
        '2️⃣ 習慣：**就寝前の白湯/生姜湯**（カップ1杯）',
        '3️⃣ 本格：**よもぎ蒸しで芯から温める**（週1〜）',
        '4️⃣ 即効：**手のひらを温める**（1分）',
        '5️⃣ 習慣：**朝の軽い運動**（5分）',
        '6️⃣ 即効：**腹式呼吸**（2分）',
        '7️⃣ 習慣：**温かいスープ**（日常）',
        '8️⃣ 即効：**足湯**（5分）',
        '9️⃣ 習慣：**温かい服装**（日常）',
        '🔟 本格：**よもぎ蒸しで根本改善**（週1〜）'
      ],
      
      [this.topics.SHOULDER]: [
        '1️⃣ 即効：**肩甲骨まわし1分**（1分）',
        '2️⃣ 習慣：**30分ごとの立ち上がり**（30秒）',
        '3️⃣ 本格：**よもぎ蒸しで血行UP**（週1〜）',
        '4️⃣ 即効：**首のストレッチ**（1分）',
        '5️⃣ 習慣：**正しい姿勢**（日常）',
        '6️⃣ 即効：**腕の回転運動**（1分）',
        '7️⃣ 習慣：**温かいシャワー**（5分）',
        '8️⃣ 即効：**背中のストレッチ**（2分）',
        '9️⃣ 習慣：**軽いウォーキング**（10分）',
        '🔟 本格：**よもぎ蒸しで筋肉リラックス**（週1〜）'
      ],
      
      [this.topics.SWELLING]: [
        '1️⃣ 即効：**つま先上下30回**（1分）',
        '2️⃣ 習慣：**水分・塩分リズム調整**（日常）',
        '3️⃣ 本格：**よもぎ蒸し＋発汗**（週1〜）',
        '4️⃣ 即効：**足首の回転**（1分）',
        '5️⃣ 習慣：**軽い運動**（10分）',
        '6️⃣ 即効：**ふくらはぎマッサージ**（2分）',
        '7️⃣ 習慣：**温かい飲み物**（日常）',
        '8️⃣ 即効：**足の上げ下げ**（1分）',
        '9️⃣ 習慣：**適度な水分補給**（日常）',
        '🔟 本格：**よもぎ蒸しで代謝UP**（週1〜）'
      ],
      
      [this.topics.SLEEP]: [
        '1️⃣ 即効：**4-7-8呼吸1分**（1分）',
        '2️⃣ 習慣：**就寝90分前の入浴/足浴**（15分）',
        '3️⃣ 本格：**よもぎ蒸しで深部体温コントロール**（週1〜）',
        '4️⃣ 即効：**軽いストレッチ**（2分）',
        '5️⃣ 習慣：**温かい飲み物**（就寝前）',
        '6️⃣ 即効：**瞑想**（3分）',
        '7️⃣ 習慣：**規則正しい生活**（日常）',
        '8️⃣ 即効：**足湯**（5分）',
        '9️⃣ 習慣：**リラックス音楽**（就寝前）',
        '🔟 本格：**よもぎ蒸しでリラックス**（週1〜）'
      ],
      
      [this.topics.PERIOD]: [
        '1️⃣ 即効：**お腹を温める（カイロ・湯たんぽ）**（15分）',
        '2️⃣ 習慣：**温かい飲み物習慣**（日常）',
        '3️⃣ 本格：**よもぎ蒸しで血行促進**（週1〜）',
        '4️⃣ 即効：**軽いストレッチ**（2分）',
        '5️⃣ 習慣：**温かい食事**（日常）',
        '6️⃣ 即効：**腹式呼吸**（2分）',
        '7️⃣ 習慣：**リラックスタイム**（日常）',
        '8️⃣ 即効：**足湯**（5分）',
        '9️⃣ 習慣：**軽い運動**（10分）',
        '🔟 本格：**よもぎ蒸しで痛み緩和**（週1〜）'
      ],
      
      [this.topics.FATIGUE]: [
        '1️⃣ 即効：**軽いストレッチ**（2分）',
        '2️⃣ 習慣：**温かい飲み物習慣**（日常）',
        '3️⃣ 本格：**よもぎ蒸しで疲労回復**（週1〜）',
        '4️⃣ 即効：**深呼吸**（1分）',
        '5️⃣ 習慣：**軽い運動**（10分）',
        '6️⃣ 即効：**足湯**（5分）',
        '7️⃣ 習慣：**温かい食事**（日常）',
        '8️⃣ 即効：**手のマッサージ**（2分）',
        '9️⃣ 習慣：**十分な睡眠**（日常）',
        '🔟 本格：**よもぎ蒸しでエネルギー回復**（週1〜）'
      ]
    };
    
    const solutions = allSolutions[topic] || allSolutions[this.topics.COLD];
    
    // ランダムに3つを選択（よもぎ蒸しは必ず含める）
    const yomogiSolutions = solutions.filter(s => s.includes('よもぎ蒸し'));
    const otherSolutions = solutions.filter(s => !s.includes('よもぎ蒸し'));
    
    // よもぎ蒸しから1つ、その他から2つをランダム選択
    const selectedYomogi = yomogiSolutions[Math.floor(Math.random() * yomogiSolutions.length)];
    const shuffledOthers = otherSolutions.sort(() => 0.5 - Math.random());
    const selectedOthers = shuffledOthers.slice(0, 2);
    
    return [...selectedOthers, selectedYomogi].join('\n');
  }

  /**
   * アクションステップを取得
   */
  getActionSteps(topic, chosenSolution) {
    const actionSteps = {
      [this.topics.COLD]: {
        '足首ぐるぐる30回＋ふくらはぎ押し': '足首を左右に30回ずつ回す、ふくらはぎを軽く押す',
        '就寝前の白湯/生姜湯': 'カップ1杯の白湯を用意、生姜があればスライス1枚入れる、ゆっくり飲む',
        '手のひらを温める': '手のひらをこすり合わせて温める、1分間続ける',
        '朝の軽い運動': '軽いストレッチ、深呼吸、5分間の軽い運動',
        '腹式呼吸': 'お腹を膨らませながら4秒吸う、6秒かけてゆっくり吐く',
        '温かいスープ': '温かいスープをゆっくり飲む、体を温める',
        '足湯': '38度程度のお湯で足湯、5分間浸かる',
        '温かい服装': '温かい服装に着替える、重ね着をする'
      },
      [this.topics.SHOULDER]: {
        '肩甲骨まわし1分': '肩甲骨を大きく回す、前後左右に動かす',
        '30分ごとの立ち上がり': '30分ごとに立ち上がる、軽く歩く、肩を回す',
        '首のストレッチ': '首をゆっくり左右に倒す、前後に動かす',
        '正しい姿勢': '背筋を伸ばす、肩の力を抜く、正しい姿勢を保つ',
        '腕の回転運動': '腕を大きく回す、前後左右に動かす',
        '温かいシャワー': '温かいシャワーを浴びる、肩周りを温める',
        '背中のストレッチ': '背中を伸ばす、軽く反らす、リラックス',
        '軽いウォーキング': '軽いウォーキング、10分間歩く'
      },
      [this.topics.SWELLING]: {
        'つま先上下30回': 'つま先を上下に30回動かす、足首を回す',
        '水分・塩分リズム調整': '水分をコップ1杯飲む、塩分を控える、軽く歩く',
        '足首の回転': '足首を左右に回す、30回ずつ',
        '軽い運動': '軽いウォーキング、10分間歩く',
        'ふくらはぎマッサージ': 'ふくらはぎを軽くマッサージ、下から上へ',
        '温かい飲み物': '温かい飲み物をゆっくり飲む',
        '足の上げ下げ': '足を上げ下げ、30回繰り返す',
        '適度な水分補給': '適度な水分を補給、一気に飲まない'
      },
      [this.topics.SLEEP]: {
        '4-7-8呼吸1分': '4秒吸う、7秒止める、8秒吐く',
        '就寝90分前の入浴/足浴': '38-40度の湯温、15分程度浸かる',
        '軽いストレッチ': '軽いストレッチ、リラックス',
        '温かい飲み物': '温かい飲み物をゆっくり飲む',
        '瞑想': '静かに座る、呼吸に集中、3分間',
        '規則正しい生活': '規則正しい生活リズムを心がける',
        '足湯': '38度程度のお湯で足湯、5分間浸かる',
        'リラックス音楽': 'リラックスできる音楽を聴く'
      },
      [this.topics.PERIOD]: {
        'お腹を温める（カイロ・湯たんぽ）': 'カイロまたは湯たんぽを用意、お腹に当てる、15分程度温める',
        '温かい飲み物習慣': '温かい飲み物をゆっくり飲む、リラックス',
        '軽いストレッチ': '軽いストレッチ、リラックス',
        '温かい食事': '温かい食事をゆっくり食べる',
        '腹式呼吸': 'お腹を膨らませながら4秒吸う、6秒かけてゆっくり吐く',
        'リラックスタイム': 'リラックスできる時間を作る',
        '足湯': '38度程度のお湯で足湯、5分間浸かる',
        '軽い運動': '軽いウォーキング、10分間歩く'
      },
      [this.topics.FATIGUE]: {
        '軽いストレッチ': '軽いストレッチ、リラックス',
        '温かい飲み物習慣': '温かい飲み物をゆっくり飲む',
        '深呼吸': '深く息を吸う、ゆっくり吐く',
        '軽い運動': '軽いウォーキング、10分間歩く',
        '足湯': '38度程度のお湯で足湯、5分間浸かる',
        '温かい食事': '温かい食事をゆっくり食べる',
        '手のマッサージ': '手を軽くマッサージ、リラックス',
        '十分な睡眠': '十分な睡眠を取る、規則正しい生活'
      }
    };
    
    return actionSteps[topic]?.[chosenSolution] || '軽い運動、リラックス';
  }

  /**
   * SOLUTIONS状態のメッセージ
   */
  generateSolutionsMessage(session, userInput) {
    const solutionNames = {
      [this.topics.COLD]: {
        '1': '足首ぐるぐる30回＋ふくらはぎ押し',
        '2': '就寝前の白湯/生姜湯',
        '3': 'よもぎ蒸しで芯から温める'
      },
      [this.topics.SHOULDER]: {
        '1': '肩甲骨まわし1分',
        '2': '30分ごとの立ち上がり',
        '3': 'よもぎ蒸しで血行UP'
      },
      [this.topics.SWELLING]: {
        '1': 'つま先上下30回',
        '2': '水分・塩分リズム調整',
        '3': 'よもぎ蒸し＋発汗'
      },
      [this.topics.SLEEP]: {
        '1': '4-7-8呼吸1分',
        '2': '就寝90分前の入浴/足浴',
        '3': 'よもぎ蒸しで深部体温コントロール'
      },
      [this.topics.PERIOD]: {
        '1': 'お腹を温める（カイロ・湯たんぽ）',
        '2': '温かい飲み物習慣',
        '3': 'よもぎ蒸しで血行促進'
      },
      [this.topics.FATIGUE]: {
        '1': '軽いストレッチ（2分）',
        '2': '温かい飲み物習慣',
        '3': 'よもぎ蒸しで疲労回復'
      }
    };

    session.chosen_solution = solutionNames[session.topic]?.[userInput] || '選択された解決策';

    // 本格ケア（3番）を選んだ場合はすぐに予約リンクを表示するため、nextStateは不要
    const nextState = this.states.NARROWING;

    // 本格ケア（3番）を選んだ場合はすぐに予約リンクを表示
    if (userInput === '3') {
      return {
        text: `**${session.chosen_solution}** を選んでいただきましたね！

よもぎ蒸しは体の芯から温めるので、${session.topic}にはとても効果的です🌿

[ヨサパーク レーヴ](https://beauty.hotpepper.jp/kr/slnH000550995/coupon/)でよもぎ蒸し体験の予約ができます。

初回限定クーポンもご利用いただけます✨

予約はこちらから：https://beauty.hotpepper.jp/kr/slnH000550995/coupon/`,
        options: [],
        nextState: null,
        isEnd: true
      };
    }

    return {
      text: `**${session.chosen_solution}** を選んでいただきましたね！

いまの生活で**${session.chosen_solution}**は

1️⃣ 今日すぐできる / 2️⃣ 明日以降ならできる / 3️⃣ 道具がなくて難しい`,
      options: ['1', '2', '3'],
      nextState: nextState
    };
  }

  /**
   * NARROWING状態のメッセージ
   */
  generateNarrowingMessage(session, userInput) {
    // ユーザーの選択に応じてメッセージを変更
    let responseText = '';
    
    if (userInput === '1') {
      responseText = `今日すぐできるんですね！素晴らしいです👍

それでは、今すぐ始めましょう！

【今やること（2分）】
① タイマー2分
② ${this.getActionSteps(session.topic, session.chosen_solution)}
③ 終わったら「完了」と送ってね`;
    } else if (userInput === '2') {
      responseText = `明日以降ならできるんですね。無理のない範囲で始めましょう👍

それでは、準備を始めましょう！

【今やること（2分）】
① タイマー2分
② ${this.getActionSteps(session.topic, session.chosen_solution)}
③ 終わったら「完了」と送ってね`;
    } else if (userInput === '3') {
      responseText = `道具が必要なんですね。でも大丈夫です！

道具なしでもできる方法に変更しましょう👍

それでは、代替案で始めましょう！

【今やること（2分）】
① タイマー2分
② ${this.getActionSteps(session.topic, session.chosen_solution)}
③ 終わったら「完了」と送ってね`;
    }

    return {
      text: responseText,
      options: ['はい'],
      nextState: this.states.ACTION
    };
  }

  /**
   * ACTION状態のメッセージ
   */
  generateActionMessage(session, userInput) {
    if (userInput === '完了') {
      return {
        text: `お疲れ様でした！体があたたまる実感あった？

またその時の悩みがあったら相談してね😊

「相談スタート」と送れば何回でも解決方法教えるよ！`,
        options: [],
        nextState: null,
        isEnd: true
      };
    }

    const actionSteps = {
      [this.topics.COLD]: {
        '1': '① タイマー2分 ② 足首を左右に30回ずつ回す ③ ふくらはぎを軽く押す ④ 終わったら「完了」と送ってね',
        '2': '① カップ1杯の白湯を用意 ② 生姜があればスライス1枚入れる ③ ゆっくり飲む ④ 終わったら「完了」と送ってね'
      },
      [this.topics.SHOULDER]: {
        '1': '① タイマー1分 ② 肩甲骨を大きく回す ③ 前後左右に動かす ④ 終わったら「完了」と送ってね',
        '2': '① 30分ごとに立ち上がる ② 軽く歩く ③ 肩を回す ④ 終わったら「完了」と送ってね'
      },
      [this.topics.SWELLING]: {
        '1': '① タイマー1分 ② つま先を上下に30回動かす ③ 足首を回す ④ 終わったら「完了」と送ってね',
        '2': '① 水分をコップ1杯飲む ② 塩分を控える ③ 軽く歩く ④ 終わったら「完了」と送ってね'
      },
      [this.topics.SLEEP]: {
        '1': '① タイマー1分 ② 4秒吸う ③ 7秒止める ④ 8秒吐く ⑤ 終わったら「完了」と送ってね',
        '2': '① 就寝90分前にお風呂に入る ② 38-40度の湯温 ③ 15分程度浸かる ④ 終わったら「完了」と送ってね'
      },
      [this.topics.PERIOD]: {
        '1': '① カイロまたは湯たんぽを用意 ② お腹に当てる ③ 15分程度温める ④ 終わったら「完了」と送ってね',
        '2': '① 温かい飲み物を用意 ② ゆっくり飲む ③ リラックス ④ 終わったら「完了」と送ってね'
      },
      [this.topics.FATIGUE]: {
        '1': '① タイマー2分 ② 軽いストレッチ ③ 深呼吸 ④ 終わったら「完了」と送ってね',
        '2': '① 温かい飲み物を用意 ② ゆっくり飲む ③ リラックス ④ 終わったら「完了」と送ってね'
      }
    };

    const lastSolutionInput = session.states.find(s => s.state === this.states.SOLUTIONS)?.input;
    const actionStep = actionSteps[session.topic]?.[lastSolutionInput] || '① タイマー2分 ② 軽い運動 ③ 終わったら「完了」と送ってね';

    return {
      text: `【今やること（2分）】

${actionStep}`,
      options: ['完了'],
      nextState: this.states.ACTION
    };
  }

  /**
   * YOMOGI_RECOMMEND状態のメッセージ
   */
  generateYomogiRecommendMessage(session, userInput) {
    if (userInput) {
      // ユーザーが選択した場合
      if (userInput === '1' || userInput === '2') {
        return {
          text: `よもぎ蒸し体験の予約はこちらからできますよ🌿

https://beauty.hotpepper.jp/kr/slnH000550995/coupon/

初回限定クーポンもご利用いただけます✨`,
          options: [],
          nextState: null,
          isEnd: true
        };
      } else if (userInput === '3') {
        // 自宅セルフを先に試す場合はSOLUTIONSに戻る
        session.current_state = this.states.SOLUTIONS;
        return this.generateSolutionsMessage(session, '2'); // 習慣系の解決策を提案
      }
    }

    return {
      text: `本格ケアを選んでくれてありがとう。よもぎ蒸しは**深部体温↑・血流↑・リラックス**に強いよ。

体質や予定に合うように、次から選んでね👇

1️⃣ 初回体験（30分）  2️⃣ しっかり発汗（45分）  3️⃣ 家でのセルフを先に試す

※体調不良・妊娠中・皮膚トラブルは事前に相談してね`,
      options: ['1', '2', '3'],
      nextState: this.states.YOMOGI_RECOMMEND
    };
  }

  /**
   * 状態ログを記録
   */
  logState(session, state, input) {
    session.states.push({
      state: state,
      input: input,
      ts: new Date().toISOString()
    });
  }

  /**
   * セッションを次の状態に進める
   */
  advanceSession(session, userInput) {
    const message = this.generateMessage(session, userInput);
    
    if (message.nextState) {
      session.current_state = message.nextState;
    }

    // 完了時の処理
    if (message.isCompletion) {
      if (userInput === '1') {
        session.reminder = '22:00(daily)';
      }
      
      // 終了メッセージ
      const endMessage = `今日はここまで👌 まずは**${session.chosen_solution}**を3日間。

さらに**根本から温めたい/発汗を実感したい**と感じたら、**よもぎ蒸し**も相性いいよ🌿（無理に勧めないから安心してね）`;
      
      return {
        text: endMessage,
        options: [],
        nextState: null,
        isEnd: true
      };
    }

    // セッション終了時の処理
    if (message.isEnd) {
      session.isCompleted = true;
      session.completed_at = new Date().toISOString();
      
      // スプレッドシートへの保存はapp.jsで行うため、ここではコメントアウト
      // this.saveSessionToSheets(session);
    }

    return message;
  }

  /**
   * セッションのJSONログを取得
   */
  getSessionLog(session) {
    return {
      user_id: session.user_id,
      session_id: session.session_id,
      states: session.states,
      topic: session.topic,
      problem_detail: session.problem_detail,
      chosen_solution: session.chosen_solution,
      reminder: session.reminder,
      created_at: session.created_at,
      completed_at: new Date().toISOString()
    };
  }

  /**
   * セッションをスプレッドシートに保存
   */
  async saveSessionToSheets(session) {
    try {
      const sessionLog = this.getSessionLog(session);
      await this.sheetsLogger.logConversation(sessionLog);
    } catch (error) {
      console.error('❌ スプレッドシート保存エラー:', error);
    }
  }
}

module.exports = ConversationFlowManager;
