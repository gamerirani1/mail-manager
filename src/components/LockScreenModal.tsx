import React, { useState, useEffect } from 'react';
import { Lock, KeyRound, ShieldCheck, Fingerprint, User } from 'lucide-react';
import { verifyBiometricCredential } from '../utils/webauthn';
import { motion, AnimatePresence } from 'motion/react';
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  ERROR_SHAKE_VARIANTS,
  SPRING_BOUNCY,
} from '../utils/motion';

interface LockScreenModalProps {
  isOpen: boolean;
  appUsername: string;
  appPassword: string;
  biometricCredentialId?: string;
  onUnlock: () => void;
  onSetInitialCredentials?: (username: string, password: string) => void;
  onFailedUnlock?: (attemptedPassword?: string, attemptedUsername?: string) => void;
}

export const LockScreenModal: React.FC<LockScreenModalProps> = ({
  isOpen,
  appUsername,
  appPassword,
  biometricCredentialId,
  onUnlock,
  onSetInitialCredentials,
  onFailedUnlock,
}) => {
  const [usernameInput, setUsernameInput] = useState('');
  const [input, setInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [error, setError] = useState('');
  const [errorKey, setErrorKey] = useState(0);
  const [isVerifyingBiometric, setIsVerifyingBiometric] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError('');
      setInput('');
      setConfirmInput('');
      setUsernameInput('');
    }
  }, [isOpen]);

  const triggerError = (msg: string) => {
    setError(msg);
    setErrorKey((prev) => prev + 1);
  };

  const hasAuthConfigured = Boolean(appPassword || appUsername);

  const handleBiometricUnlock = async () => {
    if (!biometricCredentialId) return;
    setIsVerifyingBiometric(true);
    setError('');

    const res = await verifyBiometricCredential(biometricCredentialId);
    setIsVerifyingBiometric(false);

    if (res.success) {
      setError('');
      setInput('');
      setUsernameInput('');
      onUnlock();
    } else {
      triggerError(res.error || 'احراز هویت اثر انگشت ناموفق بود.');
      if (onFailedUnlock) {
        onFailedUnlock('تلاش ناموفق با اثر انگشت');
      }
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAuthConfigured) {
      if (!usernameInput.trim()) {
        triggerError('لطفاً یک نام کاربری وارد کنید.');
        return;
      }
      if (!input.trim()) {
        triggerError('لطفاً یک رمز عبور وارد کنید.');
        return;
      }
      if (input !== confirmInput) {
        triggerError('تکرار رمز عبور مطابقت ندارد.');
        return;
      }
      if (onSetInitialCredentials) {
        onSetInitialCredentials(usernameInput.trim(), input.trim());
      }
      onUnlock();
      return;
    }

    const usernameOk = !appUsername || usernameInput.trim() === appUsername.trim();
    const passwordOk = !appPassword || input === appPassword;

    if (usernameOk && passwordOk) {
      setError('');
      setInput('');
      setUsernameInput('');
      onUnlock();
    } else {
      triggerError(
        appUsername
          ? 'نام کاربری یا رمز عبور وارد شده اشتباه است.'
          : 'رمز عبور وارد شده اشتباه است.'
      );
      if (onFailedUnlock) {
        onFailedUnlock(input, usernameInput.trim());
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 dark:bg-black/75 backdrop-blur-md"
        >
          <motion.div
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="relative w-full max-w-md glass-modal rounded-3xl overflow-hidden p-6 sm:p-8 text-center"
          >
            <motion.div
              initial={{ scale: 0.7, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.08, ...SPRING_BOUNCY }}
              className="w-14 h-14 bg-[#e4ecd2] dark:bg-[#222919] text-[#394722] dark:text-[#d6e2bc] border border-[#b9c993] dark:border-[#768753]/40 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm"
            >
              {hasAuthConfigured ? <Lock className="w-7 h-7" /> : <ShieldCheck className="w-7 h-7" />}
            </motion.div>

            <h2 className="text-xl font-bold text-[#161a12] dark:text-[#f2f4ee] mb-2">
              {hasAuthConfigured ? 'ورود به پنل مدیریت' : 'تنظیم نام کاربری و رمز عبور'}
            </h2>
            <p className="text-xs sm:text-sm text-[#555f49] dark:text-[#a7b09b] mb-6 leading-relaxed">
              {hasAuthConfigured
                ? 'برای ورود به برنامه و مشاهده اطلاعات مشترک سرور، مشخصات ورود را وارد کنید:'
                : 'هنوز نام کاربری و رمز عبوری تنظیم نشده است. این مشخصات روی سرور ذخیره می‌شود و برای همه کاربران مشترک است:'}
            </p>

            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  key={`err-${errorKey}`}
                  variants={ERROR_SHAKE_VARIANTS}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="mb-4 p-3 rounded-xl bg-rose-100/90 dark:bg-rose-950/65 border border-rose-300/80 dark:border-rose-400/35 text-rose-900 dark:text-rose-200 text-xs font-semibold"
                >
                  ⚠️ {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Biometric Quick Unlock button if registered */}
            {hasAuthConfigured && biometricCredentialId && (
              <div className="mb-5 pb-5 border-b border-[#889865]/20 dark:border-[#9fb277]/15">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleBiometricUnlock}
                  disabled={isVerifyingBiometric}
                  className="w-full py-3.5 px-4 olive-cta font-bold rounded-2xl text-sm shadow-sm transition-shadow flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
                >
                  <Fingerprint className={`w-6 h-6 ${isVerifyingBiometric ? 'animate-pulse' : ''}`} />
                  <span>{isVerifyingBiometric ? 'در حال بررسی اثر انگشت...' : 'ورود با اثر انگشت / Touch ID'}</span>
                </motion.button>
                <p className="text-[11px] text-[#646e57] dark:text-[#96a088] mt-2">
                  یا از فرم زیر مشخصات ورود را وارد نمایید:
                </p>
              </div>
            )}

            <form onSubmit={handleUnlock} className="space-y-4 text-right">
              {(!hasAuthConfigured || Boolean(appUsername)) && (
                <div>
                  <label className="block text-[#29311e] dark:text-[#dce2d3] font-bold mb-1.5 text-xs sm:text-sm">
                    نام کاربری:
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#717b63] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="username"
                      autoFocus={!biometricCredentialId}
                      autoComplete="username"
                      className="w-full pl-9 pr-3.5 py-3 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-sm focus:outline-none dir-ltr text-center transition-all"
                    />
                  </div>
                </div>
              )}

              {(!hasAuthConfigured || Boolean(appPassword)) && (
                <div>
                  <label className="block text-[#29311e] dark:text-[#dce2d3] font-bold mb-1.5 text-xs sm:text-sm">
                    {hasAuthConfigured ? 'رمز عبور ورود:' : 'رمز عبور جدید:'}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#717b63] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="••••••••"
                      autoFocus={!biometricCredentialId && Boolean(appPassword) && !appUsername}
                      autoComplete={hasAuthConfigured ? 'current-password' : 'new-password'}
                      className="w-full pl-9 pr-3.5 py-3 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-sm focus:outline-none dir-ltr text-center transition-all"
                    />
                  </div>
                </div>
              )}

              {!hasAuthConfigured && (
                <div>
                  <label className="block text-[#29311e] dark:text-[#dce2d3] font-bold mb-1.5 text-xs sm:text-sm">
                    تکرار رمز عبور:
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#717b63] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={confirmInput}
                      onChange={(e) => setConfirmInput(e.target.value)}
                      placeholder="تکرار رمز عبور"
                      autoComplete="new-password"
                      className="w-full pl-9 pr-3.5 py-3 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-sm focus:outline-none dir-ltr text-center transition-all"
                    />
                  </div>
                </div>
              )}

              <motion.button
                type="submit"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.97 }}
                className="w-full py-3 olive-cta font-bold rounded-xl text-sm transition-shadow flex items-center justify-center gap-2 mt-2 cursor-pointer shadow-sm"
              >
                {hasAuthConfigured ? 'ورود به برنامه' : 'ثبت و ورود به برنامه'}
              </motion.button>

              {!hasAuthConfigured && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={onUnlock}
                  className="w-full py-2 text-[#646e57] dark:text-[#96a088] hover:text-[#161a12] dark:hover:text-[#f2f4ee] text-xs font-medium transition-colors cursor-pointer"
                >
                  رد کردن فعلاً (ورود بدون رمز)
                </motion.button>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
