"use client";

import type { Trip } from "@tripmate/shared";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useMe, useTrip, useTrips } from "@/lib/api";
import { pillDates, today } from "@/lib/dates";
import { useSession } from "@/lib/session";
import { artOfCover, Picture } from "./picture";
import { Face, Icon, icons, Strip, Wordmark } from "./ui";

type Section = { label: string; icon: string; railIcon?: string; href: string; badge?: number; badgeNote?: string };
const sectionsOf = (trip: Trip): Section[] => {
  const at = `/trips/${trip.id}`;
  return [
    { label: "Plan", icon: icons.calendar, railIcon: icons.map, href: at },
    { label: "Money", icon: icons.wallet, href: `${at}/money`, badge: trip.toConfirm, badgeNote: "to confirm" },
    { label: "Documents", icon: icons.file, href: `${at}/documents` },
    { label: "To do", icon: icons.tick, href: `${at}/todo` },
    { label: "People", icon: icons.people, href: `${at}/people`, badge: trip.asking, badgeNote: "asking to join" },
  ];
};
/** The plan's address is the start of every other one, so only it must match exactly. */
const isOpen = (section: Section, path: string) => path === section.href || (section.label === "Plan" ? path === `${section.href}/edit` : path.startsWith(`${section.href}/`));

export const nextTrip = (trips: Trip[] | undefined) => trips?.find((t) => t.endDate && t.endDate >= today());

/** What waits for the organiser: payments to check and friends to approve. */
export const waitingOn = (trip: Trip) => [
  ...(trip.toConfirm > 0 ? [{ icon: icons.card, title: trip.toConfirm === 1 ? "1 payment to confirm" : `${trip.toConfirm} payments to confirm`, href: `/trips/${trip.id}/money`, place: trip.place }] : []),
  ...(trip.asking > 0 ? [{ icon: icons.people, title: trip.asking === 1 ? "1 friend wants to join" : `${trip.asking} friends want to join`, href: `/trips/${trip.id}/people`, place: trip.place }] : []),
];

