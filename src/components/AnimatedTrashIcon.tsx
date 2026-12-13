import React from 'react';
import { motion } from 'motion/react';

interface AnimatedTrashIconProps {
  className?: string;
  isOpen?: boolean;
}

export const AnimatedTrashIcon: React.FC<AnimatedTrashIconProps> = ({
  className = 'w-3.5 h-3.5',
  isOpen = false,
}) => {
  return (
    <motion.svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ overflow: 'visible' }}
      initial={false}
      animate={
        isOpen
          ? {
              rotate: [0, -8, 6, -3, 0],
              scale: [1, 1.08, 1],
            }
          : { rotate: 0, scale: 1 }
      }
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      {/* Lid Group with spring motion */}
      <motion.g
        initial={false}
        animate={
          isOpen
            ? {
                rotate: -42,
                y: -2.8,
                x: -1.2,
              }
            : {
                rotate: 0,
                y: 0,
                x: 0,
              }
        }
        transition={{
          type: 'spring',
          stiffness: 380,
          damping: 18,
        }}
        style={{
          transformOrigin: '3px 6px',
        }}
      >
        <path d="M3 6h18" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </motion.g>

      {/* Trash Can Body */}
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </motion.svg>
  );
};
