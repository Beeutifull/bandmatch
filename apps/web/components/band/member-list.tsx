"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Shield, UserMinus } from "lucide-react";
import { removeMember } from "@/actions/band";

interface Member {
  userId: string;
  role: string;
  instrument?: { id: string; name: string; icon?: string | null } | null;
  user: {
    id: string;
    name?: string | null;
    image?: string | null;
  };
}

interface MemberListProps {
  members: Member[];
  isAdmin: boolean;
  bandId: string;
  currentUserId?: string;
}

export function MemberList({
  members,
  isAdmin,
  bandId,
  currentUserId,
}: MemberListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmTarget, setConfirmTarget] = useState<Member | null>(null);

  function handleRemove(member: Member) {
    startTransition(async () => {
      const result = await removeMember(bandId, member.userId);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(`${member.user.name ?? "Clan"} je uklonjen iz benda.`);
        router.refresh();
      }
      setConfirmTarget(null);
    });
  }

  return (
    <>
      <div className="grid sm:grid-cols-2 gap-3">
        {members.map((member) => {
          const canRemove =
            isAdmin &&
            member.userId !== currentUserId &&
            member.role !== "ADMIN";

          return (
            <div
              key={member.userId}
              className="flex items-center gap-3 rounded-xl border border-border p-3"
            >
              <Link
                href={`/profil/${member.userId}`}
                className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80 transition-opacity"
              >
                <Avatar className="h-10 w-10">
                  <AvatarImage src={member.user.image ?? ""} />
                  <AvatarFallback>
                    {member.user.name?.charAt(0).toUpperCase() ?? "?"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {member.user.name}
                  </p>
                  {member.instrument && (
                    <p className="text-xs text-muted-foreground">
                      {member.instrument.name}
                    </p>
                  )}
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium shrink-0 ${
                    member.role === "ADMIN"
                      ? "bg-primary/20 text-primary"
                      : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  {member.role === "ADMIN" ? (
                    <>
                      <Shield className="h-3 w-3" /> Admin
                    </>
                  ) : (
                    "Clan"
                  )}
                </span>
              </Link>

              {canRemove && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                  onClick={() => setConfirmTarget(member)}
                >
                  <UserMinus className="h-4 w-4 mr-1" />
                  Ukloni
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <Dialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ukloni clana</DialogTitle>
            <DialogDescription>
              Da li ste sigurni da zelite da uklonite{" "}
              <span className="font-medium text-foreground">
                {confirmTarget?.user.name}
              </span>{" "}
              iz benda? Ova akcija se ne moze ponistiti.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmTarget(null)}
              disabled={isPending}
            >
              Odustani
            </Button>
            <Button
              variant="destructive"
              onClick={() => confirmTarget && handleRemove(confirmTarget)}
              disabled={isPending}
            >
              {isPending ? "Uklanjanje..." : "Ukloni"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
