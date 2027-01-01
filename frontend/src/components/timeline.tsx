"use client";

import type { Category } from "@tripmate/shared";
import type { ReactNode } from "react";
import { clock } from "@/lib/dates";
import { iconOfPlace, wordOfPlace } from "./picture";
import { Icon, icons, RowIcon } from "./ui";

type Place = { id: string; name: string; time: string | null; category?: Category | null; notes?: string | null; visited?: boolean };

/** One day's places on a line: separate cards on phones, rows of one card on computers. `wrap` makes each place a link or a button. */
export function Timeline<T extends Place>({ stops, end, wrap }: { stops: T[]; end: string; wrap: (stop: T, content: ReactNode, className: string) => ReactNode }) {
  return (
    <ol className="flex flex-col gap-2.5 lg:gap-0 lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:px-5 lg:py-1 lg:shadow-card">
      {stops.map((stop) => {
        const time = stop.time ? clock(stop.time).join(" ") : "Any time";
        return (
          <li key={stop.id} className="group flex gap-4">
            <span aria-hidden="true" className="relative flex w-3.5 shrink-0 items-center justify-center">
              <span className="absolute -inset-y-2.5 w-0.5 bg-mint-dark group-first:top-1/2 group-last:bottom-1/2 group-only:hidden lg:inset-y-0" />
              <span className={`relative size-3.5 rounded-full border-2 border-teal ${stop.visited ? "bg-teal" : "bg-ground"} lg:size-2.5 lg:bg-teal`} />
            </span>
            {wrap(
              stop,
              <>
                <span className="w-20 shrink-0 text-[15px] font-medium max-lg:hidden">{time}</span>
                <RowIcon path={iconOfPlace(stop)} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] leading-tight font-bold lg:hidden">{time}</span>
                  <span className="block text-base leading-snug break-words lg:font-bold">{stop.name}</span>
                  <span className="line-clamp-1 text-sm text-muted max-lg:hidden">{stop.notes || wordOfPlace(stop)}</span>
                </span>
                {stop.visited && (
                  <span className="flex items-center gap-1 text-[13px] font-semibold text-good-ink">
                    <Icon path={icons.check} size={15} weight={2.4} />
                    Visited
                  </span>
                )}
                <Icon path={end} size={17} weight={2} />
              </>,
              "flex min-h-15.5 min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-2xl bg-soft px-4 py-2 text-left hover:bg-mint lg:min-h-18 lg:rounded-none lg:bg-transparent lg:px-0 lg:hover:bg-transparent lg:hover:text-teal-ink lg:group-not-last:border-b lg:group-not-last:border-line",
            )}
          </li>
        );
      })}
    </ol>
  );
}
