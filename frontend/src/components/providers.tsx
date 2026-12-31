"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { ApiError } from "@/lib/api";
import { useOffline } from "@/lib/offline";
import { SessionProvider } from "@/lib/session";

export function Providers({ children }: { children: ReactNode }) {
  useOffline();
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            // Ask even without internet, because the phone can answer with what it saved.
            networkMode: "always",
            // Retry when the server is waking up, not when it gave a clear answer.
            retry: (count, error) =>
              count < 3 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
          },
          mutations: { networkMode: "always" }, // say so at once, rather than wait for internet
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <SessionProvider>{children}</SessionProvider>
    </QueryClientProvider>
  );
}
