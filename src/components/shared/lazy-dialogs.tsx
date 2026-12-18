"use client";

import dynamic from "next/dynamic";

/**
 * Dialogs that bring zod and react-hook-form: load them on first open.
 * Kept here so every caller shares one lazy import and one bundle chunk.
 */
export const LazyLocaleSettingsDialog = dynamic(() =>
  import("@/components/shared/locale-settings-dialog").then(
    (m) => m.LocaleSettingsDialog,
  ),
);

export const LazyProfileDialog = dynamic(() =>
  import("@/features/profile/profile-dialog").then((m) => m.ProfileDialog),
);
