import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from 'react';
import { GmailAccount, Folder, ViewTab, ToastMessage, FolderNote, TrashAccount, getNonEmptyFolderNoteItems } from './types';
import { Header, HeaderSelectionState, HeaderFilterBarProps } from './components/Header';
import { AccountsView } from './components/AccountsView';
import { TrashView } from './components/TrashView';
import { AccountModal } from './components/AccountModal';
import { FolderModal } from './components/FolderModal';
import { AssignFolderModal } from './components/AssignFolderModal';
import { TagsManagementModal } from './components/TagsManagementModal';
import { ManageFolderAccountsModal } from './components/ManageFolderAccountsModal';
import { FolderNoteModal } from './components/FolderNoteModal';
import { SettingsModal } from './components/SettingsModal';
import { LockScreenModal } from './components/LockScreenModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { Toast } from './components/Toast';
import { TelegramConfig, sendTelegramNotification, sendTelegramBackup } from './utils/telegram';
import {
  GlobalServerState,
  fetchGlobalServerState,
  saveGlobalServerState,
} from './utils/onlineSync';
import { Search, Plus, RefreshCw, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  BANNER_VARIANTS,
  VIEW_TRANSITION_VARIANTS,
  MODAL_PANEL_VARIANTS,
} from './utils/motion';

const DEFAULT_TELEGRAM_CONFIG: TelegramConfig = {
  botToken: '',
  chatId: '',
};

