import React, { useState, useEffect, useRef } from 'react';
import {
  Settings,
  X,
  Lock,
  KeyRound,
  ShieldCheck,
  Check,
  Send,
  MessageSquareText,
  TestTube2,
  AlertCircle,
  Fingerprint,
  Trash2,
  ExternalLink,
  Database,
  RefreshCw,
  User,
  Download,
  Upload,
} from 'lucide-react';
import { TelegramConfig, sendTelegramNotification } from '../utils/telegram';
import { registerBiometricCredential, isBiometricsSupported, isInIframe } from '../utils/webauthn';
import { motion, AnimatePresence } from 'motion/react';
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  COLLAPSE_VARIANTS,
  BANNER_VARIANTS,
  ERROR_SHAKE_VARIANTS,
  SPRING_SNAPPY,
  SPRING_BOUNCY,
  EASE_OUT_EXPO,
} from '../utils/motion';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  appUsername: string;
  appPassword: string;
  onSaveCredentials: (newUsername: string, newPassword: string) => void;
  onRemoveCredentials: () => void;
  biometricCredentialId: string;
  onSaveBiometricCredential: (credentialId: string) => void;
  onRemoveBiometricCredential: () => void;
  telegramConfig: TelegramConfig;
  onSaveTelegramConfig: (config: TelegramConfig) => void;
  addToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onSendBackupImmediately?: () => Promise<{ success: boolean; error?: string }>;
  onExportData?: () => void;
  onImportData?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  appUsername,
  appPassword,
  onSaveCredentials,
  onRemoveCredentials,
  biometricCredentialId,
  onSaveBiometricCredential,
  onRemoveBiometricCredential,
  telegramConfig,
  onSaveTelegramConfig,
  addToast,
  onSendBackupImmediately,
  onExportData,
  onImportData,
}) => {
  const [activeTab, setActiveTab] = useState<'password' | 'telegram' | 'backup'>('password');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Credentials state
  const [usernameInput, setUsernameInput] = useState(appUsername || '');
  const [currentInput, setCurrentInput] = useState('');
  const [newInput, setNewInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [passError, setPassError] = useState('');
  const [passErrorKey, setPassErrorKey] = useState(0);

  // Biometrics state
  const [isBiometricAvailable, setIsBiometricAvailable] = useState<boolean>(false);
  const [isRegisteringBiometric, setIsRegisteringBiometric] = useState<boolean>(false);

  useEffect(() => {
    isBiometricsSupported().then((supported) => {
      setIsBiometricAvailable(supported);
    });
  }, []);

  const handleRegisterBiometrics = async () => {
    setIsRegisteringBiometric(true);
    const result = await registerBiometricCredential(appUsername || 'کاربر پنل جیمیل');
    setIsRegisteringBiometric(false);

    if (result.success && result.credentialId) {
      onSaveBiometricCredential(result.credentialId);
      addToast('اثر انگشت با موفقیت برای ورود سریع ثبت شد!', 'success');
    } else {
      addToast(result.error || 'ثبت اثر انگشت ناموفق بود.', 'error');
    }
  };

  const handleRemoveBiometrics = () => {
    onRemoveBiometricCredential();
    addToast('اثر انگشت ثبت شده حذف شد.', 'info');
  };

  // Telegram State
  const [botToken, setBotToken] = useState(telegramConfig.botToken || '');
  const [chatId, setChatId] = useState(telegramConfig.chatId || '');
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);
  const [telegramStatusMsg, setTelegramStatusMsg] = useState<{ text: string; isError: boolean } | null>(null);

  // Periodic Backup settings state
  const [backupEnabled, setBackupEnabled] = useState(telegramConfig.backupEnabled || false);
  const [backupInterval, setBackupInterval] = useState<number>(telegramConfig.backupInterval || 60);
  const [backupIntervalUnit, setBackupIntervalUnit] = useState<'minute' | 'hour' | 'day'>(
    telegramConfig.backupIntervalUnit || 'minute'
  );
  const [isSendingBackup, setIsSendingBackup] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUsernameInput(appUsername || '');
      setCurrentInput('');
      setNewInput('');
      setConfirmInput('');
      setPassError('');
      setBotToken(telegramConfig.botToken || '');
      setChatId(telegramConfig.chatId || '');
      setBackupEnabled(telegramConfig.backupEnabled || false);
      setBackupInterval(telegramConfig.backupInterval || 60);
      setBackupIntervalUnit(telegramConfig.backupIntervalUnit || 'minute');
      setTelegramStatusMsg(null);
    }
  }, [isOpen, appUsername, telegramConfig]);

  const hasPassword = Boolean(appPassword);
  const hasAuthConfigured = Boolean(appPassword || appUsername);

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');

    if (hasPassword) {
      if (currentInput !== appPassword) {
        setPassError('رمز عبور فعلی اشتباه است.');
        setPassErrorKey((k) => k + 1);
        if (telegramConfig.botToken && telegramConfig.chatId) {
          const timeStr = new Date().toLocaleString('fa-IR');
          const msg = `⚠️ <b>هشدار تلاش ناموفق برای تغییر/ویرایش مشخصات ورود!</b>\n\nیک تلاش برای تغییر رمز عبور با <b>رمز فعلی اشتباه</b> در تاریخ <b>${timeStr}</b> ثبت شد.`;
          sendTelegramNotification(telegramConfig, msg);
        }
        return;
      }
    }

    const cleanUsername = usernameInput.trim();
    if (!cleanUsername) {
      setPassError('لطفاً نام کاربری را وارد کنید.');
      setPassErrorKey((k) => k + 1);
      return;
    }

    if (newInput.trim()) {
      if (newInput !== confirmInput) {
        setPassError('تکرار رمز عبور جدید مطابقت ندارد.');
        setPassErrorKey((k) => k + 1);
        return;
      }
      onSaveCredentials(cleanUsername, newInput.trim());
    } else if (hasPassword) {
      onSaveCredentials(cleanUsername, appPassword);
    } else {
      setPassError('لطفاً رمز عبور جدید را وارد کنید.');
      setPassErrorKey((k) => k + 1);
      return;
    }

    setCurrentInput('');
    setNewInput('');
    setConfirmInput('');
    addToast('نام کاربری و رمز عبور برنامه با موفقیت در سرور ذخیره شد.', 'success');
  };

  const handleRemoveCredentials = () => {
    if (hasPassword) {
      if (currentInput !== appPassword) {
        setPassError('برای حذف قفل ورود، لطفاً رمز فعلی را وارد کنید.');
        setPassErrorKey((k) => k + 1);
        if (telegramConfig.botToken && telegramConfig.chatId) {
          const timeStr = new Date().toLocaleString('fa-IR');
          const msg = `⚠️ <b>هشدار تلاش ناموفق برای حذف رمز عبور!</b>\n\nیک تلاش برای حذف رمز عبور با <b>رمز فعلی اشتباه</b> در تاریخ <b>${timeStr}</b> ثبت شد.`;
          sendTelegramNotification(telegramConfig, msg);
        }
        return;
      }
    }
    onRemoveCredentials();
    setUsernameInput('');
    setCurrentInput('');
    setNewInput('');
    setConfirmInput('');
    addToast('نام کاربری و رمز عبور برنامه از سرور برداشته شد.', 'info');
  };

  const handleSaveTelegram = (e: React.FormEvent) => {
    e.preventDefault();
    setTelegramStatusMsg(null);
    onSaveTelegramConfig({
      ...telegramConfig,
      botToken: botToken.trim(),
      chatId: chatId.trim(),
      backupEnabled,
      backupInterval: Number(backupInterval) || 60,
      backupIntervalUnit,
      lastBackupTime: telegramConfig.lastBackupTime,
    });
    addToast('تنظیمات ربات و اعلان تلگرام در سرور ذخیره شد.', 'success');
  };

  const handleSendBackupNow = async () => {
    if (!botToken.trim() || !chatId.trim()) {
      setTelegramStatusMsg({
        text: 'لطفاً ابتدا توکن ربات و آیدی چت را وارد کنید.',
        isError: true,
      });
      return;
    }
    if (!onSendBackupImmediately) return;

    setIsSendingBackup(true);
    setTelegramStatusMsg(null);

    const res = await onSendBackupImmediately();

    setIsSendingBackup(false);
    if (res.success) {
      setTelegramStatusMsg({
        text: 'فایل پشتیبان با موفقیت به تلگرام ارسال شد! 📂',
        isError: false,
      });
      addToast('فایل پشتیبان به تلگرام ارسال شد.', 'success');
    } else {
      setTelegramStatusMsg({
        text: `خطا در ارسال فایل: ${res.error}`,
        isError: true,
      });
      addToast('ارسال فایل پشتیبان ناموفق بود.', 'error');
    }
  };

  const handleTestTelegram = async () => {
    if (!botToken.trim() || !chatId.trim()) {
      setTelegramStatusMsg({
        text: 'لطفاً توکن ربات و آیدی عددی چت را وارد کنید.',
        isError: true,
      });
      return;
    }

    setIsTestingTelegram(true);
    setTelegramStatusMsg(null);

    const nowStr = new Date().toLocaleString('fa-IR');
    const testMsg = `🧪 <b>پیام تست ربات اطلاع‌رسانی</b>\n\n✅ اتصال ربات تلگرام با موفقیت برقرار شد.\n📅 <b>زمان تست:</b> ${nowStr}\n\nاز این پس تمامی ورودها به پنل اطلاع‌رسانی خواهد شد.`;

    const res = await sendTelegramNotification(
      { botToken: botToken.trim(), chatId: chatId.trim() },
      testMsg
    );

    setIsTestingTelegram(false);

    if (res.success) {
      setTelegramStatusMsg({
        text: 'پیام تست با موفقیت به تلگرام ارسال شد! 🚀',
        isError: false,
      });
      addToast('پیام تست به تلگرام ارسال شد.', 'success');
    } else {
      setTelegramStatusMsg({
        text: `خطا در ارسال: ${res.error}`,
        isError: true,
      });
      addToast('ارسال پیام تست با خطا مواجه شد.', 'error');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="settings-modal-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 dark:bg-black/75 backdrop-blur-md"
        >
          <motion.div
            key="settings-modal-panel"
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg glass-modal rounded-3xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            {/* Header */}
            <div className="p-4 sm:p-5 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-b border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <motion.div
                  initial={{ scale: 0.85, rotate: -18 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={SPRING_BOUNCY}
                  className="p-2.5 rounded-xl bg-[#e3ead2] dark:bg-[#232a1a] text-[#35421f] dark:text-[#d8e4be] border border-[#b9c993] dark:border-[#55633a]/50"
                >
                  <Settings className="w-5 h-5" />
                </motion.div>
                <div>
                  <h2 className="text-base font-bold text-[#161a12] dark:text-[#f2f4ee]">تنظیمات برنامه</h2>
                  <p className="text-xs text-[#555f49] dark:text-[#a6b09a]">امنیت ورود، تلگرام و پشتیبان‌گیری دیتابیس</p>
                </div>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-1.5 text-[#5c664f] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-white hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[#d8e1c5]/70 dark:border-[#2a3121] bg-[#f9fbf5]/75 dark:bg-[#0d100a]/85 p-1.5 gap-1 shrink-0 overflow-x-auto no-scrollbar">
              {[
                { id: 'password' as const, label: 'امنیت و ورود', Icon: Lock, variant: 'olive' },
                { id: 'telegram' as const, label: 'تلگرام', Icon: Send, variant: 'moss' },
                { id: 'backup' as const, label: 'دیتابیس', Icon: Database, variant: 'olive' },
              ].map(({ id, label, Icon, variant }) => {
                const isActive = activeTab === id;
                return (
                  <motion.button
                    key={id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setActiveTab(id)}
                    className={`relative flex-1 py-2 px-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      isActive
                        ? variant === 'moss'
                          ? 'text-[#1d2e1b] dark:text-white'
                          : 'text-[#1b230e] dark:text-white'
                        : 'text-[#555f49] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="settingsActiveTabPill"
                        transition={SPRING_SNAPPY}
                        className={`absolute inset-0 rounded-xl shadow-xs ${
                          variant === 'moss'
                            ? 'bg-[#dce5db] dark:bg-[#2a3a26] border border-[#a3b89e] dark:border-[#6c8667]/45'
                            : 'bg-[#dce5c6] dark:bg-[#5e6e3e]/45 border border-[#a5b580] dark:border-[#95a86d]/45'
                        }`}
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">{label}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Body content */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs sm:text-sm flex-1 custom-scrollbar">
              <AnimatePresence mode="wait">
                {/* TAB 1: USERNAME, PASSWORD & BIOMETRICS */}
                {activeTab === 'password' && (
                  <motion.form
                    key="tab-password"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_OUT_EXPO } }}
                    exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                    onSubmit={handleSaveCredentials}
                    className="space-y-4"
                  >
                    <AnimatePresence mode="wait">
                      {passError && (
                        <motion.div
                          key={`pass-err-${passErrorKey}`}
                          variants={ERROR_SHAKE_VARIANTS}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="p-3 rounded-xl bg-rose-100/90 dark:bg-rose-950/60 border border-rose-300/80 dark:border-rose-400/35 text-rose-950 dark:text-rose-100 text-xs font-semibold"
                        >
                          ⚠️ {passError}
                        </motion.div>
                      )}
                    </AnimatePresence>

              <div className="p-3.5 rounded-2xl glass-surface-soft flex items-center gap-3">
                <div
                  className={`p-2 rounded-xl border ${
                    hasAuthConfigured
                      ? 'bg-[#e3ead2] dark:bg-[#242c1a] text-[#35421f] dark:text-[#c7d79f] border-[#b7c790] dark:border-[#55633a]'
                      : 'bg-amber-100 dark:bg-amber-950/55 text-amber-900 dark:text-amber-200 border-amber-300/70 dark:border-amber-400/30'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-xs sm:text-sm text-[#161a12] dark:text-[#f2f4ee]">
                    {hasAuthConfigured ? 'قفل ورود برنامه روی سرور فعال است' : 'بدون نام کاربری و رمز عبور (غیرفعال)'}
                  </div>
                  <div className="text-[11px] text-[#555f49] dark:text-[#a6b09a]">
                    {hasAuthConfigured
                      ? 'همه کاربران با این نام کاربری و رمز عبور به داده‌های مشترک سرور دسترسی دارند'
                      : 'هیچ نام کاربری یا رمز قفلی تنظیم نشده است'}
                  </div>
                </div>
              </div>

              {/* Biometric / Fingerprint Authentication Section */}
              {isBiometricAvailable && (
                <div className="p-3.5 rounded-2xl bg-[#f1f5e7] dark:bg-[#161b11] border border-[#c4d1a6] dark:border-[#414d31] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-[#dce5c6] dark:bg-[#29321d] text-[#2e3a19] dark:text-[#d8e4be] shrink-0">
                        <Fingerprint className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-xs sm:text-sm text-[#161a12] dark:text-[#f2f4ee] flex items-center gap-2">
                          <span>ورود با اثر انگشت / بیومتریک</span>
                          {biometricCredentialId && (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#dce5c6] text-[#232b13] dark:bg-[#495730] dark:text-[#e4ecd2]">
                              ثبت شده
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#555f49] dark:text-[#a6b09a]">
                          {biometricCredentialId
                            ? 'اثر انگشت ثبت شده و می‌توانید از قفل صفحه سریع وارد شوید.'
                            : 'ثبت اثر انگشت دستگاه (Touch ID / Face ID / حسگر اثرانگشت)'}
                        </div>
                      </div>
                    </div>

                    {biometricCredentialId ? (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={handleRemoveBiometrics}
                        className="p-2 bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 dark:hover:bg-rose-900/75 text-rose-900 dark:text-rose-200 rounded-xl border border-rose-300/70 dark:border-rose-400/30 text-xs transition-colors flex items-center gap-1 font-semibold shrink-0 cursor-pointer"
                        title="حذف اثر انگشت ثبت شده"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">حذف</span>
                      </motion.button>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={handleRegisterBiometrics}
                        disabled={isRegisteringBiometric}
                        className="px-3.5 py-2 olive-cta rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-50 shrink-0 cursor-pointer"
                      >
                        <Fingerprint className="w-4 h-4" />
                        <span>{isRegisteringBiometric ? 'در حال ثبت...' : 'ثبت اثر انگشت جدید'}</span>
                      </motion.button>
                    )}
                  </div>

                  {isInIframe() && !biometricCredentialId && (
                    <div className="p-2.5 bg-amber-100/80 dark:bg-amber-950/50 border border-amber-300/70 dark:border-amber-400/25 rounded-xl flex items-center justify-between text-[11px] text-amber-950 dark:text-amber-100 gap-2">
                      <div className="flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
                        <span>برای ثبت اثر انگشت مرورگر، برنامه را در تب جدید باز کنید:</span>
                      </div>
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 bg-amber-200/85 dark:bg-amber-400/30 hover:bg-amber-300/85 text-amber-950 dark:text-white rounded-lg font-bold flex items-center gap-1 transition-colors shrink-0"
                      >
                        <span>تب جدید</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">نام کاربری ورود:</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="نام کاربری دلخواه"
                    autoComplete="username"
                    className="w-full pl-9 pr-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-xs focus:outline-none dir-ltr"
                  />
                </div>
              </div>

              {hasPassword && (
                <div>
                  <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">رمز عبور فعلی:</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={currentInput}
                      onChange={(e) => setCurrentInput(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="w-full pl-9 pr-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-xs focus:outline-none dir-ltr"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">
                  {hasPassword ? 'رمز عبور جدید (اختیاری اگر فقط نام کاربری تغییر می‌کند):' : 'تنظیم رمز عبور جدید:'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={newInput}
                    onChange={(e) => setNewInput(e.target.value)}
                    placeholder="رمز عبور دلخواه"
                    autoComplete="new-password"
                    className="w-full pl-9 pr-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-xs focus:outline-none dir-ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">تکرار رمز عبور جدید:</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    placeholder="تکرار رمز عبور"
                    autoComplete="new-password"
                    className="w-full pl-9 pr-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-xs focus:outline-none dir-ltr"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#d8e1c5]/70 dark:border-[#2c3322]">
                {hasAuthConfigured ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={handleRemoveCredentials}
                    className="px-4 py-2 bg-rose-100/85 dark:bg-rose-950/60 hover:bg-rose-200 dark:hover:bg-rose-900/75 text-rose-900 dark:text-rose-200 border border-rose-300/70 dark:border-rose-400/30 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    حذف قفل ورود
                  </motion.button>
                ) : (
                  <div />
                )}

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  className="px-5 py-2 olive-cta font-bold rounded-xl text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>ذخیره در سرور</span>
                </motion.button>
              </div>
            </motion.form>
          )}

          {/* TAB 2: TELEGRAM BOT NOTIFICATIONS & BACKUP */}
          {activeTab === 'telegram' && (
            <motion.form
              key="tab-telegram"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_OUT_EXPO } }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
              onSubmit={handleSaveTelegram}
              className="space-y-4"
            >
              <div className="p-3.5 rounded-2xl bg-[#eef3e1] dark:bg-[#1a2013] border border-[#c3d0a4] dark:border-[#495735] flex items-start gap-3">
                <div className="p-2 rounded-xl bg-[#dce5c6] dark:bg-[#2a331d] text-[#293416] dark:text-[#d8e4be] shrink-0 mt-0.5">
                  <Send className="w-4 h-4" />
                </div>
                <div className="text-xs text-[#222b13] dark:text-[#e4ecd2] leading-relaxed">
                  <p className="font-bold mb-0.5">اطلاع‌رسانی تلگرام در هنگام ورود</p>
                  <p className="text-[11px] opacity-90">
                    با ست کردن توکن ربات تلگرام و آیدی عددی چت خود، هر بار که فردی وارد پنل مدیریت شود، یک پیام هشدار ورود بلافاصله به تلگرام شما ارسال می‌شود.
                  </p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {telegramStatusMsg && (
                  <motion.div
                    key={telegramStatusMsg.text}
                    variants={BANNER_VARIANTS}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className={`p-3 rounded-xl border text-xs font-semibold ${
                      telegramStatusMsg.isError
                        ? 'bg-rose-100/90 dark:bg-rose-950/60 border-rose-300/80 dark:border-rose-400/35 text-rose-950 dark:text-rose-100'
                        : 'bg-[#e3ead2] dark:bg-[#242e18] border-[#a8ba81] dark:border-[#6e7e4d] text-[#1d270e] dark:text-[#e6eed6]'
                    }`}
                  >
                    {telegramStatusMsg.text}
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">
                  توکن ربات تلگرام (Bot Token):
                </label>
                <div className="relative">
                  <MessageSquareText className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={botToken}
                    onChange={(e) => setBotToken(e.target.value)}
                    placeholder="مثال: 123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                    className="w-full pl-9 pr-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-xs focus:outline-none dir-ltr"
                  />
                </div>
                <p className="text-[11px] text-[#555f49] dark:text-[#9ea890] mt-1">
                  توکن را می‌توانید از ربات BotFather@ دریافت کنید.
                </p>
              </div>

              <div>
                <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">
                  آیدی عددی چت / اکانت تلگرام (Chat ID):
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={chatId}
                    onChange={(e) => setChatId(e.target.value)}
                    placeholder="مثال: 987654321"
                    className="w-full pl-9 pr-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-xs focus:outline-none dir-ltr"
                  />
                </div>
                <p className="text-[11px] text-[#555f49] dark:text-[#9ea890] mt-1">
                  آیدی عددی خود را می‌توانید از ربات userinfobot@ یا myidbot@ دریافت کنید.
                </p>
              </div>

              {/* Automatic Telegram Backup Section */}
              <div className="p-4 rounded-2xl glass-surface-soft space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Database className="w-4 h-4 text-[#536334] dark:text-[#b5c689] shrink-0" />
                    <div>
                      <span className="font-bold text-[#161a12] dark:text-[#f2f4ee] block text-xs">ارسال خودکار فایل پشتیبان دیتابیس</span>
                      <span className="text-[10px] text-[#555f49] dark:text-[#a6b09a] block mt-0.5">ارسال دوره‌ای دیتابیس به صورت فایل JSON به تلگرام شما</span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={backupEnabled}
                      onChange={(e) => setBackupEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#dfe6cf] dark:bg-[#23291b] border border-[#b5c68e] dark:border-[#4d5939] rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#6d7f49] dark:peer-checked:bg-[#8fa368]" />
                  </label>
                </div>

                <AnimatePresence initial={false}>
                  {backupEnabled && (
                    <motion.div
                      key="backup-interval-settings"
                      variants={COLLAPSE_VARIANTS}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                    >
                      <div className="pt-2.5 border-t border-[#d8e1c5]/70 dark:border-[#2c3322] grid grid-cols-2 gap-3 items-end">
                        <div>
                          <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1 text-[11px]">دوره ارسال (بازه زمانی):</label>
                          <input
                            type="number"
                            min="1"
                            value={backupInterval}
                            onChange={(e) => setBackupInterval(Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-full px-3 py-2 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] text-xs focus:outline-none font-mono text-center tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1 text-[11px]">واحد زمان:</label>
                          <select
                            value={backupIntervalUnit}
                            onChange={(e) => setBackupIntervalUnit(e.target.value as 'minute' | 'hour' | 'day')}
                            className="w-full px-3 py-2 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] text-xs focus:outline-none font-medium cursor-pointer"
                          >
                            <option value="minute" className="bg-white dark:bg-[#10130d]">دقیقه</option>
                            <option value="hour" className="bg-white dark:bg-[#10130d]">ساعت</option>
                            <option value="day" className="bg-white dark:bg-[#10130d]">روز</option>
                          </select>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex flex-wrap items-center justify-between pt-3 border-t border-[#d8e1c5]/70 dark:border-[#2c3322] gap-2">
                <div className="flex gap-2 flex-wrap">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={handleTestTelegram}
                    disabled={isTestingTelegram}
                    className="px-3 py-2 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#222918] dark:text-[#e6ecd8] rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <TestTube2 className="w-3.5 h-3.5 text-[#536334] dark:text-[#b5c689]" />
                    <span>{isTestingTelegram ? 'ارسال...' : 'ارسال پیام تست'}</span>
                  </motion.button>

                  {onSendBackupImmediately && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={handleSendBackupNow}
                      disabled={isSendingBackup}
                      className="px-3 py-2 bg-[#e5ecd5] dark:bg-[#2b341e] hover:bg-[#d8e3bf] dark:hover:bg-[#3a4628] text-[#222b13] dark:text-[#e4ecd2] border border-[#b5c68e] dark:border-[#5e6e3e] rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isSendingBackup ? (
                        <RefreshCw className="w-3.5 h-3.5 text-[#495a2c] dark:text-[#b5c689] animate-spin" />
                      ) : (
                        <Database className="w-3.5 h-3.5 text-[#495a2c] dark:text-[#b5c689]" />
                      )}
                      <span>{isSendingBackup ? 'در حال ارسال فایل...' : 'ارسال فوری دیتابیس'}</span>
                    </motion.button>
                  )}
                </div>

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  className="px-5 py-2 olive-cta font-bold rounded-xl text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>ذخیره تنظیمات ربات</span>
                </motion.button>
              </div>
            </motion.form>
          )}

          {/* TAB 3: DATABASE EXPORT / IMPORT */}
          {activeTab === 'backup' && (
            <motion.div
              key="tab-backup"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_OUT_EXPO } }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
              className="space-y-4"
            >
              <div className="p-3.5 rounded-2xl bg-[#eef3e1] dark:bg-[#1a2013] border border-[#c3d0a4] dark:border-[#495735] flex items-start gap-3">
                <div className="p-2 rounded-xl bg-[#dce5c6] dark:bg-[#2a331d] text-[#293416] dark:text-[#d8e4be] shrink-0 mt-0.5">
                  <Database className="w-4 h-4" />
                </div>
                <div className="text-xs text-[#222b13] dark:text-[#e4ecd2] leading-relaxed">
                  <p className="font-bold mb-0.5">پشتیبان‌گیری و بازیابی دیتابیس</p>
                  <p className="text-[11px] opacity-90">
                    تمامی اکانت‌های مستر و زیرمجموعه، تگ‌ها، یادداشت‌ها، سطل بازیافت و تنظیمات تلگرام در قالب فایل JSON قابل دانلود و بازیابی هستند.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Download / Export Card */}
                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-4 rounded-2xl glass-surface-soft flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="w-9 h-9 rounded-xl bg-[#dce5c6] dark:bg-[#2b341e] text-[#2e3a19] dark:text-[#d8e4be] flex items-center justify-center border border-[#b7c790] dark:border-[#55633a]">
                      <Download className="w-4.5 h-4.5" />
                    </div>
                    <h3 className="font-bold text-xs sm:text-sm text-[#161a12] dark:text-[#f2f4ee]">
                      دانلود فایل پشتیبان
                    </h3>
                    <p className="text-[11px] text-[#555f49] dark:text-[#a6b09a] leading-relaxed">
                      دریافت یک نسخه کامل از دیتابیس فعلی سرور روی دستگاه شما.
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onExportData?.()}
                    className="w-full py-2.5 px-3 olive-cta rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود دیتابیس (JSON)</span>
                  </motion.button>
                </motion.div>

                {/* Upload / Import Card */}
                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-4 rounded-2xl glass-surface-soft flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="w-9 h-9 rounded-xl bg-[#dce5db] dark:bg-[#1d2b1c] text-[#223420] dark:text-[#c7dec4] flex items-center justify-center border border-[#a8bfa0] dark:border-[#496345]">
                      <Upload className="w-4.5 h-4.5" />
                    </div>
                    <h3 className="font-bold text-xs sm:text-sm text-[#161a12] dark:text-[#f2f4ee]">
                      آپلود و بازیابی دیتابیس
                    </h3>
                    <p className="text-[11px] text-[#555f49] dark:text-[#a6b09a] leading-relaxed">
                      بارگذاری فایل پشتیبان JSON و جایگزینی اطلاعات در سرور.
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-2.5 px-3 bg-white dark:bg-[#141810] hover:bg-[#edf2e1] dark:hover:bg-[#22291b] text-[#222b13] dark:text-[#e4ecd2] border border-[#b4c58e] dark:border-[#516237] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>آپلود فایل پشتیبان</span>
                  </motion.button>
                </motion.div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  onImportData?.(e);
                  e.target.value = '';
                }}
              />
            </motion.div>
          )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
