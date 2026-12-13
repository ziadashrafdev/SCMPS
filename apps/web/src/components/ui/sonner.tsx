'use client';

import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

export function Toaster(props: ToasterProps) {
  const { theme } = useTheme();
  const toastTheme =
    theme === 'light' || theme === 'dark' || theme === 'system'
      ? theme
      : 'system';

  return <Sonner theme={toastTheme} {...props} />;
}
