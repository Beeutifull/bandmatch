"use client";

import { Check, Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  addSchoolStaff,
  createSchool,
  generateSchoolCodes,
  removeSchoolStaff,
  revokeSchoolCode,
  revokeSchoolVerification,
  setSchoolActive,
  updateSchool,
} from "@/actions/admin/schools";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ActionResult = { ok: true } | { ok: false; error: string };

/** Pokreni akciju koja vraća { ok, error }, prikaži toast i osveži stranicu. */
function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function run<T extends ActionResult>(
    fn: () => Promise<T>,
    success: string,
    onOk?: (r: T) => void,
  ) {
    startTransition(async () => {
      try {
        const result = await fn();
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success(success);
        onOk?.(result);
        router.refresh();
      } catch {
        toast.error("Nešto nije u redu. Pokušaj ponovo.");
      }
    });
  }
  return { pending, run };
}

// ── Forma škole (nova ili izmena) ───────────────────────────────────────

type SchoolValues = { name: string; city: string; websiteUrl: string; description: string };

export function SchoolForm({
  schoolId,
  initial,
}: {
  schoolId?: string;
  initial?: Partial<SchoolValues>;
}) {
  const router = useRouter();
  const { pending, run } = useAction();
  const [values, setValues] = useState<SchoolValues>({
    name: initial?.name ?? "",
    city: initial?.city ?? "",
    websiteUrl: initial?.websiteUrl ?? "",
    description: initial?.description ?? "",
  });
  const set = (k: keyof SchoolValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (schoolId) {
      run(() => updateSchool(schoolId, values), "Podaci o školi su sačuvani");
    } else {
      run(
        () => createSchool(values),
        "Škola je napravljena",
        (r) => "id" in r && router.push(`/admin/skole/${r.id}`),
      );
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="school-name">Naziv</Label>
        <Input
          id="school-name"
          value={values.name}
          onChange={set("name")}
          maxLength={100}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="school-city">Grad</Label>
        <Input
          id="school-city"
          value={values.city}
          onChange={set("city")}
          maxLength={80}
          required
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="school-web">Sajt (opciono)</Label>
        <Input
          id="school-web"
          type="url"
          placeholder="https://"
          value={values.websiteUrl}
          onChange={set("websiteUrl")}
          maxLength={200}
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="school-desc">Opis (opciono)</Label>
        <Textarea
          id="school-desc"
          value={values.description}
          onChange={set("description")}
          maxLength={1000}
          className="min-h-[90px]"
        />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Čuvanje..." : schoolId ? "Sačuvaj izmene" : "Napravi školu"}
        </Button>
      </div>
    </form>
  );
}

export function SchoolActiveToggle({
  schoolId,
  isActive,
}: {
  schoolId: string;
  isActive: boolean;
}) {
  const { pending, run } = useAction();
  return (
    <ConfirmButton
      label={isActive ? "Deaktiviraj školu" : "Aktiviraj školu"}
      variant={isActive ? "outline" : "default"}
      title={isActive ? "Deaktivirati školu?" : "Aktivirati školu?"}
      description={
        isActive
          ? "Javna stranica škole nestaje, a postojeći kodovi više ne mogu da se iskoriste. Verifikovani polaznici zadržavaju bedž."
          : "Javna stranica škole ponovo postaje dostupna i kodovi rade."
      }
      pending={pending}
      onConfirm={() =>
        run(
          () => setSchoolActive(schoolId, !isActive),
          isActive ? "Škola deaktivirana" : "Škola aktivirana",
        )
      }
    />
  );
}

// ── Osoblje ─────────────────────────────────────────────────────────────

export function AddStaffForm({ schoolId }: { schoolId: string }) {
  const { pending, run } = useAction();
  const [email, setEmail] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => addSchoolStaff(schoolId, email),
          "Osoba je dodata kao osoblje",
          () => setEmail(""),
        );
      }}
      className="flex flex-col gap-2 sm:flex-row"
    >
      <Label htmlFor="staff-email" className="sr-only">
        Email osobe
      </Label>
      <Input
        id="staff-email"
        type="email"
        placeholder="email@primer.rs"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        className="sm:max-w-xs"
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Dodavanje..." : "Dodaj osoblje"}
      </Button>
    </form>
  );
}

