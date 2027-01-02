import React from 'react';

export function GoogleGLogo({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

const DOCK_TILE_BASE =
  'bg-gradient-to-b from-white to-[#F4F7FB] shadow-[0_6px_14px_-3px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] border border-slate-200/75 flex items-center justify-center select-none';

export function GmailDockIcon({ sizeClass = 'w-11 h-11 rounded-[13px]' }) {
  return (
    <div className={`${sizeClass} ${DOCK_TILE_BASE}`}>
      <svg viewBox="0 0 24 24" className="w-[56%] h-[56%]" aria-hidden="true">
        <path fill="#4285F4" d="M2 6.5v11.25c0 .69.56 1.25 1.25 1.25H6V9.8l-4-3.3z" />
        <path fill="#34A853" d="M18 19h2.75c.69 0 1.25-.56 1.25-1.25V6.5l-4 3.3V19z" />
        <path fill="#FBBC04" d="M18 5.2v4.6l4-3.3V5.75C22 4.4 20.46 3.63 19.38 4.45L18 5.2z" />
        <path fill="#EA4335" d="M6 9.8V5.2l6 4.5 6-4.5v4.6l-6 4.5-6-4.5z" />
        <path fill="#C5221F" d="M2 5.75v.75l4 3.3V5.2l-1.38-.75C3.54 3.63 2 4.4 2 5.75z" />
      </svg>
    </div>
  );
}

export function DriveDockIcon({ sizeClass = 'w-11 h-11 rounded-[13px]' }) {
  return (
    <div className={`${sizeClass} ${DOCK_TILE_BASE}`}>
      <svg viewBox="0 0 24 24" className="w-[56%] h-[56%]" aria-hidden="true">
        <path fill="#0066DA" d="M4.6 15.8l2.2 3.8c.2.35.53.61.92.73L11.5 14H3.8c0 .63.28 1.25.8 1.8z" />
        <path fill="#00AC47" d="M12 3.6L8.2 10.2 4.4 16.5c-.4-.55-.6-1.17-.6-1.8L9.3 5.1c.39-.68 1.12-1.5 2.7-1.5z" />
        <path fill="#EA4335" d="M16.3 20.33c.39-.12.72-.38.92-.73l2.18-3.8c.52-.55.8-1.17.8-1.8h-7.7l3.8 6.33z" />
        <path fill="#00832D" d="M12 10.2l3.8-6.6c-.45-.26-.98-.4-1.55-.4h-4.5c-.57 0-1.1.14-1.55.4L12 10.2z" />
        <path fill="#2684FC" d="M15.8 14H8.2l-3.78 6.33c.45.26.98.4 1.55.4h12.06c.57 0 1.1-.14 1.55-.4L15.8 14z" />
        <path fill="#FFBA00" d="M19.55 12.1L15.8 5.6c-.2-.35-.53-.61-.92-.73L12 10.2l3.8 3.8h4.4c0-.65-.22-1.28-.65-1.9z" />
      </svg>
    </div>
  );
}

export function ClassroomDockIcon({ sizeClass = 'w-11 h-11 rounded-[13px]' }) {
  return (
    <div className={`${sizeClass} ${DOCK_TILE_BASE}`}>
      <svg viewBox="0 0 24 24" className="w-[58%] h-[58%]" aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="2.5" fill="#FBBC04" />
        <rect x="3.6" y="5.6" width="16.8" height="12.8" rx="1.3" fill="#0F9D58" />
        <circle cx="12" cy="10.2" r="2.1" fill="#FFFFFF" />
        <path d="M8.2 16.2c0-1.9 1.7-3.1 3.8-3.1s3.8 1.2 3.8 3.1" fill="#FFFFFF" />
        <rect x="14.5" y="17" width="3.5" height="1.4" rx="0.5" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

export function CalendarDockIcon({ dayNumber = 31, sizeClass = 'w-11 h-11 rounded-[13px]' }) {
  return (
    <div className={`${sizeClass} bg-white shadow-[0_6px_14px_-3px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] border border-slate-200/75 flex flex-col items-center justify-center overflow-hidden select-none`}>
      <div className="w-full h-[27%] bg-gradient-to-b from-[#2B7DE9] to-[#1A73E8]" />
      <div className="flex-1 flex items-center justify-center font-bold text-[14.5px] text-[#1E293B] leading-none tabular-nums">
        {dayNumber}
      </div>
    </div>
  );
}

export function DocsDockIcon({ sizeClass = 'w-11 h-11 rounded-[13px]' }) {
  return (
    <div className={`${sizeClass} ${DOCK_TILE_BASE}`}>
      <svg viewBox="0 0 24 24" className="w-[56%] h-[56%]" aria-hidden="true">
        <path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#4285F4" />
        <path d="M14 2v5h5z" fill="#A1C2FA" />
        <rect x="7.5" y="10.5" width="9" height="1.4" rx="0.6" fill="#FFFFFF" />
        <rect x="7.5" y="13.5" width="9" height="1.4" rx="0.6" fill="#FFFFFF" />
        <rect x="7.5" y="16.5" width="6" height="1.4" rx="0.6" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

export function GeminiDockIcon({ sizeClass = 'w-11 h-11 rounded-[13px]' }) {
  return (
    <div className={`${sizeClass} ${DOCK_TILE_BASE}`}>
      <svg viewBox="0 0 28 28" className="w-[62%] h-[62%]" aria-hidden="true">
        <defs>
          <linearGradient id="gwsGeminiGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1A73E8" />
            <stop offset="48%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#D946EF" />
          </linearGradient>
        </defs>
        <path
          d="M14 2.2C14.35 8.65 19.35 13.65 25.8 14C19.35 14.35 14.35 19.35 14 25.8C13.65 19.35 8.65 14.35 2.2 14C8.65 13.65 13.65 8.65 14 2.2Z"
          fill="url(#gwsGeminiGrad)"
        />
      </svg>
    </div>
  );
}

export function NotebookLmDockIcon({ sizeClass = 'w-11 h-11 rounded-[13px]' }) {
  return (
    <div className={`${sizeClass} bg-gradient-to-b from-[#1E293B] to-[#0F172A] shadow-[0_6px_14px_-3px_rgba(15,23,42,0.28),inset_0_1px_0_rgba(255,255,255,0.22)] border border-slate-700/80 flex items-center justify-center select-none`}>
      <svg viewBox="0 0 28 28" className="w-[62%] h-[62%]" aria-hidden="true">
        <defs>
          <linearGradient id="gwsNblmGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
        </defs>
        <path
          d="M5.5 20.5V14.5C5.5 9.8 9.3 6 14 6s8.5 3.8 8.5 8.5v6"
          fill="none"
          stroke="url(#gwsNblmGrad)"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M9.2 20.5v-5.3c0-2.65 2.15-4.8 4.8-4.8s4.8 2.15 4.8 4.8v5.3"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.92"
        />
        <path
          d="M12.8 20.5v-4.2a1.2 1.2 0 0 1 2.4 0v4.2"
          fill="none"
          stroke="#6EE7B7"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function LaunchpadDockIcon({ sizeClass = 'w-11 h-11 rounded-[13px]' }) {
  return (
    <div className={`${sizeClass} bg-gradient-to-b from-white to-[#EEF3FA] dark:from-slate-700 dark:to-slate-800 shadow-[0_6px_14px_-3px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] border border-slate-200/75 dark:border-white/15 p-2 grid grid-cols-3 gap-1 place-items-center`}>
      <span className="w-2 h-2 rounded-[3px] bg-sky-500" />
      <span className="w-2 h-2 rounded-[3px] bg-teal-500" />
      <span className="w-2 h-2 rounded-[3px] bg-orange-400" />
      <span className="w-2 h-2 rounded-[3px] bg-indigo-500" />
      <span className="w-2 h-2 rounded-[3px] bg-emerald-500" />
      <span className="w-2 h-2 rounded-[3px] bg-amber-400" />
      <span className="w-2 h-2 rounded-[3px] bg-rose-400" />
      <span className="w-2 h-2 rounded-[3px] bg-blue-600" />
      <span className="w-2 h-2 rounded-[3px] bg-cyan-500" />
    </div>
  );
}

export function DriveFoldersDockIcon({ sizeClass = 'w-11 h-11 rounded-[13px]' }) {
  return (
    <div className={`${sizeClass} bg-gradient-to-b from-[#64B5F6] to-[#1E88E5] shadow-[0_6px_14px_-3px_rgba(30,136,229,0.3),inset_0_1px_1px_rgba(255,255,255,0.55)] flex items-center justify-center`}>
      <svg viewBox="0 0 24 24" className="w-[58%] h-[58%] text-white" fill="currentColor" aria-hidden="true">
        <path d="M3.5 6.5A2.5 2.5 0 0 1 6 4h3.4a2 2 0 0 1 1.52.7l1.16 1.3H18A2.5 2.5 0 0 1 20.5 8.5v9A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-11z" />
      </svg>
    </div>
  );
}

export function SanBuenaventuraShield({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sbShieldGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2B6CB0" />
          <stop offset="100%" stopColor="#1A365D" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.5L5 6.8v8.4c0 7.1 4.7 12.9 11 14.8 6.3-1.9 11-7.7 11-14.8V6.8L16 2.5z"
        fill="url(#sbShieldGrad)"
      />
      <path
        d="M16 4.6L7 8.1v7.1c0 5.9 3.8 10.9 9 12.6 5.2-1.7 9-6.7 9-12.6V8.1L16 4.6z"
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1"
      />
      <path
        d="M11.2 11.2h9.6v2.3h-3.5v8.3h-2.6v-8.3h-3.5v-2.3z"
        fill="#F8FAFC"
      />
    </svg>
  );
}