export default function App() {
  // Server state loading & synchronization refs
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [serverLoadError, setServerLoadError] = useState<string | null>(null);

  const [accounts, setAccounts] = useState<GmailAccount[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [trashAccounts, setTrashAccounts] = useState<TrashAccount[]>([]);

  const [activeTab, setActiveTab] = useState<ViewTab>('tree');
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectionBar, setSelectionBar] = useState<HeaderSelectionState | null>(null);

  // Lifted Accounts Filter States (shared between sticky Header bar and AccountsView)
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [accountTypeFilter, setAccountTypeFilter] = useState<'all' | 'master' | 'sub'>('all');
  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>([]);
  const [excludedFolderIds, setExcludedFolderIds] = useState<string[]>([]);
  const [tagMatchMode, setTagMatchMode] = useState<'any' | 'all'>('any');
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [noteFolderIdFilter, setNoteFolderIdFilter] = useState<string>('all');
  const [noteTextQuery, setNoteTextQuery] = useState<string>('');

  const [darkMode, setDarkMode] = useState<boolean>(false);

  // Username, Password and Security (loaded from and saved to server)
  const [appUsername, setAppUsername] = useState<string>('');
  const [appPassword, setAppPassword] = useState<string>('');
  const [biometricCredentialId, setBiometricCredentialId] = useState<string>('');
  const [telegramConfig, setTelegramConfig] = useState<TelegramConfig>(DEFAULT_TELEGRAM_CONFIG);
  const [isLocked, setIsLocked] = useState<boolean>(true);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isOnlineSyncing, setIsOnlineSyncing] = useState<boolean>(false);

  // Modals state
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<GmailAccount | null>(null);
  const [defaultMasterId, setDefaultMasterId] = useState<string | undefined>(undefined);

  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);

  const [isTagsManagementModalOpen, setIsTagsManagementModalOpen] = useState(false);
  const [isManageFolderAccountsModalOpen, setIsManageFolderAccountsModalOpen] = useState(false);

  const [isAssignFolderModalOpen, setIsAssignFolderModalOpen] = useState(false);
  const [assigningAccount, setAssigningAccount] = useState<GmailAccount | null>(null);

  const [deleteConfirmState, setDeleteConfirmState] = useState<{
    isOpen: boolean;
    accountsToDelete: GmailAccount[];
  }>({
    isOpen: false,
    accountsToDelete: [],
  });
  const [trashTriggerKey, setTrashTriggerKey] = useState<number>(0);

  // Pull-to-refresh states & refs
  const [pullDistance, setPullDistance] = useState<number>(0);
  const [isPullRefreshing, setIsPullRefreshing] = useState<boolean>(false);
  const pullStartYRef = useRef<number | null>(null);
  const pullStartXRef = useRef<number | null>(null);
  const isPullGestureRef = useRef<boolean>(false);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  // Refs to always access latest state inside async callbacks / intervals
  const accountsRef = useRef<GmailAccount[]>(accounts);
  const foldersRef = useRef<Folder[]>(folders);
  const trashAccountsRef = useRef<TrashAccount[]>(trashAccounts);
  const telegramConfigRef = useRef<TelegramConfig>(telegramConfig);
  const serverVersionRef = useRef<number>(-1);
  const pendingSavesRef = useRef<number>(0);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    accountsRef.current = accounts;
  }, [accounts]);

  useEffect(() => {
    foldersRef.current = folders;
  }, [folders]);

  useEffect(() => {
    trashAccountsRef.current = trashAccounts;
  }, [trashAccounts]);

  useEffect(() => {
    telegramConfigRef.current = telegramConfig;
  }, [telegramConfig]);

  // Toast Helper
  const addToast = useCallback((
    title: string,
    type: ToastMessage['type'] = 'success',
    action?: ToastMessage['action']
  ) => {
    const newToast: ToastMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      type,
      action,
    };
    setToasts((prev) => [...prev, newToast]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyServerState = useCallback((state: GlobalServerState) => {
    setAccounts(Array.isArray(state.accounts) ? state.accounts : []);
    setFolders(Array.isArray(state.folders) ? state.folders : []);
    setTrashAccounts(Array.isArray(state.trashAccounts) ? state.trashAccounts : []);
    setAppUsername(typeof state.appUsername === 'string' ? state.appUsername : '');
    setAppPassword(typeof state.appPassword === 'string' ? state.appPassword : '');
    setBiometricCredentialId(typeof state.biometricCredentialId === 'string' ? state.biometricCredentialId : '');
    setTelegramConfig({
      ...DEFAULT_TELEGRAM_CONFIG,
      ...(state.telegramConfig || {}),
    });
    setDarkMode(Boolean(state.darkMode));
    serverVersionRef.current = typeof state.version === 'number' ? state.version : 0;
  }, []);

  const loadInitialServerState = useCallback(async () => {
    setIsInitialLoading(true);
    setServerLoadError(null);
    const res = await fetchGlobalServerState();
    if (res.success && res.state) {
      applyServerState(res.state);
      setIsInitialLoading(false);
    } else {
      setServerLoadError(res.error || 'خطا در دریافت اطلاعات از سرور.');
      setIsInitialLoading(false);
    }
  }, [applyServerState]);

  // Initial load from server on mount
  useEffect(() => {
    loadInitialServerState();
  }, [loadInitialServerState]);

  // Sequential server persistence helper
  const persistToServer = useCallback(
    (partialState: Partial<Omit<GlobalServerState, 'updatedAt' | 'version'>>) => {
      pendingSavesRef.current += 1;
      setIsOnlineSyncing(true);

      const task = saveQueueRef.current.then(async () => {
        try {
          const res = await saveGlobalServerState(partialState);
          if (res.success && res.state) {
            serverVersionRef.current = Math.max(serverVersionRef.current, res.state.version);
          } else {
            addToast(res.error || 'خطا در ذخیره‌سازی اطلاعات در سرور', 'error');
          }
        } finally {
          pendingSavesRef.current = Math.max(0, pendingSavesRef.current - 1);
          if (pendingSavesRef.current === 0) {
            setIsOnlineSyncing(false);
          }
        }
      });

      saveQueueRef.current = task.catch(() => {});
      return task;
    },
    [addToast]
  );

  // Live background polling from server so all users stay synchronized
  useEffect(() => {
    if (isInitialLoading || serverLoadError) return;

    const intervalId = setInterval(async () => {
      if (pendingSavesRef.current > 0) return;
      const res = await fetchGlobalServerState();
      if (res.success && res.state && pendingSavesRef.current === 0) {
        if (res.state.version > serverVersionRef.current) {
          applyServerState(res.state);
        }
      }
    }, 4000);

    return () => clearInterval(intervalId);
  }, [isInitialLoading, serverLoadError, applyServerState]);

  // Sync dark mode class on <html> atomically without triggering CSS transition storms on mobile
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', darkMode ? '#050605' : '#ffffff');
    }
    // Flush styles before re-enabling interactive transitions on the next animation frame
    void root.offsetWidth;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      root.classList.remove('theme-switching');
    };
  }, [darkMode]);

  // Dark mode toggle (persisted on server)
  const handleToggleDarkMode = () => {
    const nextDark = !darkMode;
    document.documentElement.classList.add('theme-switching');
    setDarkMode(nextDark);
    persistToServer({ darkMode: nextDark });
  };

  // Copy helper
  const handleCopyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    addToast(`${label} کپی شد: ${text.slice(0, 20)}...`, 'success');
  };

  // Save/Edit Account
  const handleSaveAccount = (accountData: Partial<GmailAccount>) => {
    let nextAccounts: GmailAccount[];
    if (accountData.id) {
      nextAccounts = accountsRef.current.map((acc) =>
        acc.id === accountData.id
          ? ({
              ...acc,
              ...accountData,
              updatedAt: new Date().toISOString(),
            } as GmailAccount)
          : acc
      );
      setAccounts(nextAccounts);
      persistToServer({ accounts: nextAccounts });
      addToast('اطلاعات جیمیل با موفقیت در سرور بروزرسانی شد', 'success');
    } else {
      const newAcc: GmailAccount = {
        id: `acc-${Date.now()}`,
        email: accountData.email || '',
        alias: accountData.alias || '',
        type: accountData.type || 'master',
        masterAccountId: accountData.type === 'sub' ? accountData.masterAccountId : undefined,
        folderIds: accountData.folderIds || [],
        folderNotes: accountData.folderNotes || {},
        recoveryEmail: accountData.recoveryEmail,
        recoveryPhone: accountData.recoveryPhone,
        password: accountData.password,
        twoFactorEnabled: accountData.twoFactorEnabled ?? true,
        status: accountData.status || 'active',
        notes: accountData.notes,
        tags: accountData.tags || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      nextAccounts = [newAcc, ...accountsRef.current];
      setAccounts(nextAccounts);
      persistToServer({ accounts: nextAccounts });
      addToast(
        newAcc.type === 'master'
          ? 'جیمیل مستر جدید در سرور ذخیره شد'
          : 'جیمیل زیرمجموعه جدید با موفقیت در سرور ایجاد شد',
        'success'
      );
    }
  };

  // Open Delete Confirmation Modal for single account
  const handleDeleteAccount = (id: string) => {
    const target = accountsRef.current.find((a) => a.id === id);
    if (!target) return;
    setDeleteConfirmState({
      isOpen: true,
      accountsToDelete: [target],
    });
  };

  // Open Delete Confirmation Modal for multiple accounts (Batch Delete)
  const handleDeleteAccounts = (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    const targetSet = new Set(ids);
    const targets = accountsRef.current.filter((a) => targetSet.has(a.id));
    if (targets.length === 0) return;
    setDeleteConfirmState({
      isOpen: true,
      accountsToDelete: targets,
    });
  };

  // Confirm delete and trigger Undo Toast
  const handleConfirmDelete = () => {
    const targets = deleteConfirmState.accountsToDelete;
    if (targets.length === 0) return;

    const targetIds = new Set(targets.map((a) => a.id));
    const backupAccounts = [...targets];
    const now = new Date().toISOString();

    const newTrashItems: TrashAccount[] = targets.map((acc) => ({
      ...acc,
      deletedAt: now,
    }));

    const nextAccounts = accountsRef.current.filter((a) => !targetIds.has(a.id));
    const existingTrashIds = new Set(trashAccountsRef.current.map((t) => t.id));
    const filteredNewTrash = newTrashItems.filter((t) => !existingTrashIds.has(t.id));
    const nextTrash = [...filteredNewTrash, ...trashAccountsRef.current];

    setAccounts(nextAccounts);
    setTrashAccounts(nextTrash);
    persistToServer({ accounts: nextAccounts, trashAccounts: nextTrash });

    // Trigger bounce/pulse animation on header trash button
    setTrashTriggerKey((prev) => prev + 1);
    setDeleteConfirmState({ isOpen: false, accountsToDelete: [] });

    const isBulk = backupAccounts.length > 1;
    const toastTitle = isBulk
      ? `${backupAccounts.length} جیمیل به سطل بازیافت منتقل شدند`
      : `جیمیل "${backupAccounts[0].alias || backupAccounts[0].email}" به سطل بازیافت منتقل شد`;

    addToast(toastTitle, 'warning', {
      label: 'بازگردانی',
      onClick: () => {
        const currentAccounts = accountsRef.current;
        const existingIds = new Set(currentAccounts.map((a) => a.id));
        const toRestore = backupAccounts.filter((a) => !existingIds.has(a.id));
        const restoredAccounts = [...toRestore, ...currentAccounts];
        const remainingTrash = trashAccountsRef.current.filter((t) => !targetIds.has(t.id));

        setAccounts(restoredAccounts);
        setTrashAccounts(remainingTrash);
        persistToServer({ accounts: restoredAccounts, trashAccounts: remainingTrash });

        addToast(
          isBulk
            ? `${backupAccounts.length} جیمیل با موفقیت بازگردانی شدند`
            : 'جیمیل با موفقیت بازگردانی شد',
          'success'
        );
      },
    });
  };

  // Trash view handlers
  const handleRestoreAccountFromTrash = (id: string) => {
    const target = trashAccountsRef.current.find((t) => t.id === id);
    if (!target) return;
    const { deletedAt: _deletedAt, ...restoredAccount } = target;

    const nextAccounts = accountsRef.current.some((a) => a.id === id)
      ? accountsRef.current
      : [restoredAccount, ...accountsRef.current];
    const nextTrash = trashAccountsRef.current.filter((t) => t.id !== id);

    setAccounts(nextAccounts);
    setTrashAccounts(nextTrash);
    persistToServer({ accounts: nextAccounts, trashAccounts: nextTrash });
    addToast(`جیمیل "${target.alias || target.email}" بازیابی شد`, 'success');
  };

  const handleRestoreAccountsFromTrash = (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    const idSet = new Set(ids);
    const targets = trashAccountsRef.current.filter((t) => idSet.has(t.id));
    if (targets.length === 0) return;

    const restoredAccounts: GmailAccount[] = targets.map(({ deletedAt: _deletedAt, ...rest }) => rest);
    const existingIds = new Set(accountsRef.current.map((a) => a.id));
    const filteredRestored = restoredAccounts.filter((a) => !existingIds.has(a.id));

    const nextAccounts = [...filteredRestored, ...accountsRef.current];
    const nextTrash = trashAccountsRef.current.filter((t) => !idSet.has(t.id));

    setAccounts(nextAccounts);
    setTrashAccounts(nextTrash);
    persistToServer({ accounts: nextAccounts, trashAccounts: nextTrash });
    addToast(`${targets.length} جیمیل با موفقیت بازیابی شدند`, 'success');
  };

  const handlePermanentlyDeleteAccountFromTrash = (id: string) => {
    const nextTrash = trashAccountsRef.current.filter((t) => t.id !== id);
    setTrashAccounts(nextTrash);
    persistToServer({ trashAccounts: nextTrash });
    addToast('جیمیل به طور دائمی از سرور پاکسازی شد', 'info');
  };

  const handlePermanentlyDeleteAccountsFromTrash = (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    const idSet = new Set(ids);
    const nextTrash = trashAccountsRef.current.filter((t) => !idSet.has(t.id));
    setTrashAccounts(nextTrash);
    persistToServer({ trashAccounts: nextTrash });
    addToast(`${ids.length} جیمیل برای همیشه از سرور پاک شدند`, 'info');
  };

  const handleEmptyTrash = () => {
    setTrashAccounts([]);
    persistToServer({ trashAccounts: [] });
    addToast('سطل بازیافت سرور کاملاً پاکسازی شد', 'info');
  };

  // Open modal to add Sub-account under a specific Master
  const handleOpenAddSubAccount = (masterId: string) => {
    setEditingAccount(null);
    setDefaultMasterId(masterId);
    setIsAccountModalOpen(true);
  };

  // Open modal to add generic account
  const handleOpenAddAccountModal = (masterId?: string) => {
    setEditingAccount(null);
    setDefaultMasterId(masterId);
    setIsAccountModalOpen(true);
  };

  // Open Edit Account modal
  const handleOpenEditAccount = (account: GmailAccount) => {
    setEditingAccount(account);
    setDefaultMasterId(undefined);
    setIsAccountModalOpen(true);
  };

  // Folder CRUD
  const handleSaveFolder = (folderData: Partial<Folder>) => {
    let nextFolders: Folder[];
    if (folderData.id) {
      nextFolders = foldersRef.current.map((f) =>
        f.id === folderData.id ? ({ ...f, ...folderData } as Folder) : f
      );
      setFolders(nextFolders);
      persistToServer({ folders: nextFolders });
      addToast('اطلاعات تگ در سرور بروزرسانی شد', 'success');
    } else {
      const newFolder: Folder = {
        id: `f-${Date.now()}`,
        name: folderData.name || 'تگ جدید',
        description: folderData.description,
        color: folderData.color || 'sky',
        createdAt: new Date().toISOString(),
      };
      nextFolders = [...foldersRef.current, newFolder];
      setFolders(nextFolders);
      persistToServer({ folders: nextFolders });
      addToast(`تگ جدید "${newFolder.name}" در سرور ایجاد شد`, 'success');
    }
  };

  const handleDeleteFolder = (folderId: string) => {
    const folder = foldersRef.current.find((f) => f.id === folderId);
    if (!folder) return;

    if (
      confirm(
        `آیا از حذف تگ "${folder.name}" اطمینان دارید؟ اکانت‌های مربوط به آن حذف نخواهند شد.`
      )
    ) {
      const nextFolders = foldersRef.current.filter((f) => f.id !== folderId);
      const nextAccounts = accountsRef.current.map((acc) => ({
        ...acc,
        folderIds: acc.folderIds.filter((id) => id !== folderId),
      }));
      setFolders(nextFolders);
      setAccounts(nextAccounts);
      persistToServer({ folders: nextFolders, accounts: nextAccounts });
      addToast('تگ از سرور حذف شد', 'warning');
    }
  };

  // Assign Folders to Account
  const handleSaveAccountFolders = (
    accountId: string,
    newFolderIds: string[],
    newFolderNotes?: Record<string, FolderNote>
  ) => {
    const nextAccounts = accountsRef.current.map((acc) =>
      acc.id === accountId
        ? {
            ...acc,
            folderIds: newFolderIds,
            folderNotes: newFolderNotes || acc.folderNotes,
          }
        : acc
    );
    setAccounts(nextAccounts);
    persistToServer({ accounts: nextAccounts });
    addToast('تگ‌های جیمیل در سرور بروزرسانی شد', 'success');
  };

  const handleBatchSaveAccountFolders = (updatedMap: Record<string, string[]>) => {
    const nextAccounts = accountsRef.current.map((acc) => {
      if (updatedMap[acc.id] !== undefined) {
        return {
          ...acc,
          folderIds: updatedMap[acc.id],
        };
      }
      return acc;
    });
    setAccounts(nextAccounts);
    persistToServer({ accounts: nextAccounts });
    addToast('تخصیص تگ‌ها برای جیمیل‌های موجود در سرور ذخیره شد', 'success');
  };

  const handleOpenAssignFolders = (account: GmailAccount) => {
    setAssigningAccount(account);
    setIsAssignFolderModalOpen(true);
  };

  // Folder Notes Modal State & Handlers
  const [folderNoteModalState, setFolderNoteModalState] = useState<{
    isOpen: boolean;
    account: GmailAccount | null;
    folder: Folder | null;
  }>({
    isOpen: false,
    account: null,
    folder: null,
  });

  const handleOpenFolderNote = (account: GmailAccount, folder: Folder) => {
    setFolderNoteModalState({
      isOpen: true,
      account,
      folder,
    });
  };

  const handleSaveFolderNotes = (
    accountId: string,
    folderId: string,
    notes: FolderNote
  ) => {
    const nextAccounts = accountsRef.current.map((acc) => {
      if (acc.id === accountId) {
        return {
          ...acc,
          folderNotes: {
            ...(acc.folderNotes || {}),
            [folderId]: notes,
          },
        };
      }
      return acc;
    });
    setAccounts(nextAccounts);
    persistToServer({ accounts: nextAccounts });
    addToast('توضیحات و اطلاعات تگ برای این جیمیل با موفقیت در سرور ذخیره شد.', 'success');
  };

  // Export & Import Backup
  const handleExportData = () => {
    const data = {
      accounts: accountsRef.current,
      folders: foldersRef.current,
      trashAccounts: trashAccountsRef.current,
      telegramConfig: telegramConfigRef.current,
      version: '1.0',
      exportedAt: new Date().toISOString(),
    };

    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gmail_backup_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    addToast('فایل پشتیبان (شامل اطلاعات و تنظیمات تلگرام) با موفقیت دانلود شد', 'info');
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed.accounts) && Array.isArray(parsed.folders)) {
          const nextAccounts = parsed.accounts;
          const nextFolders = parsed.folders;
          const nextTrash = Array.isArray(parsed.trashAccounts)
            ? parsed.trashAccounts
            : trashAccountsRef.current;

          setAccounts(nextAccounts);
          setFolders(nextFolders);
          setTrashAccounts(nextTrash);

          const payload: Partial<Omit<GlobalServerState, 'updatedAt' | 'version'>> = {
            accounts: nextAccounts,
            folders: nextFolders,
            trashAccounts: nextTrash,
          };

          if (parsed.telegramConfig && typeof parsed.telegramConfig === 'object') {
            const nextTgConfig = {
              ...DEFAULT_TELEGRAM_CONFIG,
              ...parsed.telegramConfig,
            };
            setTelegramConfig(nextTgConfig);
            payload.telegramConfig = nextTgConfig;
          }

          persistToServer(payload);
          addToast('داده‌ها و تنظیمات با موفقیت از فایل پشتیبان در سرور بازیابی شدند', 'success');
        } else {
          addToast('فرمت فایل پشتیبان معتبر نیست', 'error');
        }
      } catch (_err) {
        addToast('خطا در خواندن فایل پشتیبان', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // App Credentials & Telegram Handlers (all persisted on server)
  const handleSaveCredentials = (newUsername: string, newPassword: string) => {
    setAppUsername(newUsername);
    setAppPassword(newPassword);
    persistToServer({ appUsername: newUsername, appPassword: newPassword });
  };

  const handleRemoveCredentials = () => {
    setAppUsername('');
    setAppPassword('');
    persistToServer({ appUsername: '', appPassword: '' });
  };

  const handleSaveBiometricCredential = (id: string) => {
    setBiometricCredentialId(id);
    persistToServer({ biometricCredentialId: id });
  };

  const handleRemoveBiometricCredential = () => {
    setBiometricCredentialId('');
    persistToServer({ biometricCredentialId: '' });
  };

  const handleSaveTelegramConfig = (config: TelegramConfig) => {
    setTelegramConfig(config);
    persistToServer({ telegramConfig: config });
  };

  const handleSendBackupImmediately = async (): Promise<{ success: boolean; error?: string }> => {
    const currentConfig = telegramConfigRef.current;
    const backupData = {
      accounts: accountsRef.current,
      folders: foldersRef.current,
      trashAccounts: trashAccountsRef.current,
      telegramConfig: currentConfig,
      version: '1.0',
      exportedAt: new Date().toISOString(),
    };
    const res = await sendTelegramBackup(currentConfig, backupData);
    if (res.success) {
      const updatedConfig: TelegramConfig = {
        ...currentConfig,
        lastBackupTime: new Date().toISOString(),
      };
      setTelegramConfig(updatedConfig);
      persistToServer({ telegramConfig: updatedConfig });
    }
    return res;
  };

  // Periodic Telegram backup scheduler (reads live state refs instead of localStorage)
  useEffect(() => {
    if (isLocked || isInitialLoading) return;
    if (!telegramConfig.botToken || !telegramConfig.chatId || !telegramConfig.backupEnabled) return;

    const intervalMs = 15000;

    const checkBackupDue = async () => {
      const config = telegramConfigRef.current;
      if (!config.botToken || !config.chatId || !config.backupEnabled) return;

      const intervalValue = config.backupInterval || 60;
      const intervalUnit = config.backupIntervalUnit || 'minute';
      const lastBackupTime = config.lastBackupTime;

      let ms = intervalValue * 60 * 1000;
      if (intervalUnit === 'hour') {
        ms = intervalValue * 60 * 60 * 1000;
      } else if (intervalUnit === 'day') {
        ms = intervalValue * 24 * 60 * 60 * 1000;
      }

      const now = Date.now();
      const lastTime = lastBackupTime ? new Date(lastBackupTime).getTime() : 0;

      if (now - lastTime >= ms) {
        const backupData = {
          accounts: accountsRef.current,
          folders: foldersRef.current,
          trashAccounts: trashAccountsRef.current,
          telegramConfig: config,
          version: '1.0',
          exportedAt: new Date().toISOString(),
        };

        const res = await sendTelegramBackup(config, backupData);
        if (res.success) {
          const updatedConfig: TelegramConfig = {
            ...config,
            lastBackupTime: new Date().toISOString(),
          };
          setTelegramConfig(updatedConfig);
          persistToServer({ telegramConfig: updatedConfig });
          addToast('پشتیبان‌گیری خودکار دیتابیس با موفقیت به تلگرام ارسال شد 🚀', 'success');
        } else {
          console.error('Auto backup failed:', res.error);
        }
      }
    };

    const delayTimeout = setTimeout(() => {
      checkBackupDue();
    }, 5000);

    const intervalId = setInterval(checkBackupDue, intervalMs);

    return () => {
      clearTimeout(delayTimeout);
      clearInterval(intervalId);
    };
  }, [
    isLocked,
    isInitialLoading,
    telegramConfig.botToken,
    telegramConfig.chatId,
    telegramConfig.backupEnabled,
    telegramConfig.backupInterval,
    telegramConfig.backupIntervalUnit,
    persistToServer,
    addToast,
  ]);

  // Refresh directly from Global Server State
  const handleRefreshFromServer = async () => {
    setIsOnlineSyncing(true);
    const res = await fetchGlobalServerState();
    setIsOnlineSyncing(false);

    if (res.success && res.state) {
      applyServerState(res.state);
      addToast('اطلاعات با موفقیت از سرور بروزرسانی شد.', 'success');
    } else {
      addToast(res.error || 'خطا در دریافت اطلاعات از سرور.', 'error');
    }
  };

  // Pull-to-Refresh Touch Handlers
  const isAnyModalOpen =
    isAccountModalOpen ||
    isFolderModalOpen ||
    isTagsManagementModalOpen ||
    isManageFolderAccountsModalOpen ||
    isSettingsModalOpen ||
    isAssignFolderModalOpen ||
    deleteConfirmState.isOpen ||
    folderNoteModalState.isOpen ||
    isFilterOpen;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isAnyModalOpen || isPullRefreshing || isOnlineSyncing) return;
    if ((mainScrollRef.current?.scrollTop ?? 0) > 2) return;
    const touch = e.touches[0];
    if (!touch) return;
    pullStartYRef.current = touch.clientY;
    pullStartXRef.current = touch.clientX;
    isPullGestureRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pullStartYRef.current === null || pullStartXRef.current === null) return;
    if (isAnyModalOpen || isPullRefreshing) {
      pullStartYRef.current = null;
      pullStartXRef.current = null;
      isPullGestureRef.current = false;
      setPullDistance(0);
      return;
    }

    const touch = e.touches[0];
    if (!touch) return;
    const dy = touch.clientY - pullStartYRef.current;
    const dx = touch.clientX - pullStartXRef.current;

    if (!isPullGestureRef.current) {
      if (Math.abs(dx) > Math.abs(dy)) {
        // Horizontal scroll (e.g. tag strip or sub-accounts); abort pull
        pullStartYRef.current = null;
        pullStartXRef.current = null;
        return;
      }
      if (dy > 8 && (mainScrollRef.current?.scrollTop ?? 0) <= 2) {
        isPullGestureRef.current = true;
      } else if (dy < -4) {
        pullStartYRef.current = null;
        pullStartXRef.current = null;
        return;
      }
    }

    if (isPullGestureRef.current) {
      if (dy <= 0) {
        setPullDistance(0);
      } else {
        // Smooth rubber-band resistance
        const damped = Math.min(88, dy * 0.45);
        setPullDistance(damped);
      }
    }
  };

  const handleTouchEnd = async () => {
    const shouldRefresh = isPullGestureRef.current && pullDistance >= 60;
    pullStartYRef.current = null;
    pullStartXRef.current = null;
    isPullGestureRef.current = false;

    if (shouldRefresh && !isPullRefreshing) {
      setIsPullRefreshing(true);
      setPullDistance(52);
      await handleRefreshFromServer();
      setIsPullRefreshing(false);
    }
    setPullDistance(0);
  };

  const handleUnlockApp = () => {
    setIsLocked(false);

    const currentTg = telegramConfigRef.current;
    if (currentTg.botToken && currentTg.chatId) {
      const timeStr = new Date().toLocaleString('fa-IR');
      const userAgentStr = navigator.userAgent.slice(0, 100);
      const msg = `🔔 <b>هشدار ورود به پنل Mail Manager</b>\n\nیک ورود موفق به برنامه در تاریخ <b>${timeStr}</b> ثبت شد.\n\n🌐 <b>مرورگر / دستگاه:</b>\n<code>${userAgentStr}</code>`;
      sendTelegramNotification(currentTg, msg);
    }
  };

  const handleFailedUnlock = (attemptedPassword?: string, attemptedUsername?: string) => {
    const currentTg = telegramConfigRef.current;
    if (currentTg.botToken && currentTg.chatId) {
      const timeStr = new Date().toLocaleString('fa-IR');
      const userAgentStr = navigator.userAgent.slice(0, 100);
      const usernameLine = attemptedUsername ? `\n👤 <b>نام کاربری وارد شده:</b> <code>${attemptedUsername}</code>` : '';
      const msg = `⚠️ <b>هشدار تلاش ناموفق برای ورود به پنل!</b>\n\nیک تلاش برای ورود به پنل با <b>مشخصات اشتباه</b> در تاریخ <b>${timeStr}</b> ثبت شد.${usernameLine}\n🔑 <b>رمز وارد شده:</b> <code>${attemptedPassword || 'خالی'}</code>\n🌐 <b>مرورگر / دستگاه:</b>\n<code>${userAgentStr}</code>`;
      sendTelegramNotification(currentTg, msg);
    }
  };

  const filteredAccounts = useMemo(() => {
    if (!searchQuery.trim()) return accounts;

    const q = searchQuery.toLowerCase().trim();

    const matchesQuery = (acc: GmailAccount) => {
      if (acc.email.toLowerCase().includes(q)) return true;
      if (acc.alias && acc.alias.toLowerCase().includes(q)) return true;
      if (acc.notes && acc.notes.toLowerCase().includes(q)) return true;
      if (acc.recoveryEmail && acc.recoveryEmail.toLowerCase().includes(q)) return true;
      if (acc.recoveryPhone && acc.recoveryPhone.toLowerCase().includes(q)) return true;
      if (acc.password && acc.password.toLowerCase().includes(q)) return true;
      if (acc.tags && acc.tags.some((t) => t.toLowerCase().includes(q))) return true;

      const assignedFolders = folders.filter((f) => acc.folderIds?.includes(f.id));
      if (assignedFolders.some((f) => f.name.toLowerCase().includes(q))) return true;

      if (acc.folderNotes) {
        for (const note of Object.values(acc.folderNotes)) {
          if (getNonEmptyFolderNoteItems(note).some((item) => item.toLowerCase().includes(q))) {
            return true;
          }
        }
      }
      return false;
    };

    return accounts.filter((acc) => matchesQuery(acc));
  }, [accounts, folders, searchQuery]);

  const activeFiltersCount =
    (selectedFolderIds.length > 0 ? 1 : 0) +
    (excludedFolderIds.length > 0 ? 1 : 0) +
    (selectedDomains.length > 0 ? 1 : 0) +
    (noteTextQuery.trim() !== '' ? 1 : 0) +
    (accountTypeFilter !== 'all' ? 1 : 0);

  const handleResetFilters = useCallback(() => {
    setSelectedFolderIds([]);
    setExcludedFolderIds([]);
    setTagMatchMode('any');
    setSelectedDomains([]);
    setNoteFolderIdFilter('all');
    setNoteTextQuery('');
    setAccountTypeFilter('all');
  }, []);

  const handleToggleFolderSelection = useCallback((folderId: string) => {
    setSelectedFolderIds((prev) =>
      prev.includes(folderId) ? prev.filter((id) => id !== folderId) : [...prev, folderId]
    );
    setExcludedFolderIds((prev) => prev.filter((id) => id !== folderId));
  }, []);

  const handleToggleExcludeFolder = useCallback((folderId: string, excluded: boolean) => {
    if (excluded) {
      setExcludedFolderIds((prev) => (prev.includes(folderId) ? prev : [...prev, folderId]));
      setSelectedFolderIds((prev) => prev.filter((id) => id !== folderId));
    } else {
      setExcludedFolderIds((prev) => prev.filter((id) => id !== folderId));
    }
  }, []);

  const handleToggleDomainSelection = useCallback((domain: string) => {
    setSelectedDomains((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  }, []);

  const headerFilterBar = useMemo<HeaderFilterBarProps | null>(() => {
    if (activeTab !== 'tree') return null;
    const folderCounts: Record<string, number> = {};
    for (const folder of folders) {
      folderCounts[folder.id] = 0;
    }
    for (const acc of filteredAccounts) {
      if (acc.folderIds) {
        for (const fid of acc.folderIds) {
          if (folderCounts[fid] !== undefined) {
            folderCounts[fid] += 1;
          }
        }
      }
    }
    return {
      folders,
      folderCounts,
      selectedFolderIds,
      onToggleFolder: handleToggleFolderSelection,
      onClearFolders: () => setSelectedFolderIds([]),
      activeFiltersCount,
      onOpenAdvancedFilter: () => setIsFilterOpen(true),
    };
  }, [
    activeTab,
    folders,
    filteredAccounts,
    selectedFolderIds,
    handleToggleFolderSelection,
    activeFiltersCount,
  ]);

  // Initial server load screen
  if (isInitialLoading) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col items-center justify-center pastel-canvas text-[#161a12] dark:text-[#f2f4ee] p-4 font-sans">
          <motion.div
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            className="relative z-10 flex flex-col items-center gap-3.5 px-8 py-7 rounded-3xl glass-modal"
          >
            <motion.div
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="p-3 rounded-2xl bg-[#e3ead2] dark:bg-[#232a1a] border border-[#b9c993] dark:border-[#6e7e4d]/40"
            >
              <RefreshCw className="w-7 h-7 text-[#4c5b31] dark:text-[#c5d4a0] animate-spin" />
            </motion.div>
            <p className="text-sm font-bold">در حال دریافت اطلاعات از سرور...</p>
          </motion.div>
        </div>
      </MotionConfig>
    );
  }

  // Server connection error screen with retry
  if (serverLoadError) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col items-center justify-center pastel-canvas text-[#161a12] dark:text-[#f2f4ee] p-4 font-sans">
          <motion.div
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            className="relative z-10 max-w-sm w-full flex flex-col items-center gap-3 p-6 rounded-3xl glass-modal text-center"
          >
            <motion.div
              initial={{ scale: 0.7, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={SPRING_SNAPPY}
              className="p-3 rounded-2xl bg-rose-100 dark:bg-rose-950/60 border border-rose-300/70 dark:border-rose-400/30"
            >
              <AlertCircle className="w-8 h-8 text-rose-700 dark:text-rose-300" />
            </motion.div>
            <h2 className="text-base font-bold">خطا در اتصال به سرور</h2>
            <p className="text-xs text-[#555f49] dark:text-[#a6b09a]">{serverLoadError}</p>
            <motion.button
              type="button"
              onClick={loadInitialServerState}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              className="mt-2 px-5 py-2.5 olive-cta text-xs font-bold rounded-xl transition-shadow flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span>تلاش مجدد</span>
            </motion.button>
          </motion.div>
        </div>
      </MotionConfig>
    );
  }

  if (isLocked) {
    return (
      <MotionConfig reducedMotion="user">
        <div className={`min-h-screen font-sans pastel-canvas ${darkMode ? 'dark text-[#f2f4ee]' : 'text-[#161a12]'}`}>
          <LockScreenModal
            isOpen={isLocked}
            appUsername={appUsername}
            appPassword={appPassword}
            biometricCredentialId={biometricCredentialId}
            onUnlock={handleUnlockApp}
            onFailedUnlock={handleFailedUnlock}
            onSetInitialCredentials={(uname, pwd) => {
              handleSaveCredentials(uname, pwd);
              addToast('نام کاربری و رمز عبور اولیه با موفقیت روی سرور ذخیره شد.', 'success');
            }}
          />
          <Toast toasts={toasts} onDismiss={removeToast} />
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`h-dvh overflow-hidden flex flex-col font-sans pastel-canvas ${darkMode ? 'dark text-[#f2f4ee]' : 'text-[#161a12]'}`}
      >
        {/* Pull-to-Refresh Floating Indicator */}
        <AnimatePresence>
          {(pullDistance > 8 || isPullRefreshing) && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.92 }}
              animate={{
                opacity: 1,
                y: Math.min(18, Math.max(0, pullDistance * 0.22)),
                scale: 1,
              }}
              exit={{ opacity: 0, y: -16, scale: 0.92 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              className="fixed top-2 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
            >
              <div className="px-3.5 py-2 rounded-2xl bg-[#eaf1da] dark:bg-[#192112] border border-[#82975a] dark:border-[#9eb372]/70 shadow-[0_10px_28px_rgba(32,42,16,0.2)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.85)] flex items-center gap-2 text-xs font-bold text-[#1c240f] dark:text-[#eef4e0]">
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#4c5b31] dark:text-[#c5d4a0] ${
                    isPullRefreshing ? 'animate-spin' : ''
                  }`}
                  style={
                    !isPullRefreshing
                      ? { transform: `rotate(${Math.round(pullDistance * 4)}deg)` }
                      : undefined
                  }
                />
                <span>
                  {isPullRefreshing
                    ? 'در حال بروزرسانی از سرور...'
                    : pullDistance >= 60
                    ? 'رها کنید تا بروزرسانی شود'
                    : 'برای بروزرسانی به پایین بکشید'}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* App Header */}
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          onOpenTagsModal={() => setIsTagsManagementModalOpen(true)}
          foldersCount={folders.length}
          darkMode={darkMode}
          onToggleDarkMode={handleToggleDarkMode}
          trashCount={trashAccounts.length}
          trashTriggerKey={trashTriggerKey}
          onOpenTrash={() => setActiveTab('trash')}
          selectionBar={selectionBar}
          filterBar={headerFilterBar}
        />

        {/* Dedicated Scrollable Content Area (below Header so scrollbar never overlaps Header) */}
        <div
          ref={mainScrollRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className="relative z-10 flex-1 w-full overflow-y-auto overflow-x-hidden overscroll-y-contain custom-scrollbar touch-scroll"
        >
          <main className="max-w-7xl w-full mx-auto px-2.5 sm:px-6 lg:px-8 py-3 sm:py-6 pb-24 sm:pb-6">
          <AnimatePresence>
            {searchQuery.trim() && (
              <motion.div
                key="search-banner"
                variants={BANNER_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="mb-3 px-3.5 py-2.5 glass-surface rounded-2xl flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#232b14] dark:text-[#e4ecd2]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Search className="w-3.5 h-3.5 text-[#556339] dark:text-[#b5c689] shrink-0" />
                  <span className="truncate">
                    نتایج «<strong className="font-bold dir-ltr inline-block">{searchQuery}</strong>»: <strong className="tabular-nums">{filteredAccounts.length}</strong> مورد
                  </span>
                </div>
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setSearchQuery('')}
                  className="px-2.5 py-1 glass-surface-soft hover:bg-[#e5ecd5] dark:hover:bg-[#232a1a] text-[#283217] dark:text-[#dce6c6] rounded-xl text-[10px] sm:text-xs font-bold transition-colors shrink-0 cursor-pointer"
                >
                  پاکسازی
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {activeTab === 'tree' && (
              <motion.div
                key="tree"
                variants={VIEW_TRANSITION_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <AccountsView
                  accounts={filteredAccounts}
                  folders={folders}
                  searchQuery={searchQuery}
                  accountTypeFilter={accountTypeFilter}
                  selectedFolderIds={selectedFolderIds}
                  excludedFolderIds={excludedFolderIds}
                  tagMatchMode={tagMatchMode}
                  selectedDomains={selectedDomains}
                  noteFolderIdFilter={noteFolderIdFilter}
                  noteTextQuery={noteTextQuery}
                  isFilterOpen={isFilterOpen}
                  activeFiltersCount={activeFiltersCount}
                  onToggleFolderSelection={handleToggleFolderSelection}
                  onToggleExcludeFolder={handleToggleExcludeFolder}
                  onChangeAccountType={setAccountTypeFilter}
                  onChangeTagMatchMode={setTagMatchMode}
                  onToggleDomainSelection={handleToggleDomainSelection}
                  onChangeNoteFolderIdFilter={setNoteFolderIdFilter}
                  onChangeNoteTextQuery={setNoteTextQuery}
                  onResetFilters={handleResetFilters}
                  onCloseFilterModal={() => setIsFilterOpen(false)}
                  onOpenAddAccountModal={handleOpenAddAccountModal}
                  onOpenAddSubAccount={handleOpenAddSubAccount}
                  onEdit={handleOpenEditAccount}
                  onDelete={handleDeleteAccount}
                  onDeleteAccounts={handleDeleteAccounts}
                  onCopyToClipboard={handleCopyToClipboard}
                  onOpenFolderNote={handleOpenFolderNote}
                  onAssignFolders={handleOpenAssignFolders}
                  onSelectionBarChange={setSelectionBar}
                />
              </motion.div>
            )}

            {activeTab === 'trash' && (
              <motion.div
                key="trash"
                variants={VIEW_TRANSITION_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <TrashView
                  trashAccounts={trashAccounts}
                  folders={folders}
                  onRestoreAccount={handleRestoreAccountFromTrash}
                  onRestoreAccounts={handleRestoreAccountsFromTrash}
                  onPermanentlyDeleteAccount={handlePermanentlyDeleteAccountFromTrash}
                  onPermanentlyDeleteAccounts={handlePermanentlyDeleteAccountsFromTrash}
                  onEmptyTrash={handleEmptyTrash}
                  onCopyToClipboard={handleCopyToClipboard}
                  onBack={() => setActiveTab('tree')}
                  onSelectionBarChange={setSelectionBar}
                />
              </motion.div>
            )}
          </AnimatePresence>
          </main>
        </div>

      {/* Modals */}
      <TagsManagementModal
        isOpen={isTagsManagementModalOpen}
        onClose={() => setIsTagsManagementModalOpen(false)}
        folders={folders}
        accounts={accounts}
        onOpenAddFolderModal={() => {
          setEditingFolder(null);
          setIsFolderModalOpen(true);
        }}
        onEditFolder={(folder) => {
          setEditingFolder(folder);
          setIsFolderModalOpen(true);
        }}
        onDeleteFolder={handleDeleteFolder}
        onOpenBatchAssignModal={() => setIsManageFolderAccountsModalOpen(true)}
        onCopyToClipboard={handleCopyToClipboard}
        onOpenFolderNote={handleOpenFolderNote}
      />

      <ManageFolderAccountsModal
        isOpen={isManageFolderAccountsModalOpen}
        onClose={() => setIsManageFolderAccountsModalOpen(false)}
        accounts={accounts}
        folders={folders}
        onSaveBatch={handleBatchSaveAccountFolders}
      />

      {/* Modals */}
      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        onSave={handleSaveAccount}
        editingAccount={editingAccount}
        masterAccounts={accounts.filter((a) => a.type === 'master')}
        allFolders={folders}
        defaultMasterId={defaultMasterId}
      />

      <FolderModal
        isOpen={isFolderModalOpen}
        onClose={() => setIsFolderModalOpen(false)}
        onSave={handleSaveFolder}
        editingFolder={editingFolder}
      />

      <AssignFolderModal
        isOpen={isAssignFolderModalOpen}
        onClose={() => setIsAssignFolderModalOpen(false)}
        account={assigningAccount}
        folders={folders}
        onSaveFolders={handleSaveAccountFolders}
        onOpenAddFolderModal={() => {
          setEditingFolder(null);
          setIsFolderModalOpen(true);
        }}
      />

      <FolderNoteModal
        isOpen={folderNoteModalState.isOpen}
        onClose={() =>
          setFolderNoteModalState({ isOpen: false, account: null, folder: null })
        }
        account={folderNoteModalState.account}
        folder={folderNoteModalState.folder}
        onSaveNotes={handleSaveFolderNotes}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        appUsername={appUsername}
        appPassword={appPassword}
        onSaveCredentials={handleSaveCredentials}
        onRemoveCredentials={handleRemoveCredentials}
        biometricCredentialId={biometricCredentialId}
        onSaveBiometricCredential={handleSaveBiometricCredential}
        onRemoveBiometricCredential={handleRemoveBiometricCredential}
        telegramConfig={telegramConfig}
        onSaveTelegramConfig={handleSaveTelegramConfig}
        addToast={addToast}
        onSendBackupImmediately={handleSendBackupImmediately}
        onExportData={handleExportData}
        onImportData={handleImportData}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteConfirmState.isOpen}
        accountsToDelete={deleteConfirmState.accountsToDelete}
        allAccounts={accounts}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirmState({ isOpen: false, accountsToDelete: [] })}
      />

      {/* Floating Add Gmail Button (Bottom Left) */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 0.12, ...SPRING_SNAPPY }}
        whileHover={{ scale: 1.07, y: -2 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => handleOpenAddAccountModal()}
        className="group fixed bottom-20 sm:bottom-5 left-5 z-40 w-14 h-14 olive-cta rounded-2xl shadow-[0_10px_28px_rgba(68,82,42,0.28)] dark:shadow-[0_12px_30px_rgba(0,0,0,0.75)] flex items-center justify-center cursor-pointer"
        title="افزودن جیمیل جدید"
        aria-label="افزودن جیمیل جدید"
      >
        <Plus className="w-7 h-7 stroke-[2.5] transition-transform duration-200 group-hover:rotate-90" />
      </motion.button>

      {/* Toast Notifications */}
      <Toast toasts={toasts} onDismiss={removeToast} />
    </div>
    </MotionConfig>
  );
}
