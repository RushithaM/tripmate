"use client";

import { nameInput } from "@tripmate/shared";
import { HomeBar } from "@/components/bottom-bar";
import { EditRow, UpiRow } from "@/components/edit-row";
import { Guard } from "@/components/guard";
import { Button, DetailRow, ErrorNote, Heading, icons, initialOf, listStyles, Loading, pageStyles, Sure } from "@/components/ui";
import { useMe, useTrips } from "@/lib/api";
import { today } from "@/lib/dates";
import { loginEmail, MIN_PASSWORD, useSession } from "@/lib/session";

export default function ProfilePage() {
  return (
    <Guard>
      <Profile />
    </Guard>
  );
}

function Profile() {
  const { signOut, setPassword } = useSession();
  const { me, saveName } = useMe();
  const { data: trips } = useTrips();
  const email = loginEmail();
  const planned = trips?.filter((t) => t.endDate && t.endDate >= today()).length;

  return (
    <div className={`${pageStyles} pb-32`}>
      {me.data ? (
        <>
          <header className="flex items-center gap-4">
            <span aria-hidden="true" className="flex size-19 shrink-0 items-center justify-center rounded-full bg-cream text-[29px] font-semibold">
              {initialOf(me.data.name)}
            </span>
            <div className="min-w-0">
              <h1 className="text-[28px] leading-[1.18] font-medium tracking-[-0.02em] break-words">{me.data.name}</h1>
              {planned !== undefined && <p className="mt-0.5 text-[15px] text-muted">{planned === 1 ? "1 trip planned" : `${planned} trips planned`}</p>}
            </div>
          </header>
          <div className="flex flex-col gap-5.5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
          <section className="flex flex-col gap-2.5">
            <Heading>Getting paid</Heading>
            <div className="rounded-3xl bg-white px-4 pt-1.5 pb-4 shadow-card">
              <UpiRow upiId={me.data.upiId} />
              <Sure>Only friends you’ve approved can see it.</Sure>
            </div>
          </section>
          <section className="flex flex-col gap-2.5">
            <Heading>Your account</Heading>
            <div className={listStyles}>
              <EditRow
                icon={icons.person}
                name="Name"
                shown={me.data.name}
                start={me.data.name}
                label="Your name"
                hint="Friends see this on your invites."
                maxLength={80}
                autoComplete="name"
                save={async (value) => {
                  const result = nameInput.safeParse({ name: value });
                  if (!result.success) throw new Error(result.error.issues[0]!.message);
                  await saveName.mutateAsync(result.data.name);
                }}
              />
              {email && (
                <DetailRow icon={icons.chat} name="Email">
                  {email}
                </DetailRow>
              )}
              {email && (
                <EditRow
                  icon={icons.lock}
                  name="Password"
                  shown="Set"
                  start=""
                  label="New password"
                  hint={`At least ${MIN_PASSWORD} characters.`}
                  type="password"
                  maxLength={72}
                  autoComplete="new-password"
                  save={async (value) => {
                    if (value.length < MIN_PASSWORD) throw new Error(`Use at least ${MIN_PASSWORD} characters`);
                    await setPassword(value);
                  }}
                />
              )}
            </div>
          </section>
          </div>
        </>
      ) : me.error ? (
        <ErrorNote error={me.error} onRetry={() => me.refetch()} />
      ) : (
        <Loading />
      )}
      <Button look="outline" icon={icons.logout} className="lg:self-start lg:px-8" onClick={signOut}>
        Log out
      </Button>
      <HomeBar current="profile" />
    </div>
  );
}
