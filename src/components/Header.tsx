import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import appAvatar from '../assets/images/mail_manager_header_icon.png';
import { AnimatedTrashIcon } from './AnimatedTrashIcon';
import { Folder } from '../types';
import { getFolderColorHex } from '../utils/folderColors';
import { EASE_OUT_EXPO, SPRING_BOUNCY, SPRING_SNAPPY } from '../utils/motion';
import {
  Search,
  Sun,
  Moon,
  Settings,
  FolderOpen,
  Copy,
  Trash2,
  RotateCcw,
  CheckSquare,
  Square,
  X,
  SlidersHorizontal,
} from 'lucide-react';

export interface HeaderSelectionState {
  count: number;
  mode?: 'accounts' | 'trash';
  isAllSelected?: boolean;
  onToggleSelectAll?: () => void;
  onCopyEmails?: () => void;
  onCopyCombos?: () => void;
  onDelete?: () => void;
  onRestore?: () => void;
  onPermanentDelete?: () => void;
  onClear: () => void;
}

export interface HeaderFilterBarProps {
  folders: Folder[];
  folderCounts: Record<string, number>;
  selectedFolderIds: string[];
  onToggleFolder: (folderId: string) => void;
  onClearFolders: () => void;
  activeFiltersCount: number;
  onOpenAdvancedFilter: () => void;
}

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenSettings: () => void;
  onOpenTagsModal?: () => void;
  foldersCount?: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  trashCount?: number;
  onOpenTrash?: () => void;
  trashTriggerKey?: number;
  selectionBar?: HeaderSelectionState | null;
  filterBar?: HeaderFilterBarProps | null;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  onOpenSettings,
  onOpenTagsModal,
  foldersCount = 0,
  darkMode,
  onToggleDarkMode,
  trashCount = 0,
  onOpenTrash,
  trashTriggerKey = 0,
  selectionBar = null,
  filterBar = null,
}) => {
  const [isTrashAnimating, setIsTrashAnimating] = useState(false);
  const prevTrashCountRef = useRef(trashCount);

  useEffect(() => {
    const increased = trashCount > prevTrashCountRef.current;
    prevTrashCountRef.current = trashCount;
    if (increased || trashTriggerKey > 0) {
      setIsTrashAnimating(true);
      const timer = setTimeout(() => {
        setIsTrashAnimating(false);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [trashCount, trashTriggerKey]);

  return (
    <header className="glass-header relative z-30 shrink-0">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-3.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 sm:gap-3.5">
          {/* Logo & Title + Mobile Actions */}
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5">
              <motion.div
                whileHover={{ rotate: -6, scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                transition={SPRING_SNAPPY}
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl overflow-hidden shadow-xs ring-1 ring-[#7d8f56]/55 dark:ring-[#9fb277]/35 flex items-center justify-center bg-[#060805] shrink-0"
              >
                <img
                  src={appAvatar}
                  alt="لوگوی برنامه"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </motion.div>
              <h1 className="text-sm sm:text-lg font-black tracking-tight text-[#161a12] dark:text-[#f2f4ee]">
                Mail Manager
              </h1>
            </div>

            {/* Mobile Compact Action Icons Bar */}
            <div className="flex items-center gap-0.5 sm:hidden glass-surface-soft p-0.5 rounded-xl">
              <AnimatePresence>
                {trashCount > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.75, width: 0 }}
                    animate={{ opacity: 1, scale: 1, width: 'auto' }}
                    exit={{ opacity: 0, scale: 0.75, width: 0 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="flex items-center overflow-hidden"
                  >
                    <motion.button
                      onClick={onOpenTrash}
                      whileTap={{ scale: 0.9 }}
                      animate={
                        isTrashAnimating
                          ? {
                              scale: [1, 1.15, 0.95, 1.08, 1],
                            }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className={`relative p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isTrashAnimating
                          ? 'bg-rose-200/80 dark:bg-rose-950/70 text-rose-900 dark:text-rose-200 ring-2 ring-rose-300/60'
                          : 'hover:bg-rose-100/70 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                      }`}
                      title={`سطل بازیافت (${trashCount} مورد)`}
                    >
                      <AnimatedTrashIcon
                        className="w-3.5 h-3.5 text-rose-700 dark:text-rose-300 shrink-0"
                        isOpen={isTrashAnimating}
                      />
                      <motion.span
                        key={trashCount}
                        initial={{ scale: 0.5 }}
                        animate={{ scale: 1 }}
                        transition={SPRING_BOUNCY}
                        className="absolute -top-1 -right-1 px-1 py-0.2 bg-rose-300 dark:bg-rose-500/80 text-rose-950 dark:text-black text-[8px] font-black rounded-full min-w-[13px] text-center font-mono leading-tight shadow-xs tabular-nums"
                      >
                        {trashCount}
                      </motion.span>
                    </motion.button>
                    <div className="w-[1px] h-3.5 bg-[#7a8b57]/25 dark:bg-[#a6b87e]/20 mx-0.5" />
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                whileTap={{ scale: 0.88 }}
                onClick={onToggleDarkMode}
                className="p-1.5 hover:bg-[#e5ecd5]/80 dark:hover:bg-[#232a1a] text-[#283217] dark:text-[#dce6c6] rounded-lg transition-colors cursor-pointer"
                title={darkMode ? 'حالت روز' : 'حالت شب'}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {darkMode ? (
                    <motion.span
                      key="sun-m"
                      initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                      animate={{ opacity: 1, rotate: 0, scale: 1 }}
                      exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="block"
                    >
                      <Sun className="w-3.5 h-3.5 text-[#d4e0b5]" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="moon-m"
                      initial={{ opacity: 0, rotate: 90, scale: 0.6 }}
                      animate={{ opacity: 1, rotate: 0, scale: 1 }}
                      exit={{ opacity: 0, rotate: -90, scale: 0.6 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="block"
                    >
                      <Moon className="w-3.5 h-3.5 text-[#516036]" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.88 }}
                onClick={onOpenTagsModal}
                className="p-1.5 hover:bg-[#e5ecd5]/80 dark:hover:bg-[#232a1a] text-[#283217] dark:text-[#dce6c6] rounded-lg transition-colors cursor-pointer relative"
                title="تگ‌ها و دسته‌بندی‌ها"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#516036] dark:text-[#b8c990]" />
                {foldersCount > 0 && (
                  <motion.span
                    key={foldersCount}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className="absolute -top-1 -right-1 px-1 bg-[#c5d3a3] dark:bg-[#9bb070] text-[#1a220e] dark:text-[#080a06] text-[8px] font-black rounded-full min-w-[12px] text-center font-mono leading-tight tabular-nums"
                  >
                    {foldersCount}
                  </motion.span>
                )}
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.88 }}
                onClick={onOpenSettings}
                className="p-1.5 hover:bg-[#e5ecd5]/80 dark:hover:bg-[#232a1a] text-[#283217] dark:text-[#dce6c6] rounded-lg transition-colors cursor-pointer"
                title="تنظیمات"
              >
                <Settings className="w-3.5 h-3.5 text-[#49553b] dark:text-[#b4bea6]" />
              </motion.button>
            </div>
          </div>

          {/* Actions & Search */}
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-2.5 w-full md:w-auto">
            {/* Search Input */}
            <div className="flex items-center gap-1.5 w-full md:w-auto">
              <div className="relative flex-1 md:w-[250px] lg:w-[290px]">
                <Search className="w-3.5 h-3.5 text-[#6b755e] dark:text-[#8d9780] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="جستجوی ایمیل، نام، توضیحات..."
                  className="w-full pr-8 pl-7 py-1.5 glass-input rounded-xl text-xs text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671] focus:outline-none transition-all min-h-[34px] sm:min-h-0"
                />
                <AnimatePresence>
                  {searchQuery && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{ duration: 0.14 }}
                      whileTap={{ scale: 0.85 }}
                      onClick={() => onSearchChange('')}
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#dce5c6] dark:bg-[#2c3422] hover:bg-[#cad7aa] dark:hover:bg-[#3a452d] text-[9px] text-[#222a14] dark:text-[#e6eed6] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      ✕
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Desktop Action Buttons */}
            <div className="hidden sm:flex items-center gap-2 flex-wrap">
              {/* Tags & Categories Button */}
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.95 }}
                onClick={onOpenTagsModal}
                className="flex items-center gap-1.5 px-3 py-1.5 glass-surface-soft hover:bg-[#ecf1e1] dark:hover:bg-[#22291b] text-[#1c2312] dark:text-[#eef2e6] rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0"
                title="مدیریت تگ‌ها و دسته‌بندی‌ها"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#516036] dark:text-[#b8c990] shrink-0" />
                <span>تگ‌ها و دسته‌ها</span>
                {foldersCount > 0 && (
                  <motion.span
                    key={foldersCount}
                    initial={{ scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className="px-1.5 py-0.2 bg-[#d7e1be] dark:bg-[#6a7a49]/40 text-[#222b13] dark:text-[#e8efda] rounded-lg font-mono text-[10px] font-black tabular-nums"
                  >
                    {foldersCount}
                  </motion.span>
                )}
              </motion.button>

              {/* Trash Button (Visible ONLY when trash is not empty) */}
              <AnimatePresence>
                {trashCount > 0 && (
                  <motion.button
                    type="button"
                    onClick={onOpenTrash}
                    initial={{ opacity: 0, scale: 0.8, x: -8 }}
                    animate={
                      isTrashAnimating
                        ? {
                            opacity: 1,
                            x: 0,
                            scale: [1, 1.08, 0.96, 1.04, 1],
                          }
                        : { opacity: 1, scale: 1, x: 0 }
                    }
                    exit={{ opacity: 0, scale: 0.8, x: -8 }}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                      isTrashAnimating
                        ? 'bg-rose-200/80 hover:bg-rose-200 dark:bg-rose-950/75 dark:hover:bg-rose-900/75 border border-rose-300 dark:border-rose-400/40 text-rose-950 dark:text-rose-100 ring-2 ring-rose-300/50'
                        : 'bg-rose-100/85 hover:bg-rose-200/75 dark:bg-rose-950/55 dark:hover:bg-rose-950/75 border border-rose-300/70 dark:border-rose-400/30 text-rose-900 dark:text-rose-200'
                    }`}
                    title={`مشاهده سطل بازیافت (${trashCount} مورد)`}
                  >
                    <AnimatedTrashIcon
                      className="w-3.5 h-3.5 text-rose-700 dark:text-rose-300 shrink-0"
                      isOpen={isTrashAnimating}
                    />
                    <span>سطل بازیافت</span>
                    <motion.span
                      key={trashCount}
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_BOUNCY}
                      className="px-1.5 py-0.2 bg-white/85 dark:bg-rose-400/25 text-rose-900 dark:text-rose-100 rounded-lg font-mono text-[10px] font-black tabular-nums"
                    >
                      {trashCount}
                    </motion.span>
                  </motion.button>
                )}
              </AnimatePresence>

              {/* Icon Group: Theme & Settings */}
              <div className="flex items-center gap-1 glass-surface-soft p-1 rounded-xl">
                <motion.button
                  whileTap={{ scale: 0.88 }}
                  onClick={onToggleDarkMode}
                  className="p-1.5 hover:bg-[#e5ecd5] dark:hover:bg-[#242b1c] text-[#283217] dark:text-[#dce6c6] rounded-lg transition-colors cursor-pointer"
                  title={darkMode ? 'حالت روز (سفید و سبز)' : 'حالت شب (مشکی و زیتونی)'}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {darkMode ? (
                      <motion.span
                        key="sun-d"
                        initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                        animate={{ opacity: 1, rotate: 0, scale: 1 }}
                        exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                        className="block"
                      >
                        <Sun className="w-4 h-4 text-[#d4e0b5]" />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="moon-d"
                        initial={{ opacity: 0, rotate: 90, scale: 0.6 }}
                        animate={{ opacity: 1, rotate: 0, scale: 1 }}
                        exit={{ opacity: 0, rotate: -90, scale: 0.6 }}
                        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                        className="block"
                      >
                        <Moon className="w-4 h-4 text-[#516036]" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>

                <motion.button
                  whileHover={{ rotate: 30 }}
                  whileTap={{ scale: 0.88 }}
                  transition={SPRING_SNAPPY}
                  onClick={onOpenSettings}
                  className="p-1.5 hover:bg-[#e5ecd5] dark:hover:bg-[#242b1c] text-[#283217] dark:text-[#dce6c6] rounded-lg transition-colors cursor-pointer"
                  title="تنظیمات، رمز عبور و پشتیبان‌گیری"
                >
                  <Settings className="w-4 h-4 text-[#4c573f] dark:text-[#b4bea6]" />
                </motion.button>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Filter & Tag Strip inside Header */}
        <AnimatePresence>
          {filterBar && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              className="mt-2 sm:mt-2.5 pt-2 sm:pt-2.5 border-t border-[#d8e1c5]/75 dark:border-[#242c1c] flex items-center gap-1.5 sm:gap-2"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={filterBar.onOpenAdvancedFilter}
                className={`h-7 sm:h-7 px-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold border transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                  filterBar.activeFiltersCount > 0
                    ? 'bg-[#dce5c6] dark:bg-[#5e6e3e]/45 text-[#1b230e] dark:text-white border-[#9fb079] dark:border-[#95a86d]/50'
                    : 'bg-white/95 dark:bg-[#171b13] hover:bg-[#edf2e1] dark:hover:bg-[#22291b] text-[#263016] dark:text-[#dde5cf] border-[#c9d4b0]/75 dark:border-[#343d29]'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3 shrink-0" />
                <span>فیلتر</span>
                {filterBar.activeFiltersCount > 0 && (
                  <motion.span
                    key={filterBar.activeFiltersCount}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className="w-3.5 h-3.5 rounded-full bg-white dark:bg-[#0d100a] text-[#2c3816] dark:text-[#dce6c5] text-[9px] font-black flex items-center justify-center font-mono tabular-nums"
                  >
                    {filterBar.activeFiltersCount}
                  </motion.span>
                )}
              </motion.button>

              {filterBar.folders.length > 0 && (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-scroll flex-1 min-w-0">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={filterBar.onClearFolders}
                    className={`h-7 px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap border ${
                      filterBar.selectedFolderIds.length === 0
                        ? 'bg-[#d6e0bd] dark:bg-[#617141]/45 text-[#1b230e] dark:text-white border-[#99ab73] dark:border-[#95a86d]/50'
                        : 'bg-white/80 dark:bg-[#161a12] text-[#283217] dark:text-[#d4dcc7] border-[#cfd9b8]/70 dark:border-[#323a27] hover:bg-[#eef3e3] dark:hover:bg-[#202719]'
                    }`}
                  >
                    همه تگ‌ها
                  </motion.button>

                  {filterBar.folders.map((folder) => {
                    const isSelected = filterBar.selectedFolderIds.includes(folder.id);
                    const count = filterBar.folderCounts[folder.id] ?? 0;
                    const hex = getFolderColorHex(folder.color);

                    return (
                      <motion.button
                        key={folder.id}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => filterBar.onToggleFolder(folder.id)}
                        className={`h-7 px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-[11px] font-bold border transition-colors flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#dce5c6] dark:bg-[#5e6e3e]/45 text-[#1b230e] dark:text-white border-[#99ab73] dark:border-[#95a86d]/50'
                            : 'bg-white/80 dark:bg-[#161a12] text-[#283217] dark:text-[#d4dcc7] border-[#cfd9b8]/70 dark:border-[#323a27] hover:bg-[#eef3e3] dark:hover:bg-[#202719]'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: isSelected ? '#556339' : hex }}
                        />
                        <span>{folder.name}</span>
                        <span
                          className={`font-mono text-[9px] tabular-nums ${
                            isSelected
                              ? 'text-[#283314] dark:text-[#e4ecd2]'
                              : 'text-[#6c775c] dark:text-[#8f9982]'
                          }`}
                        >
                          {count}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Selection Bar inside Sticky Header */}
      <AnimatePresence>
        {selectionBar && selectionBar.count > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="absolute left-0 right-0 top-full mt-2 px-2.5 sm:px-6 lg:px-8 pointer-events-none z-40"
          >
            <div className="max-w-7xl mx-auto pointer-events-auto">
              <div
                className={`px-3 py-2 rounded-2xl border shadow-[0_12px_32px_rgba(32,42,16,0.2)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.88)] flex items-center justify-between gap-2 flex-wrap ${
                  selectionBar.mode === 'trash'
                    ? 'bg-[#fff1f3] dark:bg-[#230e13] border-rose-300 dark:border-rose-400/55'
                    : 'bg-[#e9f0d8] dark:bg-[#192112] border-[#82975a] dark:border-[#9eb372]/70'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`flex items-center gap-1.5 text-[11px] sm:text-xs font-bold ${
                      selectionBar.mode === 'trash'
                        ? 'text-rose-950 dark:text-rose-100'
                        : 'text-[#1c240f] dark:text-[#eef4e0]'
                    }`}
                  >
                    <motion.span
                      key={selectionBar.count}
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_BOUNCY}
                      className={`px-2 py-0.5 rounded-lg font-mono text-[11px] font-black tabular-nums shadow-2xs ${
                        selectionBar.mode === 'trash'
                          ? 'bg-white dark:bg-[#120609] text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/30'
                          : 'bg-white dark:bg-[#0b0e08] text-[#32401a] dark:text-[#d5e3b6] border border-[#bfd09c] dark:border-[#556638]'
                      }`}
                    >
                      {selectionBar.count}
                    </motion.span>
                    <span>انتخاب شده</span>
                  </div>

                  {selectionBar.onToggleSelectAll && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={selectionBar.onToggleSelectAll}
                      className={`h-7 px-2 rounded-xl text-[10px] sm:text-xs font-bold border flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                        selectionBar.mode === 'trash'
                          ? 'bg-white/90 dark:bg-[#16080b] hover:bg-white dark:hover:bg-[#291016] text-rose-900 dark:text-rose-100 border-rose-200 dark:border-rose-400/35'
                          : 'bg-white dark:bg-[#10150c] hover:bg-[#f7faef] dark:hover:bg-[#232d19] text-[#222b13] dark:text-[#e3ebd2] border-[#b9ca94] dark:border-[#516237]'
                      }`}
                      title={selectionBar.isAllSelected ? 'لغو انتخاب همه' : 'انتخاب همه موارد'}
                    >
                      {selectionBar.isAllSelected ? (
                        <>
                          <CheckSquare className="w-3 h-3 shrink-0" />
                          <span>لغو همه</span>
                        </>
                      ) : (
                        <>
                          <Square className="w-3 h-3 shrink-0" />
                          <span>انتخاب همه</span>
                        </>
                      )}
                    </motion.button>
                  )}
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                  {selectionBar.mode === 'trash' ? (
                    <>
                      {selectionBar.onRestore && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={selectionBar.onRestore}
                          className="h-7 sm:h-8 px-2.5 olive-cta rounded-xl text-[10px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>بازیابی</span>
                        </motion.button>
                      )}
                      {selectionBar.onPermanentDelete && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={selectionBar.onPermanentDelete}
                          className="h-7 sm:h-8 px-2.5 bg-rose-200/90 hover:bg-rose-300 dark:bg-rose-500/35 dark:hover:bg-rose-500/50 text-rose-950 dark:text-white border border-rose-300/80 dark:border-rose-400/40 rounded-xl text-[10px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>حذف دائمی</span>
                        </motion.button>
                      )}
                    </>
                  ) : (
                    <>
                      {selectionBar.onCopyEmails && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={selectionBar.onCopyEmails}
                          className="h-7 sm:h-8 px-2.5 bg-white dark:bg-[#10150c] hover:bg-[#f7faef] dark:hover:bg-[#232d19] text-[#222b13] dark:text-[#e3ebd2] border border-[#b9ca94] dark:border-[#516237] rounded-xl text-[10px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <Copy className="w-3 h-3" />
                          <span>کپی ایمیل‌ها</span>
                        </motion.button>
                      )}
                      {selectionBar.onCopyCombos && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={selectionBar.onCopyCombos}
                          className="h-7 sm:h-8 px-2.5 bg-white dark:bg-[#10150c] hover:bg-[#f7faef] dark:hover:bg-[#232d19] text-[#222b13] dark:text-[#e3ebd2] border border-[#b9ca94] dark:border-[#516237] rounded-xl text-[10px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <Copy className="w-3 h-3" />
                          <span>user:pass</span>
                        </motion.button>
                      )}
                      {selectionBar.onDelete && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={selectionBar.onDelete}
                          className="h-7 sm:h-8 px-2.5 bg-rose-200/90 hover:bg-rose-300/90 dark:bg-rose-950/85 dark:hover:bg-rose-900/90 text-rose-950 dark:text-rose-100 border border-rose-300/90 dark:border-rose-400/40 rounded-xl text-[10px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>حذف</span>
                        </motion.button>
                      )}
                    </>
                  )}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={selectionBar.onClear}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl text-[#4a5539] dark:text-[#a8b29b] hover:text-[#161a12] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                    title="لغو انتخاب"
                  >
                    <X className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