export function RemoveStaffButton({
  schoolId,
  userId,
  name,
}: {
  schoolId: string;
  userId: string;
  name: string;
}) {
  const { pending, run } = useAction();
  return (
    <ConfirmButton
      label="Ukloni"
      variant="outline"
      title={`Ukloniti ${name} iz osoblja?`}
      description="Osoba gubi pristup admin delu škole. Nalog ostaje."
      pending={pending}
      onConfirm={() => run(() => removeSchoolStaff(schoolId, userId), "Uklonjeno iz osoblja")}
    />
  );
}

// ── Kodovi ──────────────────────────────────────────────────────────────

export function GenerateCodesForm({ schoolId }: { schoolId: string }) {
  const { pending, run } = useAction();
  const [count, setCount] = useState("10");
  const [program, setProgram] = useState("");
  const [validDays, setValidDays] = useState("90");
  const [codes, setCodes] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setCopied(false);
    run(
      () =>
        generateSchoolCodes(schoolId, {
          count,
          program: program || undefined,
          validDays: validDays || undefined,
        }),
      "Kodovi su napravljeni",
      (r) => "codes" in r && setCodes(r.codes),
    );
  }

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied(true);
      toast.success("Kodovi su kopirani");
    } catch {
      toast.error("Kopiranje nije uspelo. Označi kodove ručno.");
    }
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={onSubmit}
        className="grid gap-3 sm:grid-cols-[8rem_1fr_9rem_auto] sm:items-end"
      >
        <div className="space-y-1.5">
          <Label htmlFor="codes-count">Broj kodova</Label>
          <Input
            id="codes-count"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="codes-program">Program (opciono)</Label>
          <Input
            id="codes-program"
            placeholder="npr. Pop pevanje, jesen 2026"
            value={program}
            onChange={(e) => setProgram(e.target.value)}
            maxLength={60}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="codes-days">Važi dana</Label>
          <Input
            id="codes-days"
            type="number"
            min={1}
            max={365}
            value={validDays}
            onChange={(e) => setValidDays(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Pravljenje..." : "Napravi kodove"}
        </Button>
      </form>

      {codes.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-foreground">
              Novi kodovi: {codes.length}. Podeli ih polaznicima, svaki važi jednom.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={copyAll}>
              {copied ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
              {copied ? "Kopirano" : "Kopiraj sve"}
            </Button>
          </div>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-sm tabular-nums text-foreground sm:grid-cols-4">
            {codes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function RevokeCodeButton({ codeId, code }: { codeId: string; code: string }) {
  const { pending, run } = useAction();
  return (
    <ConfirmButton
      label="Opozovi"
      variant="outline"
      title={`Opozvati kod ${code}?`}
      description="Kod više neće moći da se iskoristi."
      pending={pending}
      onConfirm={() => run(() => revokeSchoolCode(codeId), "Kod je opozvan")}
    />
  );
}

export function RevokeVerificationButton({
  verificationId,
  name,
}: {
  verificationId: string;
  name: string;
}) {
  const { pending, run } = useAction();
  return (
    <ConfirmButton
      label="Ukini"
      variant="outline"
      title={`Ukinuti verifikaciju za ${name}?`}
      description="Bedž škole nestaje sa profila. Polaznik može ponovo da se verifikuje novim kodom."
      pending={pending}
      onConfirm={() =>
        run(() => revokeSchoolVerification(verificationId), "Verifikacija je ukinuta")
      }
    />
  );
}

// ── Zajedničko ──────────────────────────────────────────────────────────

function ConfirmButton({
  label,
  variant,
  title,
  description,
  pending,
  onConfirm,
}: {
  label: string;
  variant: "default" | "outline" | "destructive";
  title: string;
  description: string;
  pending: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={variant} size="sm" disabled={pending}>
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Odustani</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Potvrdi</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
