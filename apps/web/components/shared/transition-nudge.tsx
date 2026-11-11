"use client";

import { useEffect, useState } from "react";

const NUDGE_INTERVAL_MS = 300;

/**
 * Zaobilaznica za grešku u React-u koji Next 15.5 nosi u sebi
 * (19.2.0-canary-0bdb9206-20250818, facebook/react#35399).
 *
 * Posle server akcije sa revalidatePath, ili posle navigacije, React ponekad
 * propusti znak da su novi podaci stigli. Tranzicija tada ostaje da čeka
 * zauvek: server je odgovorio, ali ekran pokazuje staro stanje, a dugmad
 * vezana za `isPending` ostaju onemogućena. Dešava se povremeno i samo u
 * produkcijskom buildu.
 *
 * Bilo koja promena stanja na istom React korenu tera React da ponovo proba
 * zaostale tranzicije. Ova komponenta zato menja sopstveno stanje nekoliko
 * puta u sekundi dok je kartica vidljiva. Ne crta ništa.
 *
 * Ukloniti kad se Next podigne na verziju čiji React sadrži ispravku
 * (facebook/react#35518) i kad se potvrdi da se zastoj više ne javlja.
 */
export function TransitionNudge() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") setTick((t) => (t + 1) % 1_000_000);
    }, NUDGE_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  return null;
}
