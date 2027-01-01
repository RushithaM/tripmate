"use client";

import { type ReactNode, useEffect, useState } from "react";
import { exampleDay, welcomePlaces } from "@/lib/general-photos";
import { Picture } from "./picture";
import { Bar, Button, Icon, icons, Initial, Pill } from "./ui";

const sections = [
  { id: "plan", label: "Plan" },
  { id: "money", label: "Money" },
  { id: "friends", label: "Friends" },
  { id: "documents", label: "Documents" },
];
const goa = welcomePlaces.find((place) => place.name === "Goa")!;
const ladakh = welcomePlaces.find((place) => place.name === "Ladakh")!;
/** The same photo at a size that fills a wide screen. */
const wide = { ...ladakh.photo, url: ladakh.photo.url.replace("/1280px-", "/1920px-") };

/** The top of the website, shown on computers only. */
export function WebsiteLinks({ open }: { open: (view: "login" | "signup") => void }) {
  return (
    <>
      <nav aria-label="What Tripmate does" className="hidden gap-2 lg:flex">
        {sections.map(({ id, label }) => (
          <a key={id} href={`#${id}`} className="flex min-h-11 items-center rounded-full px-3.5 font-medium hover:bg-soft">
            {label}
          </a>
        ))}
      </nav>
      <div className="hidden gap-1.5 lg:flex">
        <Button look="text" className="text-ink!" onClick={() => open("login")}>
          Log in
        </Button>
        <Button look="dark" onClick={() => open("signup")}>
          Create account
        </Button>
      </div>
    </>
  );
}

