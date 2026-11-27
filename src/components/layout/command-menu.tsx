"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Command as CommandPrimitive } from "cmdk";
import { toast } from "sonner";
import { icons, type IconName } from "@/lib/icons";
import { useCanOpen } from "@/components/shared/can";
import { productSearchHref } from "@/features/products/product-search";
import { navigation } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
import { useAppStore } from "@/store/use-app-store";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import type { Permission } from "@/types/domain";

/** Small caps for the group heading only, not the items inside the group. */
const groupClass =
  "[&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:uppercase";

function Action({
  value,
  icon,
  label,
  hint,
  onSelect,
}: {
  value: string;
  icon: IconName;
  label: string;
  hint?: ReactNode;
  onSelect: () => void;
}) {
  const Icon = icons[icon];
  return (
    <CommandPrimitive.Item
      value={value}
      onSelect={onSelect}
      className="text-foreground aria-selected:bg-muted flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm"
    >
      <Icon className="text-muted-foreground size-4" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hint ? (
        <span className="text-muted-foreground ml-auto shrink-0 text-xs">
          {hint}
        </span>
      ) : null}
    </CommandPrimitive.Item>
  );
}

/** The palette's searchable list; cmdk loads only when the palette opens. */
export function CommandMenu({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const { user } = useEffectiveDemoUser();
  const can = (permission: Permission) => hasPermission(user, permission);
  // Pages and links ask the route guard's own question.
  const canOpen = useCanOpen();
  const goto = (href: string) => {
    onDone();
    router.push(href);
  };

  return (
    <CommandPrimitive
      label={messages.command.inputLabel}
      className="rounded-card bg-card overflow-hidden"
    >
      <div className="border-border flex h-14 min-w-0 items-center gap-3 border-b px-4">
        <icons.Search
          className="text-muted-foreground size-4 shrink-0"
          aria-hidden="true"
        />
        <CommandPrimitive.Input
          autoFocus
          placeholder={messages.command.inputPlaceholder}
          className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
        <kbd className="border-border text-muted-foreground shrink-0 rounded-lg border px-2 py-1 text-[10px]">
          ESC
        </kbd>
      </div>
      <CommandPrimitive.List className="max-h-[min(65vh,28rem)] overflow-y-auto p-2">
        <CommandPrimitive.Empty className="text-muted-foreground px-4 py-8 text-center text-sm">
          {messages.command.noResults}
        </CommandPrimitive.Empty>
        <CommandPrimitive.Group
          heading={messages.command.pages}
          className={groupClass}
        >
          {navigation.flatMap((group) =>
            group.items
              .filter((item) => canOpen(item.href))
              .map((item) => (
                <Action
                  key={item.href}
                  value={`${group.label} ${item.page ?? ""} ${item.label}`}
                  icon={item.icon}
                  label={item.label}
                  hint={
                    item.page ? `${group.label} › ${item.page}` : group.label
                  }
                  onSelect={() => goto(item.href)}
                />
              )),
          )}
        </CommandPrimitive.Group>
        <CommandPrimitive.Group
          heading={messages.command.quickActions}
          className={groupClass}
        >
          {canOpen("/products/new") ? (
            <Action
              value={`${messages.command.newProduct} products create`}
              icon="Plus"
              label={messages.command.newProduct}
              onSelect={() => goto("/products/new")}
            />
          ) : null}
          {canOpen("/products/pricing") ? (
            <Action
              value={`${messages.command.goToPricing} prices`}
              icon="CircleDollarSign"
              label={messages.command.goToPricing}
              onSelect={() => goto("/products/pricing")}
            />
          ) : null}
          {canOpen("/products") ? (
            <Action
              value={`${messages.command.searchProducts} sku barcode`}
              icon="Barcode"
              label={messages.command.searchProducts}
              onSelect={() => goto(productSearchHref)}
            />
          ) : null}
          {can("invoices:create") ? (
            <Action
              value="new invoice create"
              icon="Plus"
              label={messages.command.newInvoice}
              hint={messages.command.mockAction}
              onSelect={() => {
                onDone();
                toast.info(messages.command.demoAction, {
                  description: messages.command.invoiceCreation,
                });
              }}
            />
          ) : null}
          <Action
            value="change density compact comfortable"
            icon="LayoutGrid"
            label={messages.command.toggleDensity}
            onSelect={() => {
              const { density, setDensity } = useAppStore.getState();
              setDensity(density === "compact" ? "comfortable" : "compact");
              onDone();
            }}
          />
        </CommandPrimitive.Group>
      </CommandPrimitive.List>
    </CommandPrimitive>
  );
}
