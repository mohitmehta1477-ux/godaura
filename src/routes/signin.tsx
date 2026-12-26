import { createFileRoute, redirect } from "@tanstack/react-router";

// Old email links point here; sign-in now uses the emailed code on /auth.
export const Route = createFileRoute("/signin")({
  beforeLoad: () => {
    throw redirect({ to: "/auth", replace: true });
  },
});
