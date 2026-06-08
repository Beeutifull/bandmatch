import { getGenres, getInstruments } from "@/actions/profile";
import { BandForm } from "@/components/band/band-form";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";

export default async function NewBandPage() {
  const [genres, instruments] = await Promise.all([getGenres(), getInstruments()]);

  return (
    <div className="relative isolate">
      <GlassBackdrop />
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Kreiraj bend</h1>
        <BandForm genres={genres} instruments={instruments} />
      </div>
    </div>
  );
}
