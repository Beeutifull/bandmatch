import { getPendingInvites } from "@/actions/band-invite";
import { getInstruments } from "@/actions/profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { InviteResponse } from "@/components/band/invite-response";
import { Mail, MapPin, Users } from "lucide-react";

export default async function PendingInvitesPage() {
  const [invites, instruments] = await Promise.all([
    getPendingInvites(),
    getInstruments(),
  ]);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Mail className="h-6 w-6" />
        Pozivnice
      </h1>

      {invites.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <Mail className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">Nemas pozivnica</p>
        </div>
      ) : (
        <div className="space-y-4">
          {invites.map((invite) => (
            <div
              key={invite.id}
              className="bg-card border border-border rounded-2xl p-6 space-y-4"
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
                    {invite.band.members.length === 1 ? "clan" : "clanova"}
                  </span>
                </div>
              </div>

              {/* Invited by */}
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={invite.invitedBy.image ?? ""} />
                  <AvatarFallback className="text-xs">
                    {invite.invitedBy.name?.charAt(0).toUpperCase() ?? "?"}
                  </AvatarFallback>
                </Avatar>
                <span>
                  Pozvao/la{" "}
                  <span className="font-medium text-foreground">
                    {invite.invitedBy.name}
                  </span>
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
  );
}
