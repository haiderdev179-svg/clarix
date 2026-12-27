"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteThread, renameThread, setThreadPinned } from "@/lib/threads";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Input } from "../ui/input";
import { SidebarMenuAction, SidebarMenuButton, SidebarMenuItem } from "../ui/sidebar";

export type Thread = {
  title: string;
  id: string;
  createdAt: Date;
  pinnedAt: Date | null;
};

export function ThreadItem({ thread }: { thread: Thread }) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [name, setName] = useState(thread.title);
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const pinned = thread.pinnedAt !== null;

  const options = {
    onSuccess: async () => {
      setDialog(null);
      await queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: () => {
      toast.error("That did not work. Please try again.");
    },
  };

  const rename = useMutation({ mutationFn: () => renameThread(thread.id, name), ...options });
  const pin = useMutation({ mutationFn: () => setThreadPinned(thread.id, !pinned), ...options });
  const remove = useMutation({
    mutationFn: () => deleteThread(thread.id),
    ...options,
    onSuccess: async () => {
      // don't stay on a chat that no longer exists
      if (pathname === `/chat/${thread.id}`) router.push("/");
      await options.onSuccess();
    },
  });

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        className={cn("h-9 rounded-lg transition-all px-3 pr-10 cursor-pointer", "hover:bg-[#212121]")}
      >
        <Link href={`/chat/${thread.id}`}>
          {pinned && <Pin className="size-3.5 shrink-0" />}
          <span>{thread.title}</span>
        </Link>
      </SidebarMenuButton>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuAction showOnHover className="cursor-pointer" aria-label={`Options for ${thread.title}`}>
            <MoreHorizontal />
          </SidebarMenuAction>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" className="w-40">
          <DropdownMenuItem onSelect={() => pin.mutate()}>
            {pinned ? <PinOff /> : <Pin />}
            {pinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              setName(thread.title);
              setDialog("rename");
            }}
          >
            <Pencil />
            Rename
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog === "rename"} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) rename.mutate();
            }}
          >
            <DialogHeader>
              <DialogTitle>Rename chat</DialogTitle>
              <DialogDescription>Choose a new name for this chat.</DialogDescription>
            </DialogHeader>
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim() || rename.isPending}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "delete"} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete chat?</DialogTitle>
            <DialogDescription>
              &quot;{thread.title}&quot; and its messages will be deleted. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarMenuItem>
  );
}
