"use client";

import * as React from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";

export function PixelDialog({
  open,
  onOpenChange,
  title,
  children,
  dismissible = true,
  tone = "default",
  describedBy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  dismissible?: boolean;
  tone?: "default" | "warn";
  describedBy?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#120a2a]/70 backdrop-blur-[3px] data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content
          onEscapeKeyDown={(event) => {
            if (!dismissible) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (!dismissible) event.preventDefault();
          }}
          aria-describedby={describedBy}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] shadow-[0_6px_0_0_var(--pixel-shadow),0_24px_60px_rgb(18_10_42/0.4)] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 motion-reduce:animate-none max-md:rounded-none max-md:inset-0 max-md:h-dvh max-md:w-dvw max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0"
        >
          <header
            className={`flex items-center justify-between border-b-2 p-4 ${tone === "warn" ? "border-[var(--admin-status-warn)] bg-[var(--admin-status-warn)]/10" : "border-[var(--pixel-muted)]"}`}
          >
            <Dialog.Title className="font-reading text-lg font-extrabold leading-snug text-[var(--pixel-text)]">
              {title}
            </Dialog.Title>
            {dismissible && (
              <Dialog.Close
                aria-label="Fechar"
                className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-[var(--pixel-muted)] text-[var(--pixel-text)] focus-visible:outline-2"
              >
                <X />
              </Dialog.Close>
            )}
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
