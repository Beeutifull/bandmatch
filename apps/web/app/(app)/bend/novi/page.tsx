import { getGenres, getInstruments } from "@/actions/profile";
import { BandForm } from "@/components/band/band-form";

export default async function NewBandPage() {
  const [genres, instruments] = await Promise.all([
    getGenres(),
    getInstruments(),
  ]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Kreiraj bend</h1>
      <BandForm genres={genres} instruments={instruments} />
    </div>
  );
}
