"use client";

import type { Photo } from "@tripmate/shared";
import type { ReactNode } from "react";
import { clock } from "@/lib/dates";
import { artOfPlace, kindOfPlace, photoOfPlace, Picture } from "./picture";
import { Icon, icons } from "./ui";

type Place = { id: string; name: string; time: string | null; photo: Photo | null; visited?: boolean };

/** One day's places, with their times down the side. `wrap` makes each place a link or a button. */
export function Timeline<T extends Place>({ stops, tripPhoto, end, wrap }: { stops: T[]; tripPhoto: Photo | null; end: string; wrap: (stop: T, content: ReactNode, className: string) => ReactNode }) {
  return (
    <ol className="flex flex-col">
      {stops.map((stop) => {
        const kind = kindOfPlace(stop.name);
        const [time, half] = stop.time ? clock(stop.time) : ["Any", "time"];
        return (
          <li key={stop.id} className="group flex min-h-24 gap-3">
            <p className="w-12.5 shrink-0 pt-3 text-right text-sm leading-[1.3] font-semibold">
              {time} <span className="block text-xs font-medium text-muted">{half}</span>
            </p>
            <span aria-hidden="true" className="relative w-3.5 shrink-0">
              <span className="absolute inset-y-0 left-1.5 w-0.5 bg-trail group-first:top-5.5 group-last:bottom-auto group-last:h-5.5 group-only:hidden" />
              <span className={`absolute top-4 left-0 size-3.5 rounded-full border-[3px] border-ground outline-[1.5px] outline-gold ${stop.visited ? "bg-night" : "bg-gold"}`} />
            </span>
            {wrap(
              stop,
              <>
                <Picture photo={photoOfPlace(stop, tripPhoto)} art={artOfPlace(stop.name)} small className="h-20 w-18.5 rounded-[18px] xl:w-32" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base leading-tight font-semibold break-words">{stop.name}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
                    <Icon path={stop.visited ? icons.check : kind.icon} size={15} />
                    {stop.visited ? "Visited" : kind.word}
                  </span>
                </span>
                <span className="text-muted">
                  <Icon path={end} size={18} />
                </span>
              </>,
              "mb-4 flex min-w-0 flex-1 cursor-pointer items-center gap-3 self-start rounded-[18px] text-left",
            )}
          </li>
        );
      })}
    </ol>
  );
}
