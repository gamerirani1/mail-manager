import React, { useEffect, useState, useRef } from 'react';
import { ToastMessage } from '../types';
import { CheckCircle2, AlertCircle, Info, X, AlertTriangle, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motion';

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const Toast: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] sm:w-full pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({
  toast,
  onDismiss,
}) => {
  const totalDuration = toast.action ? 7000 : 4000;
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(totalDuration / 1000));

  // Persist start timestamp so re-renders never reset the timer
  const startTimeRef = useRef<number>(Date.now());
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    startTimeRef.current = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const remaining = Math.max(0, totalDuration - elapsed);
      setSecondsLeft(Math.ceil(remaining / 1000));

      if (remaining <= 0) {
        clearInterval(interval);
        onDismissRef.current(toast.id);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [toast.id, totalDuration]);

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#465c29] dark:text-[#bdd092] shrink-0" />,
    error: <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-700 dark:text-rose-300 shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 dark:text-amber-300 shrink-0" />,
    info: <Info className="w-4 h-4 sm:w-5 sm:h-5 text-[#425c42] dark:text-[#a8c6a6] shrink-0" />,
  };

  const borderColors = {
    success:
      'border-[#a8ba81] dark:border-[#6d7f49]/60 bg-[#f4f8eb]/95 dark:bg-[#11150d]/95 text-[#1b240f] dark:text-[#e6eed6] shadow-[#3e4b26]/10 dark:shadow-black/70',
    error:
      'border-rose-300/80 dark:border-rose-400/35 bg-rose-50/95 dark:bg-[#190d0f]/95 text-rose-950 dark:text-rose-100 shadow-rose-900/10 dark:shadow-black/70',
    warning:
      'border-amber-300/80 dark:border-amber-400/35 bg-amber-50/95 dark:bg-[#18140b]/95 text-amber-950 dark:text-amber-100 shadow-amber-900/10 dark:shadow-black/70',
    info:
      'border-[#adc0a8] dark:border-[#536c4f]/60 bg-[#f1f6ef]/95 dark:bg-[#101510]/95 text-[#1c2a1b] dark:text-[#d8e6d6] shadow-[#2d3e2b]/10 dark:shadow-black/70',
  };

  const progressColors = {
    success: 'bg-[#6d7f49] dark:bg-[#a8ba81]',
    error: 'bg-rose-500/80 dark:bg-rose-400/80',
    warning: 'bg-amber-500/80 dark:bg-amber-400/90',
    info: 'bg-[#5a7556] dark:bg-[#9bb896]',
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -24, scale: 0.94 }}
      transition={{
        layout: SPRING_SNAPPY,
        duration: 0.24,
        ease: EASE_OUT_EXPO,
      }}
      className={`pointer-events-auto relative overflow-hidden flex items-center justify-between gap-2.5 p-3 sm:p-3.5 rounded-2xl border md:backdrop-blur-md shadow-xl text-xs sm:text-sm font-semibold ${borderColors[toast.type]}`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <motion.span
          initial={{ scale: 0.5, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={SPRING_SNAPPY}
          className="shrink-0"
        >
          {icons[toast.type]}
        </motion.span>
        <span className="truncate">{toast.title}</span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {toast.action && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              toast.action?.onClick();
              onDismiss(toast.id);
            }}
            className="flex items-center gap-1 px-2.5 py-1 bg-[#e5ecd5] hover:bg-[#d8e3bf] dark:bg-[#3a4628] dark:hover:bg-[#4b5a34] text-[#1f2910] dark:text-[#e6eed6] border border-[#a8ba81] dark:border-[#768753] rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{toast.action.label}</span>
            <span className="font-mono text-[10px] opacity-80 tabular-nums">({secondsLeft}s)</span>
          </motion.button>
        )}

        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => onDismiss(toast.id)}
          className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors opacity-70 hover:opacity-100 cursor-pointer"
          title="بستن"
        >
          <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </motion.button>
      </div>

      {/* GPU-composited Visual Countdown Progress Bar */}
      {toast.action && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/10 dark:bg-black/40 overflow-hidden">
          <motion.div
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: totalDuration / 1000, ease: 'linear' }}
            style={{ transformOrigin: 'left' }}
            className={`h-full w-full ${progressColors[toast.type]}`}
          />
        </div>
      )}
    </motion.div>
  );
};