/** What the app does, for people on a computer who haven't logged in. Its trips and people are examples. */
export function Website({ join }: { join: () => void }) {
  return (
    <div className="hidden lg:block">
      <Section id="plan">
        <Words
          title={
            <>
              Each day,
              <br />
              hour by <em>hour</em>
            </>
          }
          text="Add places with a time, and they line up into a day everyone can follow."
          facts={[
            [icons.map, "Open any place in Google Maps"],
            [icons.check, "Mark places as visited while you travel"],
            [icons.save, "Open the plan without internet"],
          ]}
        />
        <div className="rounded-[40px] bg-white px-9 pt-8 pb-9 shadow-[0_24px_60px_rgb(74_52_20/0.1)]">
          <p className="mb-6 flex items-baseline justify-between gap-4">
            <span className="text-2xl font-medium tracking-[-0.02em]">Goa, day 1</span>
            <span className="text-[15px] text-muted">Example trip</span>
          </p>
          <div className="relative">
            <span className="scroll-draw absolute top-9 bottom-9 left-[75px] w-0.5 bg-gold" />
            <ol className="relative flex flex-col gap-5.5">
              {exampleDay.map((stop) => (
                <li key={stop.name} className="scroll-in flex items-center gap-4.5">
                  <span className="w-[50px] shrink-0 text-[15px] font-semibold">{stop.time}</span>
                  <span className="size-4 shrink-0 rounded-full border-4 border-white bg-gold" />
                  <Picture photo={stop.photo} art={stop.art} small className="h-19 w-23 rounded-[20px]" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold">{stop.name}</span>
                    <span className="block text-[15px] text-muted">{stop.kind}</span>
                  </span>
                  {stop.visited && <Pill look="good">Visited</Pill>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      <Section id="money" className="rounded-tr-[220px] rounded-bl-[220px] bg-night text-white" flip>
        <ExampleCost />
        <Words
          dark
          title={
            <>
              Know who has <em>paid</em>
            </>
          }
          text="Add a shared cost once. Friends pay your UPI ID directly, then tap “I’ve paid”. You check your bank app and confirm."
          facts={[
            [icons.sure, "Tripmate never holds the money"],
            [icons.bell, "Send a WhatsApp reminder to anyone who hasn’t paid"],
          ]}
        />
      </Section>

      <Section id="friends">
        <Words
          title={
            <>
              One link brings
              <br />
              everyone <em>along</em>
            </>
          }
          text="Share the trip in your group chat. Friends open it and tap “I’m in”. They don’t need an account."
          facts={[
            [icons.link, "Cancel the link whenever you like"],
            [icons.lock, "You approve each person before they join"],
          ]}
        />
        <div className="flex flex-col items-end gap-5.5">
          <p className="scroll-in rounded-[26px] rounded-br-md bg-night px-5.5 py-4 text-[17px] text-white">Goa is happening! Tap to join the trip</p>
          <div className="scroll-in w-full max-w-[440px] rounded-[44px] bg-white p-3.5 shadow-[0_24px_60px_rgb(74_52_20/0.12)]">
            <Picture photo={goa.photo} art={goa.art} focus={goa.focus} className="h-[250px] w-full rounded-[32px_120px_32px_120px]" />
            <div className="flex items-center justify-between gap-3 pt-4.5 pr-2.5 pb-2 pl-3.5">
              <span>
                <span className="block text-[22px] font-medium">Goa</span>
                <span className="block text-[15px] text-muted">4 days with friends</span>
              </span>
              <span className="invite rounded-full bg-gold px-6.5 py-3.5 font-semibold">I’m in</span>
            </div>
          </div>
          <div className="flex items-center gap-4 self-start">
            <span className="flex -space-x-3">
              {["Arjun", "Kabir", "Meera", "Riya"].map((name) => (
                <span key={name} className="scroll-pop rounded-full border-4 border-ground">
                  <Initial name={name} />
                </span>
              ))}
            </span>
            <span className="text-[17px] font-semibold">5 going, with you</span>
          </div>
        </div>
      </Section>

      <Section id="documents" className="overflow-clip bg-cream" flip>
        <div aria-hidden="true" className="relative h-[440px]">
          <Paper icon={icons.file} title="Travel plan" note="PDF, for everyone" className="top-19 -translate-x-[165px] -rotate-9" />
          <Paper icon={icons.bed} title="Hotel" note="4 days" className="top-19 translate-x-[165px] rotate-9 items-end text-right" />
          <Paper icon={icons.train} title="Train to Goa" note="4 tickets" className="top-9 -rotate-1" />
        </div>
        <Words
          title={
            <>
              Tickets and bookings,
              <br />
              ready at the <em>gate</em>
            </>
          }
          text="Keep train tickets and hotel bookings with the trip, and choose who can open each one."
          facts={[
            [icons.lock, "Files stay private to your trip"],
            [icons.save, "Saved on your phone for when there is no signal"],
            [icons.list, "A to-do list shows who is doing what"],
          ]}
        />
      </Section>

      <section className="p-6">
        <div className="relative h-[640px] overflow-clip rounded-[56px_220px_56px_220px] bg-night text-center text-white">
          <Picture photo={wide} art={ladakh.art} focus="50% 62%" className="scroll-settle absolute inset-0" />
          <div className="absolute inset-0 bg-linear-to-b from-[rgb(6_24_21/0.78)] via-[rgb(6_24_21/0.5)] to-transparent" />
          <div className="relative flex flex-col items-center gap-7.5 pt-21">
            <h2 className={`${titleStyles} [&_em]:text-glow-soft`}>
              The road is better
              <br />
              with <em>friends</em>
            </h2>
            <Button className="px-7!" onClick={join}>
              Create account
              <Icon path={icons.arrow} size={18} weight={2} />
            </Button>
          </div>
        </div>
      </section>
      <footer className="mx-auto flex min-h-24 max-w-[1240px] items-center justify-between gap-6 px-12">
        <p className="text-[17px] font-semibold tracking-[0.14em]">TRIPMATE</p>
        <p className="text-[15px] text-muted">Add Tripmate to your phone’s Home Screen from your browser. Trips shown here are examples.</p>
      </footer>
    </div>
  );
}

const titleStyles = "text-[clamp(34px,4vw,56px)] leading-[1.1] font-medium tracking-[-0.028em]";

const Section = ({ id, className = "", flip = false, children }: { id: string; className?: string; flip?: boolean; children: ReactNode }) => (
  <section id={id} className={`py-32 ${className}`}>
    <div className={`mx-auto grid max-w-[1240px] items-center gap-[clamp(40px,7vw,104px)] px-12 ${flip ? "grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"}`}>{children}</div>
  </section>
);

function Words({ title, text, facts, dark = false }: { title: ReactNode; text: string; facts: [icon: string, text: string][]; dark?: boolean }) {
  return (
    <div className="scroll-in flex max-w-[500px] flex-col gap-5.5">
      <h2 className={`${titleStyles} ${dark ? "[&_em]:text-glow" : "[&_em]:text-accent"}`}>{title}</h2>
      <p className={`text-lg leading-[1.6] ${dark ? "text-night-muted" : "text-muted"}`}>{text}</p>
      <ul className="mt-2 flex flex-col gap-3.5">
        {facts.map(([icon, fact]) => (
          <li key={fact} className="flex gap-3">
            <span className={dark ? "text-glow" : "text-label"}>
              <Icon path={icon} />
            </span>
            {fact}
          </li>
        ))}
      </ul>
    </div>
  );
}

const Paper = ({ icon, title, note, className }: { icon: string; title: string; note: string; className: string }) => (
  <div className={`scroll-fan absolute left-1/2 -ml-30 flex h-[300px] w-60 flex-col justify-between rounded-4xl bg-white p-5.5 shadow-[0_18px_44px_rgb(74_52_20/0.16)] ${className}`}>
    <span className="flex size-14 items-center justify-center rounded-full bg-cream text-label">
      <Icon path={icon} size={26} />
    </span>
    <span>
      <span className="block text-xl font-medium tracking-[-0.02em]">{title}</span>
      <span className="block text-[15px] text-muted">{note}</span>
    </span>
  </div>
);

const steps = [
  { look: "due", label: "Not paid", note: "Owes ₹2,000" },
  { look: "wait", label: "Says paid", note: "Waiting for you to confirm" },
  { look: "good", label: "Paid", note: "You confirmed it" },
] as const;

/** A shared cost where one friend's payment moves along by itself. */
function ExampleCost() {
  const [beat, setBeat] = useState(steps.length - 1);
  useEffect(() => {
    // Phones never see this, and some people ask their device for less motion.
    if (!matchMedia("(min-width: 64rem) and (prefers-reduced-motion: no-preference)").matches) return;
    // The last step stays for two beats.
    const timer = setInterval(() => setBeat((now) => (now + 1) % (steps.length + 1)), 1900);
    return () => clearInterval(timer);
  }, []);
  const meera = steps[Math.min(beat, steps.length - 1)]!;
  const people = [
    { name: "Arjun", ...steps[2], note: null },
    { name: "Kabir", ...steps[2], note: null },
    { name: "Meera", ...meera },
    { name: "Riya", ...steps[0], note: null },
  ];
  const paid = people.filter((person) => person.look === "good").length;
  return (
    <div className="scroll-in max-w-[560px] rounded-[40px] bg-white px-10 pt-8.5 pb-6.5 text-ink">
      <p className="flex items-baseline justify-between gap-4">
        <span className="text-2xl font-medium tracking-[-0.02em]">Hotel advance</span>
        <span className="text-[15px] text-muted">₹2,000 each</span>
      </p>
      <div className="mt-5 mb-2 [&_span_span]:transition-[width] [&_span_span]:duration-700">
        <Bar part={paid / people.length} />
      </div>
      <p className="mb-4 text-[15px] text-muted">₹{(paid * 2000).toLocaleString("en-IN")} of ₹8,000 collected</p>
      <ul>
        {people.map((person) => (
          <li key={person.name} className={`-mx-4.5 flex min-h-19 items-center gap-3.5 rounded-3xl px-4.5 ${person.note ? "bg-ground" : ""}`}>
            <Initial name={person.name} />
            <span className="flex-1">
              <span className="block text-[17px] font-semibold">{person.name}</span>
              {person.note && <span className="block text-sm text-muted">{person.note}</span>}
            </span>
            <Pill look={person.look}>{person.label}</Pill>
          </li>
        ))}
      </ul>
    </div>
  );
}
