import React, { useEffect } from 'react';
import { GmailAccount } from '../types';
import { Trash2, AlertTriangle, Crown, GitBranch, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  CARD_ITEM_VARIANTS,
  SPRING_BOUNCY,
} from '../utils/motion';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  accountsToDelete: GmailAccount[];
  allAccounts: GmailAccount[];
  onConfirm: () => void;
  onCancel: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  accountsToDelete,
  allAccounts,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  const isBulk = accountsToDelete.length > 1;
  const masterAccounts = accountsToDelete.filter((a) => a.type === 'master');

  // Check if any master account in the list has sub-accounts that exist in allAccounts
  const masterWithSubsInfo = masterAccounts.map((master) => {
    const linkedSubs = allAccounts.filter((a) => a.masterAccountId === master.id);
    return {
      master,
      linkedSubs,
    };
  });

  const totalLinkedSubs = masterWithSubsInfo.reduce(
    (acc, item) => acc + item.linkedSubs.length,
    0
  );

  return (
    <AnimatePresence>
      {isOpen && accountsToDelete.length > 0 && (
        <motion.div
          key="delete-confirm-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onCancel}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 dark:bg-black/75 backdrop-blur-md dir-rtl"
        >
          <motion.div
            key="delete-confirm-panel"
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="glass-modal w-full max-w-lg rounded-3xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 sm:p-5 bg-rose-100/75 dark:bg-rose-950/35 border-b border-rose-300/60 dark:border-rose-400/25 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <motion.div
                  initial={{ scale: 0.7, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={SPRING_BOUNCY}
                  className="p-2.5 bg-rose-200/80 dark:bg-rose-950/75 text-rose-800 dark:text-rose-200 border border-rose-300/75 dark:border-rose-400/35 rounded-xl shadow-2xs"
                >
                  <Trash2 className="w-5 h-5" />
                </motion.div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-rose-950 dark:text-rose-100">
                    {isBulk
                      ? `تایید حذف گروهی (${accountsToDelete.length} جیمیل)`
                      : 'تایید حذف جیمیل'}
                  </h2>
                  <p className="text-xs text-rose-800 dark:text-rose-200/80 mt-0.5">
                    پس از حذف، تا چند ثانیه امکان بازگردانی از طریق دکمه اعلان وجود دارد.
                  </p>
                </div>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.9 }}
                onClick={onCancel}
                className="p-1.5 rounded-xl text-[#5c664f] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
                title="بستن"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Body Content */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3 custom-scrollbar flex-1">
              {/* Master Account Warning if applicable */}
              {masterAccounts.length > 0 && totalLinkedSubs > 0 && (
                <div className="p-3 rounded-2xl bg-amber-100/80 dark:bg-amber-950/45 border border-amber-300/75 dark:border-amber-400/30 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold">هشدار اکانت مستر: </span>
                    {masterAccounts.length === 1 ? (
                      <span>
                        جیمیل مستر انتخابی دارای{' '}
                        <strong className="font-bold text-amber-950 dark:text-amber-100 font-mono tabular-nums">
                          {totalLinkedSubs}
                        </strong>{' '}
                        زیرمجموعه است. با حذف آن، زیرمجموعه‌ها بدون مستر خواهند شد.
                      </span>
                    ) : (
                      <span>
                        در بین موارد انتخابی، {masterAccounts.length} جیمیل مستر با مجموع{' '}
                        <strong className="font-bold text-amber-950 dark:text-amber-100 font-mono tabular-nums">
                          {totalLinkedSubs}
                        </strong>{' '}
                        زیرمجموعه وجود دارد.
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Accounts List */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#555f49] dark:text-[#a6b09a] flex items-center justify-between pb-1">
                  <span>لیست جیمیل‌های در حال حذف:</span>
                  <span className="text-[11px] font-mono glass-surface-soft px-2 py-0.5 rounded-lg text-[#263016] dark:text-[#dde5cf] tabular-nums">
                    مجموع: {accountsToDelete.length}
                  </span>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                  {accountsToDelete.map((acc, idx) => (
                    <motion.div
                      key={acc.id}
                      custom={idx}
                      variants={CARD_ITEM_VARIANTS}
                      initial="hidden"
                      animate="visible"
                      className="p-2.5 rounded-xl glass-surface-soft flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {acc.type === 'master' ? (
                          <span className="p-1.5 rounded-lg bg-[#e5ebd3] dark:bg-[#2a311b] text-[#35411c] dark:text-[#dce6c5] border border-[#bcc999] dark:border-[#5b6a3b] shrink-0">
                            <Crown className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="p-1.5 rounded-lg bg-[#dce5db] dark:bg-[#1a2218] text-[#283825] dark:text-[#c4d6c0] border border-[#b0c2ab] dark:border-[#3f523c] shrink-0">
                            <GitBranch className="w-3.5 h-3.5" />
                          </span>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {acc.alias && (
                              <span className="font-bold text-[#161a12] dark:text-[#f2f4ee] truncate">
                                {acc.alias}
                              </span>
                            )}
                            <span className="text-[10px] text-[#5c664f] dark:text-[#9ea890]">
                              ({acc.type === 'master' ? 'مستر' : 'زیرمجموعه'})
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-[#555f49] dark:text-[#b2bca3] truncate dir-ltr text-right">
                            {acc.email}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-4 sm:p-5 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-t border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-end gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onCancel}
                className="px-4 py-2 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#263016] dark:text-[#dde5cf] text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                انصراف
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                onClick={onConfirm}
                className="flex items-center gap-1.5 px-4 py-2 bg-rose-200/90 hover:bg-rose-300/90 dark:bg-rose-500/35 dark:hover:bg-rose-500/50 text-rose-950 dark:text-white border border-rose-300/80 dark:border-rose-300/40 text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>
                  {isBulk ? `حذف قطعی (${accountsToDelete.length} مورد)` : 'حذف قطعی جیمیل'}
                </span>
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
