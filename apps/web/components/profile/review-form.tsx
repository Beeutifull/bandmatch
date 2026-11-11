"use client";

import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createReview } from "@/actions/reviews";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface ReviewFormProps {
  reviewedId: string;
}

export function ReviewForm({ reviewedId }: ReviewFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [text, setText] = useState("");
  const [context, setContext] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (submitted) return null;

  function handleSubmit() {
    if (rating === 0) {
      toast.error("Izaberi ocenu");
      return;
    }

    startTransition(async () => {
      try {
        const result = await createReview({
          reviewedId,
          rating,
          text: text || undefined,
          context: context || undefined,
        });
        if ("error" in result) {
          toast.error(result.error);
          return;
        }
        toast.success("Recenzija je uspešno dodata");
        setSubmitted(true);
        router.refresh();
      } catch {
        toast.error("Greška pri dodavanju recenzije. Pokušaj ponovo.");
      }
    });
  }

  const displayRating = hoveredRating || rating;

  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold">Ostavi recenziju</h2>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              onMouseEnter={() => setHoveredRating(value)}
              onMouseLeave={() => setHoveredRating(0)}
              className="p-0.5"
            >
              <Star
                className={`h-6 w-6 ${
                  value <= displayRating
                    ? "fill-yellow-500 text-yellow-500"
                    : "text-muted-foreground"
                }`}
              />
            </button>
          ))}
        </div>
        <Textarea
          placeholder="Napiši recenziju (opciono)"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
        />
        <Input
          placeholder="Kontekst, npr. Jam session, mart 2026 (opciono)"
          value={context}
          onChange={(e) => setContext(e.target.value)}
          maxLength={200}
        />
        <Button onClick={handleSubmit} disabled={isPending || rating === 0}>
          {isPending ? "Slanje..." : "Pošalji recenziju"}
        </Button>
      </CardContent>
    </Card>
  );
}
