import { Music, Plus, Shield, Users } from "lucide-react";
import Link from "next/link";
import { getMyBands } from "@/actions/band";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { auth } from "@/lib/auth";
import { plural } from "@/lib/utils/serbian";

export default async function MyBandsPage() {
  const session = await auth();
  const bands = await getMyBands();

  return (
    <div className="relative isolate space-y-6">
      <GlassBackdrop />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Moji bendovi</h1>
        <Link
          href="/bend/novi"
          className="inline-flex items-center gap-2 bg-accent text-accent-foreground px-4 py-2 rounded-xl font-bold text-sm hover:bg-accent/90"
        >
          <Plus className="h-4 w-4" /> Kreiraj bend
        </Link>
      </div>

      {bands.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Music className="h-12 w-12 mb-4 opacity-40" />
          <p className="text-sm">Nemaš još nijedan bend.</p>
          <Link href="/bend/novi" className="mt-4 text-primary hover:underline text-sm font-medium">
            Kreiraj svoj prvi bend
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {bands.map((band) => {
            const currentMember = band.members.find((m) => m.userId === session?.user?.id);
            const isAdmin = currentMember?.role === "ADMIN";

            return (
              <Link key={band.id} href={`/bend/${band.id}`} className="group block h-full">
                <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl transition-all duration-200 hover:border-[#88cb10]/50 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-14px_rgba(136,203,16,0.3)] h-full p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-lg leading-tight">{band.name}</h2>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
                        isAdmin
                          ? "bg-primary/20 text-primary"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {isAdmin ? (
                        <>
                          <Shield className="h-3 w-3" /> Admin
                        </>
                      ) : (
                        "Član"
                      )}
                    </span>
                  </div>

                  {band.city && <p className="text-sm text-muted-foreground">{band.city}</p>}

                  {band.genres.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {band.genres.slice(0, 3).map((g) => (
                        <span
                          key={g.genreId}
                          className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs"
                        >
                          {g.genre.name}
                        </span>
                      ))}
                      {band.genres.length > 3 && (
                        <span className="text-xs text-muted-foreground">
                          +{band.genres.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    <span>
                      {band._count.members}{" "}
                      {plural(band._count.members, ["član", "člana", "članova"])}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
