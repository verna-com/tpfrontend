"use client";

import dynamic from "next/dynamic";

// The editor's form brings zod and react-hook-form: load it on first edit.
export const LazyEditorCard = dynamic(() =>
  import("@/features/masters/master-form").then((m) => m.EditorCard),
);
