import { db } from "@/lib/db";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserActionToolbar } from "./user-action-toolbar";

export async function UserTabs({ userId }: { userId: string }) {
  const [user, reportsAgainst, reportsBy, hiddenMedia, hiddenReviews, cancelledEvents, audit] =
    await Promise.all([
      db.user.findUnique({
        where: { id: userId },
        select: { id: true, bannedAt: true },
      }),
      db.report.findMany({
        where: { reportedId: userId },
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { reporter: { select: { name: true } } },
      }),
      db.report.findMany({
        where: { reporterId: userId },
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { reported: { select: { name: true } } },
      }),
      db.media.findMany({
        where: { userId, hiddenAt: { not: null } },
        orderBy: { hiddenAt: "desc" },
      }),
      db.review.findMany({
        where: {
          OR: [{ reviewerId: userId }, { reviewedId: userId }],
          hiddenAt: { not: null },
        },
        orderBy: { hiddenAt: "desc" },
      }),
      db.event.findMany({
        where: { creatorId: userId, cancelledAt: { not: null } },
        orderBy: { cancelledAt: "desc" },
      }),
      db.adminAction.findMany({
        where: {
          OR: [{ targetType: "user", targetId: userId }, { actorId: userId }],
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

  if (!user) return null;

  const totalHidden = hiddenMedia.length + hiddenReviews.length + cancelledEvents.length;

  return (
    <Tabs defaultValue="actions" className="mt-4">
      <TabsList className="w-full justify-start overflow-x-auto scrollbar-none">
        <TabsTrigger value="actions" className="shrink-0">
          Akcije
        </TabsTrigger>
        <TabsTrigger value="reportsAgainst" className="shrink-0">
          Prijave protiv ({reportsAgainst.length})
        </TabsTrigger>
        <TabsTrigger value="reportsBy" className="shrink-0">
          Podnete prijave ({reportsBy.length})
        </TabsTrigger>
        <TabsTrigger value="hidden" className="shrink-0">
          Sakriven sadržaj ({totalHidden})
        </TabsTrigger>
        <TabsTrigger value="audit" className="shrink-0">
          Dnevnik akcija ({audit.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="actions" className="pt-4">
        <UserActionToolbar userId={userId} isBanned={!!user.bannedAt} />
      </TabsContent>

      <TabsContent value="reportsAgainst" className="pt-4">
        {reportsAgainst.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nema prijava.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {reportsAgainst.map((r) => (
              <li key={r.id} className="border rounded p-3">
                <p>
                  <strong>{r.reason}</strong> — {r.status} — {r.reporter.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {r.createdAt.toLocaleString("sr-Latn")}
                </p>
                {r.details ? <p className="mt-1">{r.details}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="reportsBy" className="pt-4">
        {reportsBy.length === 0 ? (
          <p className="text-muted-foreground text-sm">Korisnik nije podneo nijednu prijavu.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {reportsBy.map((r) => (
              <li key={r.id} className="border rounded p-3">
                <p>
                  <strong>{r.reason}</strong> — {r.status} — protiv: {r.reported.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {r.createdAt.toLocaleString("sr-Latn")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="hidden" className="pt-4">
        {totalHidden === 0 ? (
          <p className="text-muted-foreground text-sm">Nema sakrivenog sadržaja.</p>
        ) : (
          <div className="space-y-3 text-sm">
            {hiddenMedia.length > 0 && (
              <div>
                <h3 className="font-semibold mb-1">Mediji ({hiddenMedia.length}):</h3>
                <ul className="space-y-1">
                  {hiddenMedia.map((m) => (
                    <li key={m.id} className="text-xs">
                      <span className="font-mono">#{m.id.slice(0, 8)}</span> —{" "}
                      {m.hiddenReason ?? "(bez razloga)"}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {hiddenReviews.length > 0 && (
              <div>
                <h3 className="font-semibold mb-1">Recenzije ({hiddenReviews.length}):</h3>
                <ul className="space-y-1">
                  {hiddenReviews.map((r) => (
                    <li key={r.id} className="text-xs">
                      <span className="font-mono">#{r.id.slice(0, 8)}</span> —{" "}
                      {r.hiddenReason ?? "(bez razloga)"}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {cancelledEvents.length > 0 && (
              <div>
                <h3 className="font-semibold mb-1">
                  Otkazani događaji ({cancelledEvents.length}):
                </h3>
                <ul className="space-y-1">
                  {cancelledEvents.map((e) => (
                    <li key={e.id} className="text-xs">
                      {e.title} — {e.cancelledReason ?? "(bez razloga)"}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </TabsContent>

      <TabsContent value="audit" className="pt-4">
        {audit.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nema zapisa u dnevniku.</p>
        ) : (
          <ul className="space-y-1 text-xs font-mono">
            {audit.map((a) => (
              <li key={a.id}>
                {a.createdAt.toLocaleString("sr-Latn")} — {a.action} — {a.targetType}#
                {a.targetId.slice(0, 8)} — {a.reason ?? ""}
              </li>
            ))}
          </ul>
        )}
      </TabsContent>
    </Tabs>
  );
}