/** How to get around on computers: a bar on top, icons down the side, and a trip's own sections beside them. */
export function Shell({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id?: string }>();
  const path = usePathname();
  const { data: trips } = useTrips();
  const { data: opened } = useTrip(id);
  const trip = id ? opened : nextTrip(trips);
  const sections = trip ? sectionsOf(trip) : [];
  const rail = (current: boolean) => `relative flex size-11 items-center justify-center rounded-xl ${current ? "bg-mint" : "hover:bg-soft"}`;
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-1 border-b border-line bg-ground px-5 max-lg:hidden">
        <Link href="/" className="mr-auto rounded-lg px-1.5">
          <Wordmark className="text-[22px]" />
        </Link>
        <Search trips={trips ?? []} />
        <Alerts />
        <Account />
      </header>
      <nav aria-label="Main" className="fixed top-16 bottom-0 left-0 z-20 flex w-18 flex-col items-center gap-2 border-r border-line bg-ground pt-4 max-lg:hidden">
        <Link href="/" aria-label="My trips" title="My trips" aria-current={path === "/" ? "page" : undefined} className={rail(path === "/")}>
          <Icon path={icons.home} />
        </Link>
        {sections.map((section) => (
          <Link
            key={section.label}
            href={section.href}
            title={`${trip!.place}: ${section.label}`}
            aria-label={`${trip!.place}: ${section.label}`}
            // Inside a trip the same links stand beside these with their names, so keyboards and screen readers use those.
            {...(id ? { "aria-hidden": true, tabIndex: -1 } : {})}
            className={rail(isOpen(section, path))}
          >
            <Icon path={section.railIcon ?? section.icon} />
            {!!section.badge && <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full border-2 border-ground bg-teal" />}
          </Link>
        ))}
      </nav>
      {id && (
        <nav aria-label={trip ? trip.place : "Trip"} className="fixed top-16 bottom-0 left-18 z-20 flex w-46 flex-col gap-1 border-r border-line bg-ground px-3 pt-6 max-lg:hidden">
          {trip && (
            <div className="mb-4 flex items-center gap-2.5 px-1">
              <Picture photo={trip.photo} art={artOfCover(trip.cover)} small className="size-10 rounded-xl" />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold">{trip.place}</p>
                <p className="truncate text-[13px] text-muted">{pillDates(trip) || "No dates yet"}</p>
              </div>
            </div>
          )}
          {sections.map((section) => (
            <Link
              key={section.label}
              href={section.href}
              aria-current={isOpen(section, path) ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] ${isOpen(section, path) ? "bg-mint font-bold" : "font-medium hover:bg-soft"}`}
            >
              <Icon path={section.icon} size={20} />
              {section.label}
              <Badge section={section} className="ml-auto" />
            </Link>
          ))}
        </nav>
      )}
      <div className={`lg:pt-16 ${id ? "lg:pl-64" : "lg:pl-18"}`}>{children}</div>
    </>
  );
}

const Badge = ({ section: { badge, badgeNote }, className }: { section: Section; className: string }) =>
  !!badge && (
    <span className={`h-5 min-w-5 rounded-full bg-navy px-1.5 text-center text-xs leading-5 font-bold text-white ${className}`}>
      {badge}
      <span className="sr-only"> {badgeNote}</span>
    </span>
  );

/** The top of the main screens on phones. `over` is for when it lies on a photo. */
export function PhoneTop({ back, over = false, children }: { back?: boolean; over?: boolean; children?: ReactNode }) {
  return (
    <header className={`relative z-10 flex min-h-11 items-center lg:hidden ${over ? "text-white" : ""}`}>
      <Link href="/" aria-label={back ? "Tripmate, back to my trips" : undefined} className="mr-auto -ml-1 flex min-h-11 items-center gap-1 rounded-lg pr-2">
        {back && <Icon path={icons.back} size={21} weight={2} />}
        <Wordmark />
      </Link>
      {children}
      <Alerts />
      <Link href="/profile" aria-label="Your profile" className="-mr-2 flex size-11 items-center justify-center rounded-full hover:bg-black/5">
        <Icon path={icons.person} size={24} />
      </Link>
    </header>
  );
}

/** A trip's sections on phones. */
export function TripBar({ trip }: { trip: Trip }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto flex h-19 max-w-xl items-center gap-0.5 px-2">
        {sectionsOf(trip).map((section) => (
          <Link
            key={section.label}
            href={section.href}
            replace
            aria-current={isOpen(section, path) ? "page" : undefined}
            className={`relative flex h-15 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-xs ${isOpen(section, path) ? "bg-mint font-bold" : "font-medium hover:bg-soft"}`}
          >
            <Icon path={section.label === "Money" ? icons.rupee : section.icon} weight={isOpen(section, path) ? 2 : 1.6} />
            {section.label}
            <Badge section={section} className="absolute top-0.5 left-1/2 ml-2.5" />
          </Link>
        ))}
      </div>
    </nav>
  );
}

const menuStyles = "w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-3 text-ink shadow-lift";
const barButton = "relative flex size-11 cursor-pointer items-center justify-center rounded-full hover:bg-black/5";
const hide = (id: string) => document.getElementById(id)?.hidePopover();

/** The bell: everything that waits for the organiser, across all trips. */
function Alerts() {
  const id = useId();
  const { data: trips } = useTrips();
  const waiting = trips?.flatMap(waitingOn) ?? [];
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={waiting.length > 0 ? "Waiting for you" : "Nothing waiting for you"} className={barButton}>
        <Icon path={icons.bell} size={24} />
        {waiting.length > 0 && <span className="absolute top-2 right-2 size-3 rounded-full border-2 border-white bg-teal" />}
      </button>
      <div id={id} popover="auto" className={menuStyles}>
        <p className="px-1 pb-2 font-bold">Waiting for you</p>
        {waiting.length === 0 && <p className="px-1 pb-1 text-[15px] text-muted">Nothing right now. Payments to confirm and friends who want to join show here.</p>}
        <div className="flex flex-col gap-2">
          {waiting.map(({ place, ...item }) => (
            <Strip key={item.href} {...item} note={place} onClick={() => hide(id)} />
          ))}
        </div>
      </div>
    </>
  );
}

function Account() {
  const id = useId();
  const { me } = useMe();
  const { signOut } = useSession();
  const row = "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] font-medium hover:bg-soft";
  return (
    <>
      <button type="button" popoverTarget={id} aria-label="Your account" className="ml-2 flex cursor-pointer items-center gap-2 rounded-full p-1 hover:bg-black/5">
        {me.data ? <Face name={me.data.name} className="size-9 text-sm" /> : <Icon path={icons.person} />}
        <Icon path={icons.down} size={16} weight={2} />
      </button>
      <div id={id} popover="auto" className={`${menuStyles} w-60!`}>
        {me.data && <p className="truncate px-3 pt-1 pb-2 font-bold">{me.data.name}</p>}
        <Link href="/profile" onClick={() => hide(id)} className={row}>
          <Icon path={icons.person} size={20} />
          Profile
        </Link>
        <button type="button" onClick={signOut} className={row}>
          <Icon path={icons.logout} size={20} />
          Log out
        </button>
      </div>
    </>
  );
}

/** Finds a trip by its place or name. */
function Search({ trips }: { trips: Trip[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [text, setText] = useState("");
  const wanted = text.trim().toLowerCase();
  const found = trips.filter((t) => `${t.place} ${t.name ?? ""}`.toLowerCase().includes(wanted));
  // A click outside closes it. Escape already does.
  useEffect(() => {
    const box = dialog.current;
    const onClick = (e: MouseEvent) => e.target === box && box?.close();
    box?.addEventListener("click", onClick);
    return () => box?.removeEventListener("click", onClick);
  }, []);
  const open = (trip: Trip) => {
    dialog.current?.close();
    router.push(`/trips/${trip.id}`);
  };
  return (
    <>
      <button type="button" aria-label="Search your trips" onClick={() => dialog.current?.showModal()} className={barButton}>
        <Icon path={icons.search} size={23} />
      </button>
      <dialog
        ref={dialog}
        aria-label="Search your trips"
        onClose={() => setText("")}
        className="mx-auto mt-24 w-full max-w-lg rounded-2xl bg-white text-ink shadow-lift"
      >
        <form
          className="p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (found[0]) open(found[0]);
          }}
        >
          <label className="flex items-center gap-3 px-2">
            <Icon path={icons.search} />
            <span className="sr-only">Trip</span>
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Search your trips" className="h-11 flex-1 text-[17px] outline-none! placeholder:text-muted" />
          </label>
          <ul className="mt-2 max-h-96 overflow-y-auto border-t border-line pt-2">
            {found.map((trip) => (
              <li key={trip.id}>
                <button type="button" onClick={() => open(trip)} className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 text-left hover:bg-soft">
                  <Picture photo={trip.photo} art={artOfCover(trip.cover)} small className="size-11 rounded-xl" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{trip.place}</span>
                    <span className="block truncate text-sm text-muted">{[trip.name, pillDates(trip) || "No dates yet"].filter(Boolean).join(", ")}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {found.length === 0 && <p className="p-2 text-[15px] text-muted">No trip matches.</p>}
        </form>
      </dialog>
    </>
  );
}
