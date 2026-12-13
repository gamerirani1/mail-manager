export interface TelegramConfig {
  botToken: string;
  chatId: string;
  backupEnabled?: boolean;
  backupInterval?: number; // interval value
  backupIntervalUnit?: 'minute' | 'hour' | 'day'; // unit
  lastBackupTime?: string; // ISO string
}

export const sendTelegramNotification = async (
  config: TelegramConfig,
  messageText: string
): Promise<{ success: boolean; error?: string }> => {
  if (!config.botToken.trim() || !config.chatId.trim()) {
    return { success: false, error: 'توکن ربات یا آیدی چت وارد نشده است.' };
  }

  const token = config.botToken.trim();
  const chatId = config.chatId.trim();

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: messageText,
        parse_mode: 'HTML',
      }),
    });

    const data = await response.json();
    if (data.ok) {
      return { success: true };
    } else {
      return { success: false, error: data.description || 'خطا در ارسال پیام به تلگرام' };
    }
  } catch (err: any) {
    return { success: false, error: err?.message || 'ارتباط با API تلگرام برقرار نشد.' };
  }
};

export const sendTelegramBackup = async (
  config: TelegramConfig,
  backupData: any
): Promise<{ success: boolean; error?: string }> => {
  if (!config.botToken.trim() || !config.chatId.trim()) {
    return { success: false, error: 'توکن ربات یا آیدی چت وارد نشده است.' };
  }

  const token = config.botToken.trim();
  const chatId = config.chatId.trim();

  try {
    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const timeFormatted = new Date().toISOString().replace(/[:.]/g, '-');
    const file = new File([blob], `gmail_backup_${timeFormatted}.json`, { type: 'application/json' });

    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('document', file);
    formData.append('caption', `📂 <b>پشتیبان‌گیری خودکار دیتابیس جیمیل‌ها</b>\n\n✅ فایل پشتیبان با موفقیت ارسال شد.\n📅 <b>تاریخ:</b> ${new Date().toLocaleString('fa-IR')}\n🔐 <b>امنیت:</b> رمزنگاری محلی`);
    formData.append('parse_mode', 'HTML');

    const response = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    if (data.ok) {
      return { success: true };
    } else {
      return { success: false, error: data.description || 'خطا در ارسال فایل به تلگرام' };
    }
  } catch (err: any) {
    return { success: false, error: err?.message || 'ارتباط با API تلگرام برقرار نشد.' };
  }
};
