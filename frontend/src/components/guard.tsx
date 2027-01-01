"use client";

import type { ReactNode } from "react";
import { useSession } from "@/lib/session";
import { Login, NewPassword } from "./login";
import { SideBar } from "./side-bar";
import { Loading } from "./ui";

/** Shows the page to people who are logged in, and the login screen to everyone else. */
export function Guard({ children }: { children: ReactNode }) {
  const { status } = useSession();
  if (status === "loading") return <Loading />;
  if (status === "resetting") return <NewPassword />;
  if (status !== "in") return <Login />;
  return (
    <>
      <SideBar />
      <div className="lg:pl-64">{children}</div>
    </>
  );
}
