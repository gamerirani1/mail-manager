import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { TrashAccount, Folder } from '../types';
import { HeaderSelectionState } from './Header';
import {
  EASE_OUT_EXPO,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  CARD_ITEM_VARIANTS,
} from '../utils/motion';
import {
  Trash2,
  RotateCcw,
  Search,
  Crown,
  GitBranch,
  Calendar,
  AlertTriangle,
  X,
  Copy,
  Check,
  Folder as FolderIcon,
  ArrowRight,
} from 'lucide-react';

interface TrashViewProps {
  trashAccounts: TrashAccount[];
  folders: Folder[];
  onRestoreAccount: (id: string) => void;
  onRestoreAccounts: (ids: string[]) => void;
  onPermanentlyDeleteAccount: (id: string) => void;
  onPermanentlyDeleteAccounts: (ids: string[]) => void;
  onEmptyTrash: () => void;
  onCopyToClipboard: (text: string, label: string) => void;
  onBack?: () => void;
  onSelectionBarChange?: (state: HeaderSelectionState | null) => void;
}

export const TrashView: React.FC<TrashViewProps> = ({
  trashAccounts,
  folders,
  onRestoreAccount,
  onRestoreAccounts,
  onPermanentlyDeleteAccount,
  onPermanentlyDeleteAccounts,
  onEmptyTrash,
  onCopyToClipboard,
  onBack,
  onSelectionBarChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredList = useMemo(() => {
    if (!searchQuery.trim()) return trashAccounts;
    const q = searchQuery.toLowerCase().trim();
    return trashAccounts.filter(
      (a) =>
        a.email.toLowerCase().includes(q) ||
        (a.alias && a.alias.toLowerCase().includes(q)) ||
        (a.notes && a.notes.toLowerCase().includes(q))
    );
  }, [trashAccounts, searchQuery]);

  const selectedCount = useMemo(
    () => Object.values(selectedIds).filter(Boolean).length,
    [selectedIds]
  );

  const isAllSelected =
    filteredList.length > 0 && selectedCount === filteredList.length;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds({});
    } else {
      const next: Record<string, boolean> = {};
      filteredList.forEach((a) => {
        next[a.id] = true;
      });
      setSelectedIds(next);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleCopy = (id: string, text: string, label: string) => {
    onCopyToClipboard(text, label);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleBatchRestore = () => {
    const ids = Object.keys(selectedIds).filter((id) => selectedIds[id]);
    if (ids.length === 0) return;
    onRestoreAccounts(ids);
    setSelectedIds({});
  };

  const handleBatchPermanentDelete = () => {
    const ids = Object.keys(selectedIds).filter((id) => selectedIds[id]);
    if (ids.length === 0) return;
    onPermanentlyDeleteAccounts(ids);
    setSelectedIds({});
  };

  const selectionActionsRef = useRef({
    restore: handleBatchRestore,
    permanentDelete: handleBatchPermanentDelete,
    toggleSelectAll,
  });
  selectionActionsRef.current = {
    restore: handleBatchRestore,
    permanentDelete: handleBatchPermanentDelete,
    toggleSelectAll,
  };

  useEffect(() => {
    if (!onSelectionBarChange) return;
    if (selectedCount > 0) {
      onSelectionBarChange({
        count: selectedCount,
        mode: 'trash',
        isAllSelected,
        onToggleSelectAll: () => selectionActionsRef.current.toggleSelectAll(),
        onRestore: () => selectionActionsRef.current.restore(),
        onPermanentDelete: () => selectionActionsRef.current.permanentDelete(),
        onClear: () => setSelectedIds({}),
      });
    } else {
      onSelectionBarChange(null);
    }
  }, [selectedCount, isAllSelected, onSelectionBarChange]);

  useEffect(() => {
    return () => {
      onSelectionBarChange?.(null);
    };
  }, [onSelectionBarChange]);

  const formatDeletedDate = (dateStr?: string) => {
    if (!dateStr) return 'نامشخص';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const getFolderNames = (folderIds: string[]) => {
    return folders.filter((f) => folderIds?.includes(f.id));
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls Toolbar */}
      <div className="glass-surface rounded-2xl p-3 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-100 dark:bg-rose-950/60 rounded-xl border border-rose-300/70 dark:border-rose-400/30 text-rose-800 dark:text-rose-200 shrink-0">
              <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[#161a12] dark:text-[#f2f4ee]">
                  سطل بازیافت جیمیل‌ها
                </h2>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border border-rose-300/70 dark:border-rose-400/30 tabular-nums">
                  {trashAccounts.length} مورد
                </span>
              </div>
              <p className="text-[11px] text-[#555f49] dark:text-[#a6b09a] mt-0.5">
                جیمیل‌های حذف‌شده تا زمان حذف دائمی یا تخلیه سطل، در اینجا نگهداری می‌شوند.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {trashAccounts.length > 0 && (
              <>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onRestoreAccounts(trashAccounts.map((a) => a.id))}
                  className="flex items-center gap-1.5 px-3 py-1.5 olive-cta rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  title="بازیابی همه جیمیل‌های موجود در سطل بازیافت"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="tabular-nums">بازیابی همه ({trashAccounts.length})</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setConfirmEmptyOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-100 hover:bg-rose-200/90 dark:bg-rose-950/65 dark:hover:bg-rose-900/75 text-rose-950 dark:text-rose-100 border border-rose-300/80 dark:border-rose-400/35 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  title="تخلیه کامل سطل بازیافت و حذف دائمی همه"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>تخلیه سطل بازیافت</span>
                </motion.button>
              </>
            )}

            {onBack && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onBack}
                className="flex items-center gap-1.5 px-3 py-1.5 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#222918] dark:text-[#eef2e6] rounded-xl text-xs font-bold transition-colors cursor-pointer"
                title="بازگشت به لیست جیمیل‌ها"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>بازگشت</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Search & Batch Selection Bar */}
        {trashAccounts.length > 0 && (
          <div className="pt-2 border-t border-[#d8e1c5]/70 dark:border-[#2c3322] flex items-center justify-between gap-2.5 flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-3.5 h-3.5 text-[#6b755e] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="جستجو در سطل بازیافت..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-8 py-1.5 glass-input rounded-xl text-xs text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6b755e] hover:text-[#161a12] dark:hover:text-[#f2f4ee] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Content / List of Trash Items */}
      <AnimatePresence mode="wait">
        {trashAccounts.length === 0 ? (
          <motion.div
            key="trash-empty"
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
            className="text-center py-16 glass-surface rounded-2xl p-8"
          >
            <motion.div
              initial={{ scale: 0.7 }}
              animate={{ scale: 1 }}
              transition={SPRING_BOUNCY}
              className="w-14 h-14 rounded-2xl glass-surface-soft flex items-center justify-center mx-auto mb-4 text-rose-500 dark:text-rose-300"
            >
              <Trash2 className="w-7 h-7" />
            </motion.div>
            <h3 className="text-base font-bold text-[#161a12] dark:text-[#f2f4ee]">
              سطل بازیافت خالی است
            </h3>
            <p className="text-xs text-[#555f49] dark:text-[#a6b09a] mt-1 max-w-sm mx-auto leading-relaxed">
              هیچ جیمیل حذف‌شده‌ای وجود ندارد. جیمیل‌هایی که از لیست حذف شوند در این بخش نگهداری خواهند شد تا در صورت نیاز به راحتی قابل بازیابی باشند.
            </p>
            {onBack && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onBack}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 olive-cta rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>بازگشت به لیست جیمیل‌ها</span>
              </motion.button>
            )}
          </motion.div>
        ) : filteredList.length === 0 ? (
          <motion.div
            key="trash-no-match"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="text-center py-12 glass-surface rounded-2xl p-6"
          >
            <Search className="w-10 h-10 text-[#6b755e] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#161a12] dark:text-[#f2f4ee]">
              هیچ نتیجه‌ای مطابق «{searchQuery}» در سطل بازیافت یافت نشد.
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setSearchQuery('')}
              className="mt-3 px-3.5 py-1.5 glass-surface-soft text-[#263016] dark:text-[#dde5cf] rounded-xl text-xs font-bold cursor-pointer"
            >
              پاکسازی جستجو
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            key="trash-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <AnimatePresence mode="popLayout">
              {filteredList.map((account, idx) => {
                const isSelected = Boolean(selectedIds[account.id]);
                const isMaster = account.type === 'master';
                const accountFolders = getFolderNames(account.folderIds || []);

                return (
                  <motion.div
                    key={account.id}
                    layout
                    custom={idx}
                    variants={CARD_ITEM_VARIANTS}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    whileHover={{ y: -1.5 }}
                    transition={{ layout: SPRING_SNAPPY }}
                    className={`rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                      isSelected ? 'glass-trash-selected' : 'glass-surface'
                    }`}
                  >
                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(account.id)}
                        className="mt-1 w-4 h-4 rounded accent-[#5c6d3c] border-[#b7c790] dark:border-[#6e7e4d] cursor-pointer"
                      />

                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isMaster ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#e5ebd3] dark:bg-[#2a311b] text-[#35411c] dark:text-[#dce6c5] border border-[#bcc999] dark:border-[#5b6a3b]">
                              <Crown className="w-3 h-3 text-[#5b6b33] dark:text-[#c7d79f]" />
                              مستر
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#dce5db] dark:bg-[#1a2218] text-[#283825] dark:text-[#c4d6c0] border border-[#b0c2ab] dark:border-[#3f523c]">
                              <GitBranch className="w-3 h-3 text-[#425c3e] dark:text-[#a5c2a0]" />
                              زیرمجموعه
                            </span>
                          )}

                          {account.alias && (
                            <h4 className="text-sm font-bold text-[#161a12] dark:text-[#f2f4ee]">
                              {account.alias}
                            </h4>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="font-mono text-xs text-[#3f4e22] dark:text-[#c7d79f] font-semibold dir-ltr">
                            {account.email}
                          </span>
                          <button
                            onClick={() => handleCopy(account.id, account.email, 'ایمیل')}
                            className="text-[#6b755e] hover:text-[#48572d] dark:hover:text-[#c5d4a0] p-0.5 cursor-pointer"
                            title="کپی ایمیل"
                          >
                            {copiedId === account.id ? (
                              <Check className="w-3 h-3 text-[#3d5622] dark:text-[#c7da9f]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] text-[#555f49] dark:text-[#a6b09a] flex items-center gap-1 shrink-0 bg-[#f6f8f1] dark:bg-[#171b13] border border-[#cfd9b8]/75 dark:border-[#323a27] px-2 py-0.5 rounded-lg">
                      <Calendar className="w-3 h-3" />
                      <span>{formatDeletedDate(account.deletedAt)}</span>
                    </div>
                  </div>

                  {/* Folders */}
                  {accountFolders.length > 0 && (
                    <div className="flex items-center gap-1 mt-2.5 flex-wrap">
                      <FolderIcon className="w-3 h-3 text-[#657153] dark:text-[#96a188]" />
                      {accountFolders.map((f) => (
                        <span
                          key={f.id}
                          className="text-[9px] px-2 py-0.5 rounded-md font-semibold bg-[#f6f8f1] dark:bg-[#171b13] text-[#283217] dark:text-[#d5dec8] border border-[#cfd9b8]/75 dark:border-[#323a27]"
                        >
                          {f.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {account.notes && (
                    <p className="text-[11px] text-[#4e5842] dark:text-[#b2bca3] mt-2 line-clamp-2 bg-[#f6f8f1]/90 dark:bg-[#141810] p-2 rounded-xl border border-[#d6dfc2] dark:border-[#2c3322]">
                      {account.notes}
                    </p>
                  )}
                </div>

                {/* Card Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-[#d8e1c5]/70 dark:border-[#2c3322]">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => onRestoreAccount(account.id)}
                    className="flex items-center gap-1 px-3 py-1.5 olive-cta rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>بازیابی</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setConfirmDeleteId(account.id)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-white/85 hover:bg-rose-100 dark:bg-[#171b13] dark:hover:bg-rose-950/60 text-[#343d27] hover:text-rose-900 dark:text-[#d5dec8] dark:hover:text-rose-100 border border-[#cfd9b8]/75 dark:border-[#323a27] rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف دائمی</span>
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm Empty Trash Modal */}
      {createPortal(
        <AnimatePresence>
          {confirmEmptyOpen && (
            <motion.div
              variants={MODAL_BACKDROP_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={() => setConfirmEmptyOpen(false)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 dark:bg-black/75 backdrop-blur-xs sm:backdrop-blur-md"
            >
              <motion.div
                variants={MODAL_PANEL_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                onClick={(e) => e.stopPropagation()}
                className="glass-modal rounded-3xl p-5 max-w-sm w-full space-y-4"
              >
                <div className="flex items-center gap-3">
                  <motion.div
                    initial={{ scale: 0.7, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={SPRING_BOUNCY}
                    className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950/65 text-rose-800 dark:text-rose-200 border border-rose-300/75 dark:border-rose-400/30"
                  >
                    <AlertTriangle className="w-6 h-6" />
                  </motion.div>
                  <div>
                    <h3 className="text-sm font-bold text-[#161a12] dark:text-[#f2f4ee]">
                      تخلیه کامل سطل بازیافت
                    </h3>
                    <p className="text-xs text-[#555f49] dark:text-[#a6b09a] mt-0.5 tabular-nums">
                      آیا از حذف دائمی {trashAccounts.length} جیمیل اطمینان دارید؟
                    </p>
                  </div>
                </div>

                <p className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed bg-rose-100/80 dark:bg-rose-950/45 p-2.5 rounded-xl border border-rose-300/70 dark:border-rose-400/30">
                  ⚠️ این عملیات غیرقابل بازگشت است و تمامی جیمیل‌های موجود در سطل بازیافت برای همیشه پاک خواهند شد.
                </p>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setConfirmEmptyOpen(false)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold glass-surface-soft text-[#263016] dark:text-[#dde5cf] hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] cursor-pointer"
                  >
                    انصراف
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      onEmptyTrash();
                      setConfirmEmptyOpen(false);
                    }}
                    className="px-4 py-1.5 rounded-xl text-xs font-bold bg-rose-200/90 hover:bg-rose-300/90 dark:bg-rose-500/35 dark:hover:bg-rose-500/50 text-rose-950 dark:text-white border border-rose-300 dark:border-rose-300/40 cursor-pointer"
                  >
                    تخلیه و حذف دائمی
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Confirm Single Permanent Delete Modal */}
      {createPortal(
        <AnimatePresence>
          {confirmDeleteId && (
            <motion.div
              variants={MODAL_BACKDROP_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={() => setConfirmDeleteId(null)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 dark:bg-black/75 backdrop-blur-xs sm:backdrop-blur-md"
            >
              <motion.div
                variants={MODAL_PANEL_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                onClick={(e) => e.stopPropagation()}
                className="glass-modal rounded-3xl p-5 max-w-sm w-full space-y-4"
              >
                <div className="flex items-center gap-3">
                  <motion.div
                    initial={{ scale: 0.7, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={SPRING_BOUNCY}
                    className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950/65 text-rose-800 dark:text-rose-200 border border-rose-300/75 dark:border-rose-400/30"
                  >
                    <Trash2 className="w-5 h-5" />
                  </motion.div>
                  <div>
                    <h3 className="text-sm font-bold text-[#161a12] dark:text-[#f2f4ee]">
                      حذف دائمی جیمیل
                    </h3>
                    <p className="text-xs text-[#555f49] dark:text-[#a6b09a] mt-0.5">
                      این جیمیل برای همیشه پاک خواهد شد.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold glass-surface-soft text-[#263016] dark:text-[#dde5cf] hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] cursor-pointer"
                  >
                    انصراف
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      onPermanentlyDeleteAccount(confirmDeleteId);
                      setConfirmDeleteId(null);
                    }}
                    className="px-4 py-1.5 rounded-xl text-xs font-bold bg-rose-200/90 hover:bg-rose-300/90 dark:bg-rose-500/35 dark:hover:bg-rose-500/50 text-rose-950 dark:text-white border border-rose-300 dark:border-rose-300/40 cursor-pointer"
                  >
                    حذف برای همیشه
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};
