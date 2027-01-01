"use client";

import { type PointerEvent, type ReactNode, useEffect, useState } from "react";
import { anjunaBeach, goaBeach } from "@/lib/general-photos";
import { Picture } from "./picture";
import { Button, cardStyles, Done, Face, Faces, Icon, icons, Wordmark } from "./ui";

const sections = [
  { id: "plan", label: "Plan" },
  { id: "money", label: "Money" },
  { id: "documents", label: "Documents" },
  { id: "people", label: "People" },
];
const group = ["Arjun", "Meera", "Kabir", "Riya", "Isha", "Dev"];

const Links = ({ className = "" }: { className?: string }) =>
  sections.map(({ id, label }) => (
    <a key={id} href={`#${id}`} className={`flex min-h-11 items-center rounded-full px-5 font-medium hover:bg-soft ${className}`}>
      {label}
    </a>
  ));

/** What the app does, for people on a computer who haven't logged in. Its trips and people are examples. */
export function Website({ open }: { open: (view: "login" | "signup") => void }) {
  return (
    <div data-wide className="hidden lg:block">
      <header className="sticky top-0 z-30 bg-ground">
        <div className="mx-auto flex h-18 max-w-[1320px] items-center justify-between px-12">
          <Wordmark className="text-[26px]" />
          <nav aria-label="What Tripmate does" className="flex">
            <Links />
          </nav>
          <div className="flex gap-1.5">
            <Button look="text" className="text-ink!" onClick={() => open("login")}>
              Log in
            </Button>
            <Button onClick={() => open("signup")}>Create account</Button>
          </div>
        </div>
      </header>

      <div onPointerMove={followPointer} className="relative isolate overflow-clip pt-[clamp(70px,13vh,140px)]">
        <div className="absolute inset-x-0 top-0 -z-10 h-[clamp(600px,96vh,980px)] overflow-clip">
          <Picture photo={goaBeach} art="/art/goa.svg" wide first className="drift absolute! -inset-10" />
          <div className="scrim-side absolute inset-0" />
          {/* The page curves up over the foot of the photo. */}
          <div className="absolute inset-x-0 -bottom-px h-24 rounded-t-[56px] bg-ground" />
        </div>
        <div className="mx-auto flex max-w-[1320px] items-start justify-between gap-10 px-12 text-white">
          <div className="appear">
            <h1 className="text-[clamp(56px,6vw,84px)] leading-none font-bold tracking-[-0.035em]">Where to next?</h1>
            <p className="mt-5 max-w-[24ch] text-[26px] leading-[1.3] font-medium">Plan your trips, bring your friends and keep everything together.</p>
            <div className="mt-8 flex items-center gap-3">
              <Button className="min-h-14! px-9! text-lg!" onClick={() => open("signup")}>
                Create account
                <Icon path={icons.arrow} size={21} weight={2} />
              </Button>
              <Button look="text" className="min-h-14! text-lg! text-white! hover:bg-white/15" onClick={() => open("login")}>
                Log in
              </Button>
            </div>
          </div>
          <div className="glass appear mt-4 flex items-center gap-6 rounded-[32px] px-8 py-5 [animation-delay:.25s]">
            <p className="text-[17px] leading-tight font-semibold">
              Goa trip starts in
              <span className="mt-1 block">
                <span className="text-[34px] font-bold">14</span> <span className="text-2xl">days</span>
              </span>
            </p>
            <span className="h-14 w-px bg-white/35" />
            <Faces names={group} size="size-13 text-lg" />
          </div>
        </div>
        <ExampleTrip />
      </div>

      <div className="mx-auto grid max-w-[1320px] grid-cols-2 gap-6 px-8 pt-4">
        <Feature id="plan" title="Plan together" text="Build your itinerary day by day, and share one plan everyone can follow." photo={goaBeach} focus="0% 90%">
          <CardTitle action="Add place">Itinerary</CardTitle>
          <div className="relative">
            <span className="scroll-draw absolute top-6 bottom-6 left-[5px] w-0.5 bg-teal" />
            <ol>
              {days.slice(0, 3).map((day) => (
                <li key={day.date} className="relative flex items-center gap-4 not-last:border-b not-last:border-line">
                  <span className="size-3 shrink-0 rounded-full border-2 border-white bg-teal" />
                  <span className="shrink-0 py-4 font-semibold whitespace-nowrap">{day.date}</span>
                  <span className="text-teal-ink">
                    <Icon path={day.icon} size={23} />
                  </span>
                  <span className="leading-tight">{day.what}</span>
                </li>
              ))}
            </ol>
          </div>
        </Feature>
        <Feature id="money" title="Split shared costs" text="Add a cost once. Friends pay you directly, and you see who still owes.">
          <ExampleCost />
        </Feature>
        <Feature id="documents" title="Keep tickets handy" text="Store tickets and bookings with the trip. They open even without signal." photo={anjunaBeach} focus="50% 42%">
          <CardTitle action="Add">Documents</CardTitle>
          <ul className="divide-y divide-line">
            {[
              { icon: icons.plane, name: "Flight to Goa", note: "22 Jan • 2 tickets" },
              { icon: icons.bed, name: "Villa booking", note: "22–26 Jan • Saved offline" },
              { icon: icons.id, name: "ID cards", note: "3 of 6 ready" },
            ].map((item) => (
              <li key={item.name} className="flex items-center gap-4 py-3">
                <span className="text-teal-ink">
                  <Icon path={item.icon} size={25} />
                </span>
                <span className="flex-1 leading-snug">
                  <span className="block font-semibold">{item.name}</span>
                  <span className="text-sm text-muted">{item.note}</span>
                </span>
                <Icon path={icons.next} size={17} weight={2} />
              </li>
            ))}
          </ul>
        </Feature>
        <Feature id="people" title="Invite your friends" text="Share one link in your group chat. They say “I’m in” without an account, and you approve them." photo={goaBeach} focus="100% 30%">
          <CardTitle>Invite to Goa trip</CardTitle>
          <p className="flex items-center gap-3.5 rounded-xl border border-line bg-soft px-4 py-3">
            <span className="text-teal-ink">
              <Icon path={icons.link} />
            </span>
            <span className="flex-1">Your invite link</span>
            <Icon path={icons.copy} size={21} />
          </p>
          <div className="mt-5 flex items-center justify-between gap-3">
            <Faces names={group} size="size-11 text-base" />
            <span className="invite rounded-full bg-mint px-4 whitespace-nowrap py-2.5 font-semibold">I’m in</span>
          </div>
        </Feature>
      </div>

      <div className="mx-auto max-w-[1320px] px-8 py-8">
        <section className="scroll-in relative isolate flex items-center justify-between gap-10 overflow-clip rounded-[32px] bg-linear-to-r from-[#eff8f8] to-mint px-16 py-14">
          <span className="absolute -right-20 -bottom-60 -z-10 size-[30rem] rounded-full bg-mint-dark/60" />
          <span className="absolute right-60 -bottom-72 -z-10 size-[26rem] rounded-full bg-mint-dark/35" />
          <div>
            <h2 className="text-[40px] leading-tight font-bold tracking-[-0.025em]">Ready for your next trip?</h2>
            <p className="mt-1.5 text-xl">Bring your plans, people and payments together on Tripmate.</p>
          </div>
          <Button className="min-h-15! shrink-0 px-9! text-lg!" onClick={() => open("signup")}>
            Create account
            <Icon path={icons.arrow} size={21} weight={2} />
          </Button>
        </section>
      </div>
      <footer className="mx-auto max-w-[1320px] px-12 pb-8">
        <div className="flex items-center justify-between border-t border-line pt-5">
          <Wordmark className="text-2xl" />
          <p className="text-sm text-muted">Trips and people shown here are examples.</p>
          <nav aria-label="Sections" className="flex">
            <Links className="px-4!" />
          </nav>
        </div>
      </footer>
    </div>
  );
}

