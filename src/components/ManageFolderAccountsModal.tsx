import React, { useState, useEffect } from 'react';
import { Folder, GmailAccount } from '../types';
import {
  Folder as FolderIcon,
  X,
  Search,
  Check,
  Crown,
  GitBranch,
  Layers,
  Save,
  CheckSquare,
  Square,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  COLLAPSE_VARIANTS,
  CARD_ITEM_VARIANTS,
  SPRING_BOUNCY,
} from '../utils/motion';

interface ManageFolderAccountsModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: GmailAccount[];
  folders: Folder[];
  initialFolderId?: string;
  onSaveBatch: (updatedMap: Record<string, string[]>) => void;
}

export const ManageFolderAccountsModal: React.FC<ManageFolderAccountsModalProps> = ({
  isOpen,
  onClose,
  accounts,
  folders,
  initialFolderId = 'all',
  onSaveBatch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>(initialFolderId);

  // Local state map of accountId -> array of folderIds
  const [accountFolderMap, setAccountFolderMap] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (isOpen) {
      const map: Record<string, string[]> = {};
      accounts.forEach((acc) => {
        map[acc.id] = [...(acc.folderIds || [])];
      });
      setAccountFolderMap(map);
      setSelectedFolderFilter(initialFolderId);
      setSearchQuery('');
    }
  }, [isOpen, accounts, initialFolderId]);

  const handleToggleFolderForAccount = (accountId: string, folderId: string) => {
    setAccountFolderMap((prev) => {
      const currentFolders = prev[accountId] || [];
      const exists = currentFolders.includes(folderId);
      const updated = exists
        ? currentFolders.filter((fId) => fId !== folderId)
        : [...currentFolders, folderId];
      return {
        ...prev,
        [accountId]: updated,
      };
    });
  };

  const handleToggleFolderForAllFiltered = (folderId: string, add: boolean) => {
    setAccountFolderMap((prev) => {
      const newMap = { ...prev };
      filteredAccounts.forEach((acc) => {
        const current = newMap[acc.id] || [];
        if (add) {
          if (!current.includes(folderId)) {
            newMap[acc.id] = [...current, folderId];
          }
        } else {
          newMap[acc.id] = current.filter((id) => id !== folderId);
        }
      });
      return newMap;
    });
  };

  const handleSave = () => {
    onSaveBatch(accountFolderMap);
    onClose();
  };

  const filteredAccounts = accounts.filter((acc) => {
    const matchesSearch =
      acc.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.alias.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const activeFolder = folders.find((f) => f.id === selectedFolderFilter);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="batch-assign-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/25 dark:bg-black/75 backdrop-blur-md"
        >
          <motion.div
            key="batch-assign-panel"
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[92vh] sm:max-h-[88vh] glass-modal rounded-3xl overflow-hidden flex flex-col my-auto"
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-b border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <motion.div
                  initial={{ scale: 0.85, rotate: -6 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={SPRING_BOUNCY}
                  className="p-2.5 rounded-xl bg-[#e3ead2] dark:bg-[#232a1a] text-[#35421f] dark:text-[#d8e4be] border border-[#b9c993] dark:border-[#55633a]/50"
                >
                  <FolderIcon className="w-5 h-5" />
                </motion.div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#161a12] dark:text-[#f2f4ee]">
                    تخصیص جیمیل‌های موجود به تگ‌ها
                  </h2>
                  <p className="text-[11px] sm:text-xs text-[#555f49] dark:text-[#a6b09a]">
                    انتخاب و مدیریت تگ‌ها برای جیمیل‌های ثبت‌شده در سیستم
                  </p>
                </div>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-2 text-[#5c664f] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-white rounded-xl hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

        {/* Filters & Search Toolbar */}
        <div className="p-3 sm:p-4 bg-[#f9fbf5]/75 dark:bg-[#0d100a]/85 border-b border-[#d8e1c5]/70 dark:border-[#2a3121] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6b755e] dark:text-[#8d9780] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی جیمیل یا نام مستعار..."
              className="w-full pr-9 pl-3 py-2 text-xs rounded-xl glass-input focus:outline-none text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671]"
            />
          </div>

          {/* Folder Filter Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#555f49] dark:text-[#a6b09a] shrink-0 font-medium">
              تسهیل انتخاب:
            </span>
            <select
              value={selectedFolderFilter}
              onChange={(e) => setSelectedFolderFilter(e.target.value)}
              className="py-2 px-3 text-xs rounded-xl glass-input text-[#161a12] dark:text-[#f2f4ee] font-semibold focus:outline-none"
            >
              <option value="all" className="bg-white dark:bg-[#10130d]">همه تگ‌ها (نمایش تمام تگ‌ها)</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id} className="bg-white dark:bg-[#10130d]">
                  تگ: {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Batch Select Bar if a specific folder filter is active */}
        <AnimatePresence initial={false}>
          {selectedFolderFilter !== 'all' && activeFolder && (
            <motion.div
              key="quick-batch-bar"
              variants={COLLAPSE_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="shrink-0"
            >
              <div className="px-4 py-2.5 bg-[#eef3e1] dark:bg-[#1a2113] border-b border-[#c5d1a9] dark:border-[#4b5834] flex flex-wrap items-center justify-between gap-2 text-xs text-[#222b13] dark:text-[#e4ecd2]">
                <span className="font-semibold flex items-center gap-1.5">
                  <FolderIcon className="w-4 h-4 text-[#536334] dark:text-[#b5c689]" />
                  عملیات سریع برای تگ «{activeFolder.name}»:
                </span>
                <div className="flex items-center gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => handleToggleFolderForAllFiltered(selectedFolderFilter, true)}
                    className="flex items-center gap-1 px-2.5 py-1 olive-cta rounded-lg text-[11px] font-bold shadow-2xs transition-all cursor-pointer"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>افزودن همه نتایج</span>
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => handleToggleFolderForAllFiltered(selectedFolderFilter, false)}
                    className="flex items-center gap-1 px-2.5 py-1 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#263016] dark:text-[#dde5cf] rounded-lg text-[11px] font-medium transition-all cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>حذف همه نتایج</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal Main Body List */}
        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto custom-scrollbar flex-1">
          {accounts.length === 0 ? (
            <div className="text-center py-12 glass-surface-soft rounded-2xl p-6">
              <Layers className="w-10 h-10 text-[#6b755e] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#161a12] dark:text-[#f2f4ee]">
                هیچ جیمیلی در سیستم ثبت نشده است
              </p>
              <p className="text-xs text-[#555f49] dark:text-[#a6b09a] mt-1">
                ابتدا از بخش مدیریت اکانت‌ها یا دکمه افزودن جیمیل، جیمیل جدید ثبت کنید.
              </p>
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#555f49] dark:text-[#a6b09a] font-medium">
              هیچ جیمیلی مطابقت نداشت. عبارت دیگری را جستجو کنید.
            </div>
          ) : (
            filteredAccounts.map((account, idx) => {
              const assignedFolderIds = accountFolderMap[account.id] || [];

              return (
                <motion.div
                  key={account.id}
                  custom={idx}
                  variants={CARD_ITEM_VARIANTS}
                  initial="hidden"
                  animate="visible"
                  className="p-3.5 rounded-2xl glass-surface-soft hover:bg-[#eff4e4] dark:hover:bg-[#1a2014] flex flex-col md:flex-row md:items-center justify-between gap-3 transition-all"
                >
                  {/* Account Identity */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-xl shrink-0 border ${
                        account.type === 'master'
                          ? 'bg-[#e5ebd3] dark:bg-[#2a311b] text-[#35411c] dark:text-[#dce6c5] border-[#bcc999] dark:border-[#5b6a3b]'
                          : 'bg-[#dce5db] dark:bg-[#1a2218] text-[#283825] dark:text-[#c4d6c0] border-[#b0c2ab] dark:border-[#3f523c]'
                      }`}
                    >
                      {account.type === 'master' ? (
                        <Crown className="w-4 h-4" />
                      ) : (
                        <GitBranch className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#161a12] dark:text-[#f2f4ee] truncate">
                          {account.alias || account.email}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 border ${
                            account.type === 'master'
                              ? 'bg-[#e5ebd3] dark:bg-[#2a311b] text-[#35411c] dark:text-[#dce6c5] border-[#bcc999] dark:border-[#5b6a3b]'
                              : 'bg-[#dce5db] dark:bg-[#1a2218] text-[#283825] dark:text-[#c4d6c0] border-[#b0c2ab] dark:border-[#3f523c]'
                          }`}
                        >
                          {account.type === 'master' ? 'مستر' : 'زیرمجموعه'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#555f49] dark:text-[#a6b09a] dir-ltr text-right truncate">
                        {account.email}
                      </p>
                    </div>
                  </div>

                  {/* Checkbox options for Folders */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#d8e1c5]/70 dark:border-[#2c3322]">
                    {folders.length === 0 ? (
                      <span className="text-xs text-[#6b755e] italic">هیچ تگی موجود نیست</span>
                    ) : (
                      folders.map((folder) => {
                        const isChecked = assignedFolderIds.includes(folder.id);
                        return (
                          <motion.button
                            key={folder.id}
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            onClick={() => handleToggleFolderForAccount(account.id, folder.id)}
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${
                              isChecked
                                ? 'bg-[#dce5c6] dark:bg-[#5e6e3e]/45 text-[#1b230e] dark:text-white border-[#99ab73] dark:border-[#95a86d]/50 shadow-2xs'
                                : 'glass-surface-soft text-[#283217] dark:text-[#d5dec8] hover:bg-[#e7eed7] dark:hover:bg-[#22291b]'
                            }`}
                          >
                            <div
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-all ${
                                isChecked
                                  ? 'bg-[#5c6d3c] dark:bg-[#b5c689] text-white dark:text-[#080a06] border-[#4d5c32] dark:border-[#b5c689]'
                                  : 'border-[#899478] dark:border-[#556046]'
                              }`}
                            >
                              <AnimatePresence mode="wait">
                                {isChecked && (
                                  <motion.span
                                    key="check"
                                    initial={{ scale: 0.4, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.4, opacity: 0 }}
                                    transition={SPRING_BOUNCY}
                                    className="flex"
                                  >
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </div>
                            <span>{folder.name}</span>
                          </motion.button>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 sm:px-6 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-t border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between shrink-0">
          <span className="text-xs text-[#555f49] dark:text-[#a6b09a] font-medium hidden sm:inline tabular-nums">
            تعداد جیمیل‌های قابل تخصیص: {filteredAccounts.length}
          </span>
          <div className="flex items-center gap-3 mr-auto sm:mr-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onClose}
              className="px-4 py-2 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#263016] dark:text-[#dde5cf] font-semibold rounded-xl text-xs transition-colors cursor-pointer"
            >
              انصراف
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2 olive-cta font-bold rounded-xl text-xs shadow-sm transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>ذخیره تغییرات</span>
            </motion.button>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
