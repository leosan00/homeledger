"use client";

import { Menu } from "@base-ui/react/menu";
import { cn } from "@/lib/utils";

export type DropdownItem = {
  label: string;
  onClick: () => void;
  variant?: "default" | "destructive";
};

type DropdownMenuProps = {
  /** The element that opens the menu; it becomes the menu's trigger (keeps its own props). */
  trigger: React.ReactElement;
  items: DropdownItem[];
  align?: "left" | "right";
  /** Classes for the wrapper around the trigger (e.g. `w-full` for a whole-row trigger). */
  className?: string;
};

/**
 * Action menu built on Base UI's Menu: arrow keys move between items, typing jumps to one,
 * Enter picks it, Escape closes and focus returns to the trigger.
 */
export function DropdownMenu({ trigger, items, align = "right", className }: DropdownMenuProps) {
  return (
    <div className={cn("inline-block", className)}>
      <Menu.Root>
        <Menu.Trigger render={trigger} />
        <Menu.Portal>
          <Menu.Positioner
            side="bottom"
            align={align === "right" ? "end" : "start"}
            sideOffset={4}
            className="z-[60] outline-none"
          >
            <Menu.Popup className="max-h-72 min-w-[140px] overflow-y-auto rounded-md border bg-background py-1 shadow-md outline-none">
              {items.map((item) => (
                <Menu.Item
                  key={item.label}
                  label={item.label}
                  onClick={item.onClick}
                  className={cn(
                    "w-full cursor-default select-none px-3 py-1.5 text-left text-sm outline-none transition-colors data-[highlighted]:bg-muted",
                    item.variant === "destructive" && "text-destructive",
                  )}
                >
                  {item.label}
                </Menu.Item>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}
