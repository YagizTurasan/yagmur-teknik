import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    ...props,
  };
}

export const DashboardIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3" y="3" width="7" height="9" rx="2" />
    <rect x="14" y="3" width="7" height="5" rx="2" />
    <rect x="14" y="12" width="7" height="9" rx="2" />
    <rect x="3" y="16" width="7" height="5" rx="2" />
  </svg>
);

export const EmployeesIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="9" cy="8" r="3.25" />
    <path d="M3.5 20c0-3.5 2.5-5.75 5.5-5.75s5.5 2.25 5.5 5.75" />
    <circle cx="17.5" cy="8.5" r="2.5" />
    <path d="M15.5 14.6c2.6.2 4.5 2.3 4.5 5.4" />
  </svg>
);

export const TasksIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 11.5l1.75 1.75L14.5 9.5" />
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
    <path d="M9 17h6" />
  </svg>
);

export const TrackingIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3.5 12a8.5 8.5 0 1017 0 8.5 8.5 0 00-17 0z" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

export const WhatsappIcon = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.42 1.27 4.86L2 22l5.34-1.4a9.9 9.9 0 004.7 1.2h.01c5.5 0 9.96-4.46 9.96-9.96C21.99 6.46 17.54 2 12.04 2zm5.87 14.14c-.25.7-1.45 1.34-2 1.42-.53.08-1.03.32-3.42-.72-2.88-1.25-4.74-4.2-4.88-4.4-.14-.19-1.17-1.56-1.17-2.98 0-1.41.74-2.11 1-2.4.25-.28.55-.35.74-.35h.53c.17 0 .4-.02.62.48.25.58.85 2 .92 2.15.08.14.13.31.02.5-.1.19-.16.31-.31.48-.16.17-.33.38-.47.5-.16.14-.32.29-.14.58.19.3.85 1.4 1.83 2.27 1.26 1.12 2.32 1.47 2.63 1.63.3.17.48.14.66-.06.19-.19.8-.93 1.02-1.25.22-.3.44-.25.73-.15.3.1 1.9.9 2.22 1.06.33.17.55.25.63.39.08.14.08.83-.17 1.53z" />
  </svg>
);

export const NotificationsIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 9.5a6 6 0 0112 0c0 4.2 1.2 5.6 1.5 6H4.5c.3-.4 1.5-1.8 1.5-6z" />
    <path d="M10 19.5a2 2 0 004 0" />
  </svg>
);

export const SettingsIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 13.5a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V19.5a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1.08-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H4.5a2 2 0 110-4h.09A1.65 1.65 0 006.1 9.6a1.65 1.65 0 00-.33-1.82l-.06-.06A2 2 0 118.54 4.9l.06.06a1.65 1.65 0 001.82.33H10.5a1.65 1.65 0 001-1.51V4.5a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.09c.24.63.8 1.06 1.51 1H19.5a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
  </svg>
);

export const SunIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="4.25" />
    <path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
  </svg>
);

export const MoonIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20.5 14.7A8.5 8.5 0 119.3 3.5a7 7 0 0011.2 11.2z" />
  </svg>
);

export const BellIcon = NotificationsIcon;

export const MenuIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 6.5h16M4 12h16M4 17.5h16" />
  </svg>
);

export const CloseIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const LogoutIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
    <path d="M16 17l5-5-5-5M21 12H9" />
  </svg>
);

export const ChevronDownIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const SearchIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.2-3.2" />
  </svg>
);

export const PlusIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const CheckIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);

export const AlertIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 9v4.5" />
    <path d="M10.3 3.9L2.6 17.5A1.8 1.8 0 004.2 20.2h15.6a1.8 1.8 0 001.6-2.7L13.7 3.9a1.8 1.8 0 00-3.4 0z" />
    <path d="M12 16.75h.01" />
  </svg>
);

export const EditIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 20h4.2L19 9.2a2.1 2.1 0 000-3l-1.2-1.2a2.1 2.1 0 00-3 0L4 15.8V20z" />
    <path d="M13.5 6.5l4 4" />
  </svg>
);

export const TrashIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 7h16" />
    <path d="M9 7V4.8A1.8 1.8 0 0110.8 3h2.4A1.8 1.8 0 0115 4.8V7" />
    <path d="M6 7l1 12.2A2 2 0 009 21h6a2 2 0 002-1.8L18 7" />
  </svg>
);

export const SendIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M21 3L10.5 13.5" />
    <path d="M21 3l-6.5 18-4-8-8-4z" />
  </svg>
);

export const RefreshIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3.5 12a8.5 8.5 0 0114.7-5.9M20.5 12a8.5 8.5 0 01-14.7 5.9" />
    <path d="M18 3v4h-4M6 21v-4h4" />
  </svg>
);

export const LogsIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
    <path d="M7.5 8.5h9M7.5 12h9M7.5 15.5h5.5" />
  </svg>
);
