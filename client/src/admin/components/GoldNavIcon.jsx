import React from 'react';
import dashboardIcon from '../assets/analytics-icons/01_Dashboard.png';
import studentIcon from '../assets/analytics-icons/02_Student_Records.png';
import schoolIcon from '../assets/analytics-icons/03_School_Management.png';
import backupIcon from '../assets/analytics-icons/04_Backup_and_Recovery.png';
import analyticsIcon from '../assets/analytics-icons/05_Analytics.png';
import settingsIcon from '../assets/analytics-icons/06_Settings.png';

const icons = {
  home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Z"/><path d="M9 21v-8h6v8"/></>,
  users: <><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1.8a6.5 6.5 0 0 1 13 0V20"/><path d="M16.5 4.9a3.5 3.5 0 0 1 0 6.3M18.1 14.8A5.6 5.6 0 0 1 21.5 20"/></>,
  school: <><path d="m2.5 9.5 9.5-6 9.5 6H2.5Z"/><path d="M4.5 21h15M3 18.5h18M6.5 10v8M11.5 10v8M16.5 10v8"/></>,
  database: <><ellipse cx="12" cy="5.5" rx="8.5" ry="3"/><path d="M3.5 5.5v6c0 1.7 3.8 3 8.5 3 2.5 0 4.7-.4 6.2-1"/><path d="M3.5 11.5v6c0 1.7 3.8 3 8.5 3 1.1 0 2.1-.1 3-.2"/><path d="m17 16 3 3-3 3M20 19h-5"/></>,
  chart: <><path d="M3 20.5h18"/><path d="M6 17v-5M11 17V9M16 17V5"/><path d="m4.5 9 6-4 4 2 5.5-4"/></>,
  settings: <><path d="M10 2.5h4l.5 2.2c.7.2 1.4.5 2 1l2-.9 2.7 2.7-.9 2c.5.6.8 1.3 1 2l2.2.5v4l-2.2.5c-.2.7-.5 1.4-1 2l.9 2-2.7 2.7-2-.9c-.6.5-1.3.8-2 1l-.5 2.2h-4l-.5-2.2c-.7-.2-1.4-.5-2-1l-2 .9-2.7-2.7.9-2c-.5-.6-.8-1.3-1-2L1.5 16v-4l2.2-.5c.2-.7.5-1.4 1-2l-.9-2 2.7-2.7 2 .9c.6-.5 1.3-.8 2-1L10 2.5Z" transform="translate(0,-2) scale(1,.91)"/><circle cx="12" cy="12" r="3"/></>,
  shield: <><path d="m12 2.5 8 3.5v5.6c0 5.1-3.1 8.1-8 10-4.9-1.9-8-4.9-8-10V6l8-3.5Z"/><path d="m8 12 2.8 2.8L16.5 9"/></>,
  file: <><path d="M6 2.5h8l5 5V21H7a1 1 0 0 1-1-1V2.5Z"/><path d="M14 2.5v5h5M9 12h7M9 16h7"/></>,
  refresh: <><path d="M20 10a8.5 8.5 0 0 0-14.5-4L3.5 8M3.5 3.5V8H8"/><path d="M4 14a8.5 8.5 0 0 0 14.5 4l2-2M20.5 20.5V16H16"/></>,
  "check-circle": <><circle cx="12" cy="12" r="9"/><path d="m8 12 2.7 2.7 5.5-6"/></>,
};

const aliases = { layers: "school", "building": "school", "gear": "settings", "people": "users" };

export function GoldGlyph({ name = "home", size = 24, className = "" }) {
  const key = aliases[name] || name;
  return (
    <svg className={className} viewBox="0 0 24 24" width={size} height={size}
      fill="none" stroke="currentColor" strokeWidth="1.75"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {icons[key] || icons.home}
    </svg>
  );
}

// PNG navigation icons: real bundled assets, no external URL or sticker backing.
const navPng = {
  home: dashboardIcon, users: studentIcon, layers: schoolIcon,
  school: schoolIcon, database: backupIcon, chart: analyticsIcon,
  settings: settingsIcon,
};
export default function GoldNavIcon({ name = 'home', className = '' }) {
  return (
    <span className={`ra-nav-art ra-nav-art--uploaded ${className}`.trim()} aria-hidden="true">
      <img src={navPng[name] || dashboardIcon} alt="" draggable="false" />
    </span>
  );
}
