const { google } = require('googleapis');

class SheetsLogger {
  constructor() {
    this.auth = null;
    this.sheets = null;
    this.spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
    this.initializeAuth();
  }

  /**
   * Google Sheets APIの認証を初期化
   */
  async initializeAuth() {
    try {
      // 環境変数が設定されているかチェック
      if (!process.env.GOOGLE_SERVICE_ACCOUNT_KEY) {
        console.log('⚠️ GOOGLE_SERVICE_ACCOUNT_KEYが設定されていません');
        return;
      }

      // サービスアカウントキーを環境変数から取得
      let serviceAccountKey;
      try {
        serviceAccountKey = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY);
      } catch (parseError) {
        console.error('❌ GOOGLE_SERVICE_ACCOUNT_KEYのJSON形式が正しくありません');
        return;
      }
      
      this.auth = new google.auth.GoogleAuth({
        credentials: serviceAccountKey,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
      });

      this.sheets = google.sheets({ version: 'v4', auth: this.auth });
      console.log('✅ Google Sheets API認証完了');
    } catch (error) {
      console.error('❌ Google Sheets API認証エラー:', error.message);
      console.log('⚠️ Google Sheets機能は無効化されます');
    }
  }

  /**
   * 会話ログをスプレッドシートに保存
   */
  async logConversation(sessionLog) {
    try {
      if (!this.sheets || !this.spreadsheetId) {
        console.log('⚠️ Google Sheets APIが設定されていません');
        return;
      }

      const timestamp = new Date().toISOString();
      const row = [
        timestamp,                                    // 日時
        sessionLog.user_id,                          // ユーザーID
        sessionLog.topic || '',                      // 悩みの種類
        sessionLog.problem_detail || '',             // 詳細
        sessionLog.detail || '',                     // さらに詳細
        sessionLog.chosen_solution || '',            // 選択された解決策
        sessionLog.isCompleted ? '完了' : '未完了',   // 完了状況
        JSON.stringify(sessionLog.states, null, 2)   // 会話の流れ
      ];

      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: 'シート1!A:H',
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        resource: {
          values: [row]
        }
      });

      console.log('✅ 会話ログをスプレッドシートに保存しました');
      console.log('📊 保存データ:', JSON.stringify(row, null, 2));
    } catch (error) {
      console.error('❌ スプレッドシート保存エラー:', error);
    }
  }

  /**
   * スプレッドシートのヘッダーを設定
   */
  async setupHeaders() {
    try {
      if (!this.sheets || !this.spreadsheetId) {
        return;
      }

      const headers = [
        '日時',
        'ユーザーID', 
        '悩みの種類',
        '詳細',
        'さらに詳細',
        '選択された解決策',
        '完了状況',
        '会話の流れ'
      ];

      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: 'シート1!A1:H1',
        valueInputOption: 'RAW',
        resource: {
          values: [headers]
        }
      });

      console.log('✅ スプレッドシートヘッダーを設定しました');
    } catch (error) {
      console.error('❌ ヘッダー設定エラー:', error);
    }
  }

  /**
   * 統計情報を取得
   */
  async getStatistics() {
    try {
      if (!this.sheets || !this.spreadsheetId) {
        return null;
      }

      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: 'シート1!A:H'
      });

      const rows = response.data.values || [];
      if (rows.length <= 1) {
        return { total: 0, topics: {} };
      }

      // ヘッダーを除いたデータ行を処理
      const dataRows = rows.slice(1);
      const stats = {
        total: dataRows.length,
        topics: {},
        completionRate: 0
      };

      let completedCount = 0;

      dataRows.forEach(row => {
        const topic = row[2] || '不明';
        const isCompleted = row[6] === '完了';

        stats.topics[topic] = (stats.topics[topic] || 0) + 1;
        if (isCompleted) {
          completedCount++;
        }
      });

      stats.completionRate = (completedCount / stats.total * 100).toFixed(1);

      return stats;
    } catch (error) {
      console.error('❌ 統計情報取得エラー:', error);
      return null;
    }
  }
}

module.exports = SheetsLogger;
