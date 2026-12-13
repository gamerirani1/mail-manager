import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

interface AppState {
  accounts: any[];
  folders: any[];
  trashAccounts: any[];
  appUsername: string;
  appPassword: string;
  biometricCredentialId: string;
  telegramConfig: {
    botToken: string;
    chatId: string;
    backupEnabled?: boolean;
    backupInterval?: number;
    backupIntervalUnit?: 'minute' | 'hour' | 'day';
    lastBackupTime?: string;
  };
  darkMode: boolean;
  updatedAt: string;
  version: number;
}

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// File storage path for persistent server data across server restarts
const DATA_DIR = path.join(process.cwd(), 'data');
const APP_STATE_FILE = path.join(DATA_DIR, 'app_store.json');

const createDefaultAppState = (): AppState => ({
  accounts: [],
  folders: [],
  trashAccounts: [],
  appUsername: '',
  appPassword: '',
  biometricCredentialId: '',
  telegramConfig: {
    botToken: '',
    chatId: '',
  },
  darkMode: false,
  updatedAt: new Date().toISOString(),
  version: 0,
});

// Global shared state for all users
let appState: AppState = createDefaultAppState();

// Load stored global app state from disk if available
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(APP_STATE_FILE)) {
    const rawState = fs.readFileSync(APP_STATE_FILE, 'utf-8');
    const parsed = JSON.parse(rawState);
    appState = {
      ...createDefaultAppState(),
      ...parsed,
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      folders: Array.isArray(parsed.folders) ? parsed.folders : [],
      trashAccounts: Array.isArray(parsed.trashAccounts) ? parsed.trashAccounts : [],
      appUsername: typeof parsed.appUsername === 'string' ? parsed.appUsername : '',
      appPassword: typeof parsed.appPassword === 'string' ? parsed.appPassword : '',
      telegramConfig: {
        botToken: '',
        chatId: '',
        ...(parsed.telegramConfig || {}),
      },
    };
    console.log(`[AppServer] Loaded global app state (v${appState.version}, ${appState.accounts.length} accounts).`);
  }
} catch (err) {
  console.error('[AppServer] Error loading global app state:', err);
}

const saveAppStateToDisk = () => {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(APP_STATE_FILE, JSON.stringify(appState, null, 2), 'utf-8');
  } catch (err) {
    console.error('[AppServer] Error saving global app state to disk:', err);
  }
};

// Global Shared State API (saved on server for everyone)
app.get('/api/state', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    state: appState,
  });
});

const updateAppStateHandler = (req: express.Request, res: express.Response) => {
  const body = req.body || {};
  const nextState: AppState = {
    ...appState,
    updatedAt: new Date().toISOString(),
    version: appState.version + 1,
  };

  if (body.accounts !== undefined) {
    if (!Array.isArray(body.accounts)) {
      return res.status(400).json({ success: false, error: 'فرمت لیست جیمیل‌ها نامعتبر است.' });
    }
    nextState.accounts = body.accounts;
  }

  if (body.folders !== undefined) {
    if (!Array.isArray(body.folders)) {
      return res.status(400).json({ success: false, error: 'فرمت لیست تگ‌ها نامعتبر است.' });
    }
    nextState.folders = body.folders;
  }

  if (body.trashAccounts !== undefined) {
    if (!Array.isArray(body.trashAccounts)) {
      return res.status(400).json({ success: false, error: 'فرمت سطل بازیافت نامعتبر است.' });
    }
    nextState.trashAccounts = body.trashAccounts;
  }

  if (typeof body.appUsername === 'string') {
    nextState.appUsername = body.appUsername;
  }

  if (typeof body.appPassword === 'string') {
    nextState.appPassword = body.appPassword;
  }

  if (typeof body.biometricCredentialId === 'string') {
    nextState.biometricCredentialId = body.biometricCredentialId;
  }

  if (body.telegramConfig && typeof body.telegramConfig === 'object') {
    nextState.telegramConfig = {
      ...appState.telegramConfig,
      ...body.telegramConfig,
    };
  }

  if (typeof body.darkMode === 'boolean') {
    nextState.darkMode = body.darkMode;
  }

  appState = nextState;
  saveAppStateToDisk();

  return res.json({
    success: true,
    state: appState,
  });
};

app.put('/api/state', updateAppStateHandler);
app.post('/api/state', updateAppStateHandler);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
