import type { Metadata } from "next";
import { Suspense } from "react";
import { InvitePage } from "@/components/invite";
import { Loading } from "@/components/ui";

export const metadata: Metadata = {
  title: "You’re invited on a trip",
  description: "See the plan and say if you’re in. No app or login needed.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <Suspense fallback={<Loading />}>
      <InvitePage token={token} />
    </Suspense>
  );
}
