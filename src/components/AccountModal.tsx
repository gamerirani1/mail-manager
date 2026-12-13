import React, { useState, useEffect } from 'react';
import { GmailAccount, Folder, AccountType, AccountStatus, FolderNote, getFolderNoteItems, createFolderNote } from '../types';
import { Crown, GitBranch, X, Mail, Key, Phone, Folder as FolderIcon, Shield, FileText, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  COLLAPSE_VARIANTS,
  ERROR_SHAKE_VARIANTS,
  SPRING_SNAPPY,
  SPRING_BOUNCY,
  EASE_OUT_EXPO,
} from '../utils/motion';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (account: Partial<GmailAccount>) => void;
  editingAccount?: GmailAccount | null;
  masterAccounts: GmailAccount[];
  allFolders: Folder[];
  defaultMasterId?: string;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingAccount,
  masterAccounts,
  allFolders,
  defaultMasterId,
}) => {
  const [type, setType] = useState<AccountType>(
    editingAccount ? editingAccount.type : defaultMasterId ? 'sub' : 'master'
  );
  const [email, setEmail] = useState(editingAccount?.email || '');
  const [alias, setAlias] = useState(editingAccount?.alias || '');
  const [masterAccountId, setMasterAccountId] = useState(
    editingAccount?.masterAccountId || defaultMasterId || (masterAccounts[0]?.id || '')
  );
  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>(
    editingAccount?.folderIds || []
  );
  const [folderNotes, setFolderNotes] = useState<Record<string, FolderNote>>(
    editingAccount?.folderNotes || {}
  );
  const [recoveryEmail, setRecoveryEmail] = useState(editingAccount?.recoveryEmail || '');
  const [recoveryPhone, setRecoveryPhone] = useState(editingAccount?.recoveryPhone || '');
  const [password, setPassword] = useState(editingAccount?.password || '');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    editingAccount?.twoFactorEnabled ?? true
  );
  const [status, setStatus] = useState<AccountStatus>(editingAccount?.status || 'active');
  const [notes, setNotes] = useState(editingAccount?.notes || '');
  const [tagsInput, setTagsInput] = useState(editingAccount?.tags.join(', ') || '');

  const [error, setError] = useState('');
  const [errorKey, setErrorKey] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setError('');
      if (editingAccount) {
        setType(editingAccount.type);
        setEmail(editingAccount.email);
        setAlias(editingAccount.alias || '');
        setMasterAccountId(editingAccount.masterAccountId || masterAccounts[0]?.id || '');
        setSelectedFolderIds(editingAccount.folderIds || []);
        setFolderNotes(editingAccount.folderNotes || {});
        setRecoveryEmail(editingAccount.recoveryEmail || '');
        setRecoveryPhone(editingAccount.recoveryPhone || '');
        setPassword(editingAccount.password || '');
        setTwoFactorEnabled(editingAccount.twoFactorEnabled ?? true);
        setStatus(editingAccount.status || 'active');
        setNotes(editingAccount.notes || '');
        setTagsInput(editingAccount.tags ? editingAccount.tags.join(', ') : '');
      } else {
        setType(defaultMasterId ? 'sub' : 'master');
        setEmail('');
        setAlias('');
        setMasterAccountId(defaultMasterId || masterAccounts[0]?.id || '');
        setSelectedFolderIds([]);
        setFolderNotes({});
        setRecoveryEmail('');
        setRecoveryPhone('');
        setPassword('');
        setTwoFactorEnabled(true);
        setStatus('active');
        setNotes('');
        setTagsInput('');
      }
    }
  }, [isOpen, editingAccount, defaultMasterId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('لطفاً یک آدرس ایمیل معتبر وارد کنید.');
      setErrorKey((k) => k + 1);
      return;
    }
    if (type === 'sub' && !masterAccountId) {
      setError('برای حساب زیرمجموعه باید یک جیمیل مستر انتخاب کنید.');
      setErrorKey((k) => k + 1);
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const normalizedFolderNotes: Record<string, FolderNote> = {};
    for (const [fId, note] of Object.entries(folderNotes)) {
      normalizedFolderNotes[fId] = createFolderNote(getFolderNoteItems(note));
    }

    onSave({
      id: editingAccount?.id,
      email: email.trim(),
      alias: alias.trim(),
      type,
      masterAccountId: type === 'sub' ? masterAccountId : undefined,
      folderIds: selectedFolderIds,
      folderNotes: normalizedFolderNotes,
      recoveryEmail: recoveryEmail.trim() || undefined,
      recoveryPhone: recoveryPhone.trim() || undefined,
      password: password.trim() || undefined,
      twoFactorEnabled,
      status,
      notes: notes.trim() || undefined,
      tags,
    });

    onClose();
  };

  const toggleFolder = (folderId: string) => {
    if (selectedFolderIds.includes(folderId)) {
      setSelectedFolderIds(selectedFolderIds.filter((id) => id !== folderId));
    } else {
      setSelectedFolderIds([...selectedFolderIds, folderId]);
    }
  };

  const getEditableFolderItems = (folderId: string): string[] => {
    const existing = getFolderNoteItems(folderNotes[folderId]);
    return existing.length > 0 ? existing : [''];
  };

  const handleFolderNoteItemChange = (folderId: string, idx: number, val: string) => {
    setFolderNotes((prev) => {
      const current = getEditableFolderItems(folderId);
      const updated = current.map((item, i) => (i === idx ? val : item));
      return {
        ...prev,
        [folderId]: { items: updated },
      };
    });
  };

  const handleAddFolderNoteItem = (folderId: string) => {
    setFolderNotes((prev) => {
      const current = getEditableFolderItems(folderId);
      return {
        ...prev,
        [folderId]: { items: [...current, ''] },
      };
    });
  };

  const handleRemoveFolderNoteItem = (folderId: string, idx: number) => {
    setFolderNotes((prev) => {
      const current = getEditableFolderItems(folderId);
      const next = current.filter((_, i) => i !== idx);
      return {
        ...prev,
        [folderId]: { items: next.length > 0 ? next : [''] },
      };
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="account-modal-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/25 dark:bg-black/75 backdrop-blur-md"
        >
          <motion.div
            key="account-modal-panel"
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[92vh] sm:max-h-[88vh] glass-modal rounded-3xl overflow-hidden flex flex-col my-auto"
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-b border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <motion.div
                  key={type}
                  initial={{ scale: 0.8, rotate: -8 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={SPRING_BOUNCY}
                  className={`p-2 sm:p-2.5 rounded-xl border ${
                    type === 'master'
                      ? 'bg-[#e5ebd3] dark:bg-[#2a311b] text-[#35411c] dark:text-[#dce6c5] border-[#bcc999] dark:border-[#5b6a3b]'
                      : 'bg-[#dce5db] dark:bg-[#1a2218] text-[#283825] dark:text-[#c4d6c0] border-[#b0c2ab] dark:border-[#3f523c]'
                  }`}
                >
                  {type === 'master' ? (
                    <Crown className="w-5 h-5 sm:w-6 sm:h-6" />
                  ) : (
                    <GitBranch className="w-5 h-5 sm:w-6 sm:h-6" />
                  )}
                </motion.div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#161a12] dark:text-[#f2f4ee]">
                    {editingAccount ? 'ویرایش جیمیل' : 'افزودن جیمیل جدید'}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-[#555f49] dark:text-[#a6b09a]">
                    مشخصات کامل جیمیل، نوع (مستر/زیرمجموعه)، تگ‌ها و اطلاعات امنیتی
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-2 text-[#5c664f] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-white hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Modal Body & Form */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="p-4 sm:p-6 space-y-5 text-xs sm:text-sm overflow-y-auto flex-1 custom-scrollbar">
                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div
                      key={`account-error-${errorKey}`}
                      variants={ERROR_SHAKE_VARIANTS}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="p-3 rounded-xl bg-rose-100/90 dark:bg-rose-950/60 border border-rose-300/80 dark:border-rose-400/35 text-rose-950 dark:text-rose-100 text-xs font-semibold"
                    >
                      ⚠️ {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Account Type Toggle */}
                <div>
                  <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-2">نوع حساب جیمیل:</label>
                  <div className="grid grid-cols-2 gap-3">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setType('master')}
                      className={`p-2.5 sm:p-3 rounded-2xl border text-right flex items-center gap-2.5 sm:gap-3 transition-all cursor-pointer ${
                        type === 'master'
                          ? 'bg-[#e5ebd3] dark:bg-[#2a311b] border-[#a8b97f] dark:border-[#788a50] text-[#283314] dark:text-[#e6eed6] ring-2 ring-[#b5c689]/55 dark:ring-[#788a50]/35 shadow-xs'
                          : 'glass-surface-soft text-[#555f49] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-[#f2f4ee]'
                      }`}
                    >
                      <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-[#5b6b33] dark:text-[#c7d79f] shrink-0" />
                      <div>
                        <div className="font-bold text-xs sm:text-sm">جیمیل مستر (اصلی)</div>
                        <div className="text-[10px] sm:text-[11px] opacity-80">ایمیل مادر و اصلی</div>
                      </div>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setType('sub')}
                      className={`p-2.5 sm:p-3 rounded-2xl border text-right flex items-center gap-2.5 sm:gap-3 transition-all cursor-pointer ${
                        type === 'sub'
                          ? 'bg-[#dce5db] dark:bg-[#1a2218] border-[#9bb296] dark:border-[#536c4f] text-[#1f2e1d] dark:text-[#d6e5d3] ring-2 ring-[#a8bfa0]/55 dark:ring-[#536c4f]/35 shadow-xs'
                          : 'glass-surface-soft text-[#555f49] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-[#f2f4ee]'
                      }`}
                    >
                      <GitBranch className="w-4 h-4 sm:w-5 sm:h-5 text-[#425c3e] dark:text-[#a5c2a0] shrink-0" />
                      <div>
                        <div className="font-bold text-xs sm:text-sm">زیرمجموعه</div>
                        <div className="text-[10px] sm:text-[11px] opacity-80">ایمیل مرتبط یا فرعی</div>
                      </div>
                    </motion.button>
                  </div>
                </div>

                {/* If Sub-account, select Parent Master Account */}
                <AnimatePresence initial={false}>
                  {type === 'sub' && (
                    <motion.div
                      key="master-account-selector"
                      variants={COLLAPSE_VARIANTS}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                    >
                      <div className="p-3.5 rounded-2xl bg-[#eef3e3] dark:bg-[#1a2014] border border-[#c4d1a6] dark:border-[#495735]">
                        <label className="block text-[#242e13] dark:text-[#dce6c5] font-bold mb-1.5 flex items-center gap-1.5">
                          <Crown className="w-4 h-4 text-[#5b6b33] dark:text-[#c7d79f]" />
                          انتخاب جیمیل مستر مربوطه:
                        </label>
                        {masterAccounts.length === 0 ? (
                          <div className="text-amber-800 dark:text-amber-200 text-xs">
                            ⚠️ هیچ جیمیل مستری وجود ندارد! ابتدا یک جیمیل مستر بسازید.
                          </div>
                        ) : (
                          <select
                            value={masterAccountId}
                            onChange={(e) => setMasterAccountId(e.target.value)}
                            className="w-full px-3 py-2 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] focus:outline-none font-mono text-xs dir-ltr"
                          >
                            {masterAccounts.map((m) => (
                              <option key={m.id} value={m.id} className="bg-white dark:bg-[#10130d]">
                                {m.alias} ({m.email})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

            {/* Email, Alias & Password */}
            <div className="space-y-4">
              <div>
                <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">
                  نام / عنوان اکانت:
                </label>
                <input
                  type="text"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  placeholder="مثلا: کاری اصلی، کانال یوتیوب..."
                  className="w-full px-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">
                  آدرس جیمیل: <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@gmail.com"
                    className="w-full pl-9 pr-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671] focus:outline-none font-mono text-xs sm:text-sm dir-ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">
                  رمز عبور / App Password:
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="رمز یا کلید اختصاصی جیمیل"
                    className="w-full pl-9 pr-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671] focus:outline-none font-mono text-xs sm:text-sm dir-ltr"
                  />
                </div>
              </div>
            </div>

            {/* Folder Assignment Checkboxes */}
            <div>
              <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-2 flex items-center gap-1.5">
                <FolderIcon className="w-4 h-4 text-[#536334] dark:text-[#b5c689]" />
                تخصیص به تگ‌ها (می‌توانید چند تگ را انتخاب کنید):
              </label>
              <div className="flex flex-wrap gap-2 p-3 glass-surface-soft rounded-2xl">
                {allFolders.map((f) => {
                  const isChecked = selectedFolderIds.includes(f.id);
                  return (
                    <motion.button
                      key={f.id}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => toggleFolder(f.id)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isChecked
                          ? 'bg-[#dce5c6] dark:bg-[#5e6e3e]/45 text-[#1b230e] dark:text-white border-[#99ab73] dark:border-[#95a86d]/50 shadow-xs'
                          : 'bg-white/85 dark:bg-[#171b13] text-[#283217] dark:text-[#d5dec8] border-[#cfd9b8]/75 dark:border-[#323a27] hover:bg-[#eef3e3] dark:hover:bg-[#22291b]'
                      }`}
                    >
                      <motion.span
                        key={isChecked ? 'checked' : 'unchecked'}
                        initial={{ scale: 0.6 }}
                        animate={{ scale: 1 }}
                        transition={SPRING_SNAPPY}
                      >
                        {isChecked ? '✓' : '+'}
                      </motion.span>
                      <span>{f.name}</span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Description fields per checked folder */}
              <AnimatePresence initial={false}>
                {selectedFolderIds.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto', transition: { height: { duration: 0.24, ease: EASE_OUT_EXPO }, opacity: { duration: 0.18 } } }}
                    exit={{ opacity: 0, height: 0, transition: { height: { duration: 0.18 }, opacity: { duration: 0.12 } } }}
                    className="mt-3 space-y-2.5 overflow-hidden"
                  >
                    <AnimatePresence initial={false}>
                      {selectedFolderIds.map((folderId) => {
                        const folder = allFolders.find((f) => f.id === folderId);
                        if (!folder) return null;
                        const noteItems = getEditableFolderItems(folderId);

                        return (
                          <motion.div
                            key={folderId}
                            initial={{ opacity: 0, y: 8, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.98 }}
                            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                            className="p-3 bg-[#f1f5e7] dark:bg-[#161b11] rounded-2xl border border-[#c5d1ab] dark:border-[#3c462e] space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-[#242e13] dark:text-[#dce6c5]">
                                <FileText className="w-3.5 h-3.5 text-[#536334] dark:text-[#b5c689]" />
                                <span>توضیحات برای تگ «{folder.name}»:</span>
                              </div>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.94 }}
                                onClick={() => handleAddFolderNoteItem(folderId)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#dce5c6] dark:bg-[#3a4526] hover:bg-[#cedab1] dark:hover:bg-[#495730] text-[#1f2910] dark:text-[#e6eed6] rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>افزودن توضیح</span>
                              </motion.button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <AnimatePresence initial={false}>
                                {noteItems.map((val, idx) => (
                                  <motion.div
                                    key={`${folderId}-item-${idx}`}
                                    initial={{ opacity: 0, scale: 0.96 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.94 }}
                                    transition={{ duration: 0.16 }}
                                  >
                                    <div className="flex items-center justify-between mb-1">
                                      <label className="block text-[10px] text-[#555f49] dark:text-[#a6b09a] font-medium">
                                        توضیحات {idx + 1}:
                                      </label>
                                      <motion.button
                                        type="button"
                                        whileTap={{ scale: 0.85 }}
                                        onClick={() => handleRemoveFolderNoteItem(folderId, idx)}
                                        className="text-[#6b755e] hover:text-rose-600 dark:hover:text-rose-300 p-0.5 rounded transition-colors cursor-pointer"
                                        title="حذف این توضیح"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </motion.button>
                                    </div>
                                    <input
                                      type="text"
                                      value={val}
                                      onChange={(e) =>
                                        handleFolderNoteItemChange(folderId, idx, e.target.value)
                                      }
                                      placeholder={`اطلاعات ${idx + 1}...`}
                                      className="w-full px-2.5 py-1.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] text-xs focus:outline-none"
                                    />
                                  </motion.div>
                                ))}
                              </AnimatePresence>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Security & Credentials */}
            <div className="p-4 rounded-2xl glass-surface-soft space-y-4">
              <h4 className="text-xs font-bold text-[#1d2414] dark:text-[#e6ece0] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#4a5e2f] dark:text-[#b5c689]" />
                سایر اطلاعات امنیتی (اختیاری):
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#555f49] dark:text-[#a6b09a] text-xs mb-1">ایمیل بازیابی (Recovery):</label>
                  <input
                    type="email"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="recovery@example.com"
                    className="w-full px-3 py-2 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-xs dir-ltr focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[#555f49] dark:text-[#a6b09a] text-xs mb-1">شماره پشتیبان (Phone):</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={recoveryPhone}
                      onChange={(e) => setRecoveryPhone(e.target.value)}
                      placeholder="0912xxxxxxx"
                      className="w-full pl-9 pr-3 py-2 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] font-mono text-xs dir-ltr focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="2fa"
                  checked={twoFactorEnabled}
                  onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#5c6d3c] border-[#b7c790] dark:border-[#6e7e4d]"
                />
                <label htmlFor="2fa" className="text-[#263016] dark:text-[#dde5cf] font-medium cursor-pointer">
                  تایید دو مرحله‌ای (2FA / Google Authenticator) فعال است
                </label>
              </div>
            </div>
          </div>

              {/* Actions */}
              <div className="p-4 sm:px-6 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-t border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-end gap-3 shrink-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={onClose}
                  className="px-4 py-2.5 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#263016] dark:text-[#dde5cf] font-semibold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  انصراف
                </motion.button>
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  className="px-6 py-2.5 olive-cta font-bold rounded-xl text-xs shadow-sm transition-all cursor-pointer"
                >
                  ذخیره جیمیل
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
