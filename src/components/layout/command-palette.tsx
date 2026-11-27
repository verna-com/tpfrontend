"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Skeleton,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/primitives";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";

const CommandMenu = dynamic(
  () => import("@/components/layout/command-menu").then((m) => m.CommandMenu),
  { loading: () => <Skeleton className="m-4 h-10" /> },
);

export function CommandPalette() {
  const [open, setOpen] = useState(false);

  const toggle = useCallback(() => setOpen((current) => !current), []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        toggle();
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggle]);

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-muted-foreground hover:bg-muted inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm transition"
          >
            <icons.Search
              className="size-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="sr-only min-[1800px]:not-sr-only">
              {messages.common.search}
            </span>
            <kbd className="bg-muted hidden rounded px-1.5 py-0.5 text-[10px] min-[1800px]:inline">
              ⌘ K
            </kbd>
          </button>
        </TooltipTrigger>
        <TooltipContent>{messages.command.open}</TooltipContent>
      </Tooltip>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showClose={false}
          className="top-[18%] max-w-xl translate-y-0 overflow-hidden p-0"
        >
          <DialogTitle className="sr-only">
            {messages.command.title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {messages.command.description}
          </DialogDescription>
          <CommandMenu onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
