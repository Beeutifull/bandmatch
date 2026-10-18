import { Mail, Users } from "lucide-react";
import { getPendingInvites } from "@/actions/band-invite";
import { getInstruments } from "@/actions/profile";
import { InviteResponse } from "@/components/band/invite-response";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { UserAvatar } from "@/components/shared/user-avatar";
import { plural } from "@/lib/utils/serbian";

export default async function PendingInvitesPage() {
  const [invites, instruments] = await Promise.all([getPendingInvites(), getInstruments()]);

  return (
    <div className="relative isolate">
      <GlassBackdrop />
      <div className="max-w-2xl mx-auto space-y-6 pb-12">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Mail className="h-6 w-6" />
          Pozivnice
        </h1>

        {invites.length === 0 ? (
          <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-12 text-center">
            <Mail className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Nemaš pozivnica</p>
          </div>
        ) : (
          <div className="space-y-4">
            {invites.map((invite) => (
              <div
                key={invite.id}
                className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-6 space-y-4"
              >
                {/* Band info */}
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold">{invite.band.name}</h2>

                  {invite.band.genres.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {invite.band.genres.map((g) => (
                        <span
                          key={g.genreId}
                          className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs"
                        >
                          {g.genre.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {invite.band.members.length}{" "}
                      {plural(invite.band.members.length, ["član", "člana", "članova"])}
                    </span>
                  </div>
                </div>

                {/* Invited by */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <UserAvatar
                    name={invite.invitedBy.name}
                    image={invite.invitedBy.image}
                    className="h-6 w-6"
                    fallbackClassName="text-xs"
                  />
                  <span>
                    Pozvao/la{" "}
                    <span className="font-medium text-foreground">{invite.invitedBy.name}</span>
                  </span>
                </div>

                {/* Actions */}
                <InviteResponse
                  inviteId={invite.id}
                  bandName={invite.band.name}
                  instruments={instruments}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
