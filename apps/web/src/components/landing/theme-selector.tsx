"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ThemeSelector() {
  const { setTheme, theme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const selectedTheme = mounted ? theme : "system";

  return (
    <Select
      value={selectedTheme}
      onValueChange={(value) => {
        if (value) setTheme(value);
      }}
    >
      <SelectTrigger aria-label="Color theme" className="landing-theme-trigger w-30!">
        <SelectValue>
          {selectedTheme === "light" ? (
            <>
              <Sun aria-hidden="true" /> Light
            </>
          ) : selectedTheme === "dark" ? (
            <>
              <Moon aria-hidden="true" /> Dark
            </>
          ) : (
            <>
              <Monitor aria-hidden="true" /> System
            </>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        <SelectItem value="light">
          <Sun aria-hidden="true" /> Light
        </SelectItem>
        <SelectItem value="dark">
          <Moon aria-hidden="true" /> Dark
        </SelectItem>
        <SelectItem value="system">
          <Monitor aria-hidden="true" /> System
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
