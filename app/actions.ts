'use server';

// This is a proxy to Google Apps Script Web App
// The user needs to deploy an Apps Script and provide the URL as an environment variable
const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbyryZMa-k03VKwoy5EStCr6kYvJginiQ8gjjKYTCESbtSK5kmd-j8bYjgkTyoJCkFys/exec';

export async function saveGameResult(name: string, timeSeconds: number, formattedTime: string) {
  if (!WEB_APP_URL) {
    console.warn('GOOGLE_SHEETS_WEB_APP_URL is not set');
    return { success: false, message: 'API URL not configured' };
  }

  try {
    const response = await fetch(WEB_APP_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'save',
        name,
        timeSeconds,
        formattedTime,
      }),
    });
    return await response.json();
  } catch (error) {
    console.error('Failed to save result:', error);
    return { success: false, error: 'Network error' };
  }
}

export async function getTopRankings() {
  if (!WEB_APP_URL) {
    // Default dummy data if not configured
    return [
      { name: '홍길동', formattedTime: '00:45', timeSeconds: 45 },
      { name: '이순신', formattedTime: '01:10', timeSeconds: 70 },
      { name: '강감찬', formattedTime: '01:30', timeSeconds: 90 },
    ];
  }

  try {
    const response = await fetch(`${WEB_APP_URL}?action=getRank`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch rankings:', error);
    return [];
  }
}
