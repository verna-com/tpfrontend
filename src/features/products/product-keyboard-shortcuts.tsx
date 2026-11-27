"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/primitives";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { productSearchHref } from "@/features/products/product-search";

export function ProductKeyboardShortcuts({
  onFocusSearch,
}: {
  onFocusSearch: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        router.push("/products/new");
      } else if (event.key === "/") {
        event.preventDefault();
        if (pathname === "/products") onFocusSearch();
        else router.push(productSearchHref);
      } else if (event.key === "?") {
        event.preventDefault();
        setHelpOpen(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onFocusSearch, pathname, router]);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setHelpOpen(true)}
        aria-label={messages.productMaster.helpShortcuts}
      >
        <icons.Keyboard className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">
          {messages.command.shortcutsHelp}
        </span>
      </Button>
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle>{messages.command.shortcutsHelp}</DialogTitle>
          <DialogDescription>
            {messages.productMaster.description}
          </DialogDescription>
          <div className="divide-border divide-y">
            <div className="flex items-center justify-between gap-4 py-3 text-sm">
              <span className="min-w-0">
                {messages.command.shortcutNewProduct}
              </span>
              <kbd className="bg-muted shrink-0 rounded-lg px-2 py-1 font-mono text-xs">
                N
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3 text-sm">
              <span className="min-w-0">
                {messages.command.shortcutFocusSearch}
              </span>
              <kbd className="bg-muted shrink-0 rounded-lg px-2 py-1 font-mono text-xs">
                /
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3 text-sm">
              <span className="min-w-0">
                {messages.productMaster.helpShortcuts}
              </span>
              <kbd className="bg-muted shrink-0 rounded-lg px-2 py-1 font-mono text-xs">
                ?
              </kbd>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
