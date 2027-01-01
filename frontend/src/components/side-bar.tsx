"use client";

import type { Trip } from "@tripmate/shared";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useMe, useTrip } from "@/lib/api";
import { pillDates } from "@/lib/dates";
import { artOfCover, Picture } from "./picture";
import { Icon, icons, initialOf } from "./ui";

/** How to get around on computers, in place of the phone's bottom bar. */
export function SideBar() {
  const { id } = useParams<{ id?: string }>();
  const path = usePathname();
  const { me } = useMe();
  return (
    <nav aria-label="Main" className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col gap-1 overflow-y-auto bg-night px-4 py-8 text-white max-lg:hidden">
      <Link href="/" className="mb-6 self-start rounded-lg px-3 text-[17px] font-semibold tracking-[0.14em]">
        TRIPMATE
      </Link>
      <Item href="/" icon={icons.case} label="My trips" />
      <Item href="/trips/new" icon={icons.plus} label="Add a trip" />
      {id && <TripItems id={id} />}
      <div className="mt-auto border-t border-night-line pt-4">
        <Link href="/profile" aria-label="Your profile" className="flex min-h-13 items-center gap-3 rounded-2xl px-3 hover:bg-night-soft aria-[current]:bg-night-soft" aria-current={path === "/profile" ? "page" : undefined}>
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-cream text-sm font-semibold text-ink">
            {me.data ? initialOf(me.data.name) : <Icon path={icons.person} size={18} />}
          </span>
          <span className="truncate text-[15px] font-semibold">{me.data?.name ?? "Profile"}</span>
        </Link>
      </div>
    </nav>
  );
}

function TripItems({ id }: { id: string }) {
  const { data: trip } = useTrip(id);
  if (!trip) return null;
  const at = `/trips/${id}`;
  return (
    <div className="mt-5 flex flex-col gap-1 border-t border-night-line pt-5">
      <ThisTrip trip={trip} />
      <Item href={at} icon={icons.calendar} label="Plan" />
      <Item href={`${at}/money`} icon={icons.rupee} label="Money" within badge={trip.toConfirm} badgeNote="to confirm" />
      <Item href={`${at}/documents`} icon={icons.file} label="Documents" />
      <Item href={`${at}/todo`} icon={icons.list} label="To do" />
      <Item href={`${at}/people`} icon={icons.people} label="People" badge={trip.asking} badgeNote="asking to join" />
    </div>
  );
}

const ThisTrip = ({ trip }: { trip: Trip }) => (
  <div className="mb-2 flex items-center gap-3 px-3">
    <Picture photo={trip.photo} art={artOfCover(trip.cover)} small className="size-11 rounded-2xl" />
    <div className="min-w-0">
      <p className="truncate text-[15px] font-semibold">{trip.place}</p>
      <p className="text-[13px] text-night-muted">{pillDates(trip) || "No dates yet"}</p>
    </div>
  </div>
);

/** `within` also marks the item on the pages under its address, such as one cost. */
function Item({ href, icon, label, within = false, badge = 0, badgeNote }: { href: string; icon: string; label: string; within?: boolean; badge?: number; badgeNote?: string }) {
  const path = usePathname();
  const current = path === href || (within && path.startsWith(`${href}/`));
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={`flex min-h-11.5 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold ${current ? "bg-night-soft text-glow" : "text-night-muted hover:bg-night-soft hover:text-white"}`}
    >
      <Icon path={icon} size={20} />
      {label}
      {badge > 0 && (
        <span className="ml-auto h-5.5 min-w-5.5 rounded-full bg-gold px-1.5 text-center text-xs leading-5.5 font-bold text-ink">
          {badge}
          <span className="sr-only"> {badgeNote}</span>
        </span>
      )}
    </Link>
  );
}
