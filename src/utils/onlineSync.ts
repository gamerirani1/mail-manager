import { GmailAccount, Folder, TrashAccount } from '../types';
import { TelegramConfig } from './telegram';

export interface GlobalServerState {
  accounts: GmailAccount[];
  folders: Folder[];
  trashAccounts: TrashAccount[];
  appUsername: string;
  appPassword: string;
  biometricCredentialId: string;
  telegramConfig: TelegramConfig;
  darkMode: boolean;
  updatedAt: string;
  version: number;
}

interface GlobalStateResponse {
  success: boolean;
  state?: GlobalServerState;
  error?: string;
}

export const fetchGlobalServerState = async (): Promise<GlobalStateResponse> => {
  try {
    const response = await fetch('/api/state', {
      cache: 'no-store',
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      return {
        success: false,
        error: data.error || `خطا در دریافت اطلاعات از سرور (${response.status})`,
      };
    }
    return {
      success: true,
      state: data.state,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'ارتباط با سرور برقرار نشد.',
    };
  }
};

export const saveGlobalServerState = async (
  partialState: Partial<Omit<GlobalServerState, 'updatedAt' | 'version'>>
): Promise<GlobalStateResponse> => {
  try {
    const response = await fetch('/api/state', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(partialState),
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      return {
        success: false,
        error: data.error || `خطا در ذخیره‌سازی در سرور (${response.status})`,
      };
    }
    return {
      success: true,
      state: data.state,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'ارتباط با سرور برای ذخیره‌سازی برقرار نشد.',
    };
  }
};
