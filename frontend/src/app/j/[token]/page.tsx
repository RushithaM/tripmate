import type { Metadata } from "next";
import { InvitePage } from "@/components/invite";

export const metadata: Metadata = {
  title: "You’re invited on a trip",
  description: "See the plan and say if you’re in. No app or login needed.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <InvitePage token={(await params).token} />;
}
