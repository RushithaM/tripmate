"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { screenshotUrl } from "@/lib/api";
import { Icon, icons, linkStyles } from "./ui";

/** A friend's payment screenshot. It is private, so its link is fetched only when it's about to be seen. */
export function Screenshot({ tripId, costId, memberId, name, small = false }: { tripId: string; costId: string; memberId: string; name: string; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const link = useQuery({
    queryKey: ["screenshot", costId, memberId],
    queryFn: () => screenshotUrl(tripId, costId, memberId),
    enabled: open || !small,
    gcTime: 0, // the link stops working after a few minutes
  });
  const see = `See ${name}’s screenshot`;
  const start = () => {
    if (link.error) void link.refetch();
    setOpen(true);
  };
  return (
    <>
      {small ? (
        <button type="button" aria-label={see} onClick={start} className={`${linkStyles} self-start`}>
          See screenshot
        </button>
      ) : (
        <button type="button" aria-label={see} onClick={start} className="flex h-28 w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-white/70 text-sm text-muted">
          {link.data ? <img src={link.data.url} alt="" className="size-full object-cover object-top" /> : link.error ? "Tap to try again" : "Opening…"}
        </button>
      )}
      {open && link.data && <Full url={link.data.url} alt={`${name}’s payment screenshot`} onClose={() => setOpen(false)} />}
      {open && link.error && (
        <p role="alert" className="text-[13px] text-alert">
          {link.error.message}
        </p>
      )}
    </>
  );
}

function Full({ url, alt, onClose }: { url: string; alt: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} aria-label={alt} onClose={onClose} className="m-0 h-dvh max-h-none w-screen max-w-none bg-navy p-5">
      <div className="mx-auto flex min-h-full max-w-xl flex-col gap-4">
        <form method="dialog">
          <button aria-label="Close" className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25">
            <Icon path={icons.back} size={20} />
          </button>
        </form>
        <img src={url} alt={alt} className="w-full rounded-3xl" />
      </div>
    </dialog>
  );
}