/** The photo drifts a little with the mouse. */
function followPointer(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--drift-x", String((event.clientX - box.left) / box.width - 0.5));
  event.currentTarget.style.setProperty("--drift-y", String((event.clientY - box.top) / box.height - 0.5));
}

const days = [
  { date: "22 Jan", day: "Fri", what: "Arrive in Goa", icon: icons.plane },
  { date: "23 Jan", day: "Sat", what: "Beaches and cafés", icon: icons.beach },
  { date: "24 Jan", day: "Sun", what: "North Goa forts", icon: icons.camera },
  { date: "25 Jan", day: "Mon", what: "Boat trip at sunset", icon: icons.boat },
  { date: "26 Jan", day: "Tue", what: "Fly home", icon: icons.plane },
];

/** A look at the app itself, lying over the photo. */
function ExampleTrip() {
  const menu = [
    { label: "Plan", icon: icons.calendar },
    { label: "Money", icon: icons.wallet },
    { label: "Documents", icon: icons.file },
    { label: "To do", icon: icons.tick },
    { label: "People", icon: icons.people },
  ];
  return (
    <div className="appear mx-auto mt-[clamp(64px,11vh,120px)] max-w-[1120px] px-8 pb-20 [animation-delay:.45s]">
      <div className="grid grid-cols-[170px_1fr] gap-7 rounded-[32px] bg-ground p-7 shadow-lift">
        <div>
          <Wordmark className="px-3 text-2xl" />
          <ul className="mt-5 flex flex-col gap-1.5">
            {menu.map(({ label, icon }, i) => (
              <li key={label} className={`flex min-h-12 items-center gap-3.5 rounded-xl px-3.5 ${i === 0 ? "bg-mint font-bold" : "font-medium"}`}>
                <Icon path={icon} />
                {label}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="flex items-center gap-6">
            <Picture photo={goaBeach} art="/art/goa.svg" focus="80% 50%" className="h-23 w-36 rounded-2xl" />
            <p className="flex-1 text-lg">
              <span className="block text-3xl font-bold tracking-[-0.02em]">Goa</span>
              22–26 Jan
            </p>
            <Faces names={group} size="size-12 text-lg" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-5">
            <div className={`p-5 ${cardStyles}`}>
              <p className="text-lg font-bold">Trip timeline</p>
              <ol className="mt-2">
                {days.map(({ date, day, what, icon }, i) => (
                  <li key={date} className="group relative flex items-center gap-4 py-2.5">
                    <span className="absolute inset-y-0 left-[5px] w-0.5 bg-line group-first:top-1/2 group-last:bottom-1/2" />
                    <span className={`relative size-3 shrink-0 rounded-full ${i === 0 ? "bg-teal" : "bg-edge"}`} />
                    <span className="w-22 text-[15px] font-semibold">
                      {day}, {date}
                    </span>
                    <span className="text-teal-ink">
                      <Icon path={icon} size={21} />
                    </span>
                    <span className="text-[15px]">{what}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className={`p-5 ${cardStyles}`}>
              <p className="text-lg font-bold">Pending actions</p>
              <ul className="mt-3.5 flex flex-col gap-2.5">
                {[
                  { icon: icons.card, title: "Confirm Meera’s payment", note: "₹6,000 for the villa" },
                  { icon: icons.plane, title: "Book return flights", note: "Due 10 January" },
                  { icon: icons.id, title: "Get IDs ready", note: "3 of 6 ready" },
                ].map((item) => (
                  <li key={item.title} className="flex items-center gap-4 rounded-xl bg-soft px-4 py-3">
                    <span className="text-teal-ink">
                      <Icon path={item.icon} size={25} />
                    </span>
                    <span className="flex-1 leading-snug">
                      <span className="block font-semibold">{item.title}</span>
                      <span className="text-sm text-muted">{item.note}</span>
                    </span>
                    <Icon path={icons.next} size={17} weight={2} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** One thing the app does: a few words, and a small piece of the app that shows it. */
function Feature({ id, title, text, photo, focus, children }: { id: string; title: string; text: string; photo?: typeof goaBeach; focus?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-in relative isolate grid min-h-90 scroll-mt-24 grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-start gap-6 overflow-clip rounded-[32px] bg-linear-to-br from-[#eff8f8] to-[#cdebe8] p-8 pr-6">
      {photo && <Picture photo={photo} art="/art/goa.svg" focus={focus} className="absolute! inset-x-0 bottom-0 -z-10 h-2/5 mask-t-from-20%" />}
      <div>
        <h2 className="text-[34px] leading-[1.08] font-bold tracking-[-0.025em]">{title}</h2>
        <p className="mt-3.5 text-lg leading-[1.4]">{text}</p>
      </div>
      <div className="self-center rounded-2xl bg-ground p-5 shadow-lift">{children}</div>
    </section>
  );
}

const CardTitle = ({ action, children }: { action?: string; children: ReactNode }) => (
  <p className="mb-3 flex min-h-9 items-center justify-between text-lg font-bold">
    {children}
    {action && (
      <span className="flex items-center gap-1.5 rounded-full bg-mint px-3.5 py-1.5 text-sm font-semibold">
        <Icon path={icons.plus} size={16} weight={2} />
        {action}
      </span>
    )}
  </p>
);

/** A shared cost where one friend's payment gets confirmed by itself. */
function ExampleCost() {
  const [confirmed, setConfirmed] = useState(true);
  useEffect(() => {
    // Phones never see this, and some people ask their device for less motion.
    if (!matchMedia("(min-width: 64rem) and (prefers-reduced-motion: no-preference)").matches) return;
    const timer = setInterval(() => setConfirmed((now) => !now), 2600);
    return () => clearInterval(timer);
  }, []);
  const paid = confirmed ? 30000 : 24000;
  return (
    <>
      <p className="text-lg font-bold">Trip expenses</p>
      <p className="mt-2 text-lg">
        <b className="text-[26px] font-bold tracking-[-0.02em]">₹{paid.toLocaleString("en-IN")}</b> of ₹36,000
      </p>
      <div className="mt-3 mb-3 flex items-center gap-4">
        <span className="h-3.5 flex-1 overflow-hidden rounded-full bg-mint-dark">
          <span className="scroll-fill block h-full rounded-full bg-teal transition-[width] duration-700" style={{ width: `${paid / 360}%` }} />
        </span>
        <span className="text-[15px]">{Math.round(paid / 360)}% paid</span>
      </div>
      <ul className="divide-y divide-line">
        {[
          { name: "Arjun", done: true },
          { name: "Meera", done: confirmed },
        ].map(({ name, done }) => (
          <li key={name} className="flex min-h-16 items-center gap-3.5">
            <Face name={name} className="size-10 text-base" />
            <span className="flex-1 font-semibold">{name}</span>
            <span className="text-[15px]">{done ? "Paid ₹6,000" : "Says paid"}</span>
            {done ? (
              <Done label="Confirmed" />
            ) : (
              <span className="text-amber-ink">
                <Icon path={icons.clock} size={22} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
