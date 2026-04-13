import { ArrowRight, GraduationCap, Music2, Users } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";

export default async function HomePage() {
  const [musicianCount, bandCount, schoolCount] = await Promise.all([
    db.musicianProfile.count(),
    db.band.count(),
    db.schoolPartner.count({ where: { isActive: true } }),
  ]);

  return (
    <div className="-mt-20">
      {/* ===== HERO (always dark) ===== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1a1523] via-[#2d1b4e] to-[#4a1d7a] pt-28 pb-20 px-6 md:px-12 lg:px-20">
        {/* Decorative orbs */}
        <div className="absolute top-[-200px] right-[-100px] w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(157,68,204,0.25)_0%,transparent_70%)]" />
        <div className="absolute bottom-[-150px] left-[-80px] w-[400px] h-[400px] rounded-full bg-[radial-gradient(circle,rgba(136,203,16,0.12)_0%,transparent_70%)]" />

        <div className="relative z-10 max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12">
          {/* Left content */}
          <div className="flex-1 max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-[rgba(136,203,16,0.12)] border border-[rgba(136,203,16,0.25)] text-[#88cb10] px-4 py-1.5 rounded-full text-sm font-medium mb-8">
              <span className="w-2 h-2 rounded-full bg-[#88cb10] animate-pulse" />
              {musicianCount + bandCount} muzičara aktivno traži saradnju
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-[1.1] tracking-tight mb-6">
              Pronađi muzičare.
              <br />
              Napravi bend.
              <br />
              <span className="bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">
                Zasviraj.
              </span>
            </h1>

            <p className="text-lg text-white/55 leading-relaxed mb-10 max-w-lg">
              Prva platforma za povezivanje muzičara u Srbiji. Od škole pevanja do bine — sve
              počinje ovde.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                href="/registracija"
                className="inline-flex items-center bg-[#88cb10] text-[#0c0a10] px-7 py-3.5 rounded-xl text-base font-semibold transition-all hover:bg-[#7ab80e] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(136,203,16,0.3)]"
              >
                Registruj se besplatno <ArrowRight className="h-5 w-5 ml-2" />
              </Link>
              <Link
                href="/pretraga"
                className="inline-flex items-center bg-white/10 text-white px-7 py-3.5 rounded-xl text-base font-semibold border border-white/20 transition-all hover:bg-white/15"
              >
                Pretraži muzičare
              </Link>
            </div>
          </div>

          {/* Right — floating cards */}
          <div className="hidden lg:block relative w-[340px] h-[380px] flex-shrink-0">
            {/* Card 1 */}
            <div className="absolute top-0 left-0 w-52 bg-white/[0.07] backdrop-blur-xl border border-white/10 rounded-2xl p-4 transition-transform hover:scale-105">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#e7c021] to-[#f59e0b]" />
                <div>
                  <div className="text-white text-sm font-semibold">Ana P.</div>
                  <div className="text-white/50 text-xs">Vokal · Pop, R&B</div>
                </div>
              </div>
              <span className="inline-block bg-[rgba(136,203,16,0.2)] text-[#88cb10] text-xs font-semibold px-3 py-1 rounded-md">
                87% match
              </span>
            </div>

            {/* Card 2 */}
            <div className="absolute top-24 right-0 w-48 bg-white/[0.07] backdrop-blur-xl border border-white/10 rounded-2xl p-4 transition-transform hover:scale-105">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563eb] to-[#7c3aed]" />
                <div>
                  <div className="text-white text-sm font-semibold">Zvuk BG</div>
                  <div className="text-white/50 text-xs">Bend · Rock</div>
                </div>
              </div>
              <span className="inline-block bg-[rgba(231,192,33,0.2)] text-[#e7c021] text-xs font-semibold px-3 py-1 rounded-md">
                Traži vokala
              </span>
            </div>

            {/* Card 3 */}
            <div className="absolute bottom-5 left-8 w-56 bg-white/[0.07] backdrop-blur-xl border border-white/10 rounded-2xl p-4 transition-transform hover:scale-105">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#059669] to-[#88cb10]" />
                <div>
                  <div className="text-white text-sm font-semibold">Marko D.</div>
                  <div className="text-white/50 text-xs">Gitara · Jazz, Funk</div>
                </div>
              </div>
              <span className="inline-block bg-[rgba(157,68,204,0.2)] text-[#c36fef] text-xs font-semibold px-3 py-1 rounded-md">
                Jam Session
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== STATS ===== */}
      <section className="bg-card border-b border-border">
        <div className="max-w-4xl mx-auto flex justify-center gap-12 md:gap-20 py-10 px-6">
          <div className="text-center">
            <Users className="h-5 w-5 text-muted-foreground mx-auto mb-1" />
            <div className="text-3xl md:text-4xl font-bold text-primary tracking-tight">
              {musicianCount}
            </div>
            <div className="text-sm text-muted-foreground mt-1 font-medium">Muzičara</div>
          </div>
          <div className="text-center">
            <Music2 className="h-5 w-5 text-muted-foreground mx-auto mb-1" />
            <div className="text-3xl md:text-4xl font-bold text-primary tracking-tight">
              {bandCount}
            </div>
            <div className="text-sm text-muted-foreground mt-1 font-medium">Bendova</div>
          </div>
          <div className="text-center">
            <GraduationCap className="h-5 w-5 text-muted-foreground mx-auto mb-1" />
            <div className="text-3xl md:text-4xl font-bold text-[#88cb10] tracking-tight">
              {schoolCount}
            </div>
            <div className="text-sm text-muted-foreground mt-1 font-medium">Partner škola</div>
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-semibold text-center tracking-tight mb-14">
            Kako funkcioniše?
          </h2>
          <div className="grid md:grid-cols-3 gap-10">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center text-3xl mx-auto mb-5">
                🎤
              </div>
              <h3 className="text-lg font-semibold mb-2">Napravi profil</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Dodaj instrumente, žanrove i audio snimke. Pokaži šta znaš.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-[rgba(136,203,16,0.12)] flex items-center justify-center text-3xl mx-auto mb-5">
                🎯
              </div>
              <h3 className="text-lg font-semibold mb-2">Pronađi match</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Algoritam ti predlaže muzičare i bendove koji ti odgovaraju.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-[rgba(231,192,33,0.12)] flex items-center justify-center text-3xl mx-auto mb-5">
                🎸
              </div>
              <h3 className="text-lg font-semibold mb-2">Zasviraj</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Poveži se, dogovori probu i kreni da sviraš zajedno.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FEATURED PROFILES ===== */}
      <section className="bg-card py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-semibold text-center tracking-tight mb-3">
            Istaknuti muzičari
          </h2>
          <p className="text-center text-muted-foreground mb-12">
            Neki od aktivnih članova BandMatch zajednice
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                name: "Ana Petrović",
                city: "Beograd",
                role: "Vokal",
                genres: ["Pop", "R&B"],
                grad: "from-[#9d44cc] to-[#c36fef]",
                match: 87,
                verified: true,
              },
              {
                name: "Marko Đorđević",
                city: "Novi Sad",
                role: "Gitara",
                genres: ["Rock", "Blues"],
                grad: "from-[#2563eb] to-[#7c3aed]",
                match: 64,
                verified: false,
              },
              {
                name: "Stefan Ilić",
                city: "Niš",
                role: "Bubnjevi",
                genres: ["Funk", "Jazz"],
                grad: "from-[#dc2626] to-[#f97316]",
                match: 45,
                verified: false,
              },
              {
                name: "Jelena Marić",
                city: "Beograd",
                role: "Klavir",
                genres: ["Klasična", "Jazz"],
                grad: "from-[#059669] to-[#88cb10]",
                match: 82,
                verified: true,
              },
            ].map((p) => (
              <div
                key={p.name}
                className="bg-background border border-border rounded-2xl overflow-hidden transition-colors hover:border-primary/40"
              >
                <div className={`h-20 bg-gradient-to-br ${p.grad} relative`}>
                  <div className="absolute -bottom-7 left-4 w-14 h-14 rounded-full bg-card border-[3px] border-card flex items-center justify-center text-xl font-bold text-primary">
                    {p.name.charAt(0)}
                  </div>
                </div>
                <div className="pt-10 px-4 pb-4">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm">{p.name}</span>
                    {p.verified && (
                      <span className="w-4 h-4 rounded-full bg-[#e7c021] flex items-center justify-center text-[9px] text-white">
                        ✓
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {p.city} · {p.role}
                  </div>
                  <div className="flex gap-1 mt-2.5">
                    {p.genres.map((g) => (
                      <span
                        key={g}
                        className="bg-secondary text-secondary-foreground px-2 py-0.5 rounded-md text-[10px] font-semibold"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                    <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${p.match >= 75 ? "bg-gradient-to-r from-[#88cb10] to-[#059669]" : p.match >= 50 ? "bg-gradient-to-r from-[#e7c021] to-[#f97316]" : "bg-gradient-to-r from-[#9d44cc] to-[#c36fef]"}`}
                        style={{ width: `${p.match}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold">{p.match}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== SUPERVOICE PARTNER ===== */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto bg-gradient-to-br from-[#2d1b4e] to-[#1a1225] rounded-2xl p-8 md:p-10 flex flex-col md:flex-row items-center gap-8">
          <div className="w-20 h-20 rounded-2xl bg-[rgba(157,68,204,0.3)] flex items-center justify-center text-4xl flex-shrink-0">
            🎵
          </div>
          <div>
            <h3 className="text-white text-xl font-semibold mb-2">SuperVoice & Pegart Studio</h3>
            <p className="text-white/55 text-sm leading-relaxed">
              Škola pevanja sa 7 programa. Jedini sertifikovani Steinberg centar u Srbiji. Studenti
              dobijaju verifikovan profil na BandMatch.
            </p>
            <div className="inline-flex items-center gap-1.5 bg-[rgba(231,192,33,0.15)] border border-[rgba(231,192,33,0.25)] text-[#e7c021] px-3 py-1 rounded-lg text-xs font-semibold mt-4">
              ⭐ Verifikovan partner
            </div>
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className="bg-card py-20 px-6 text-center">
        <h2 className="text-3xl font-semibold tracking-tight mb-3">Spreman da nađeš svoj bend?</h2>
        <p className="text-muted-foreground text-base mb-10">
          Pridruži se besplatno i poveži se sa muzičarima u tvom gradu.
        </p>
        <Link
          href="/registracija"
          className="inline-flex items-center bg-[#88cb10] text-[#0c0a10] px-9 py-4 rounded-xl text-lg font-semibold transition-all hover:bg-[#7ab80e] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(136,203,16,0.3)]"
        >
          Registruj se besplatno <ArrowRight className="h-5 w-5 ml-2" />
        </Link>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-border py-8 px-6 text-center">
        <p className="text-sm text-muted-foreground">
          BandMatch © 2026 · <span>Uslovi korišćenja</span> · <span>Politika privatnosti</span>
        </p>
      </footer>
    </div>
  );
}
