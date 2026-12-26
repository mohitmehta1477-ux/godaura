// Sessions travel in a secure cookie, so nothing needs to be attached.
import { createMiddleware } from "@tanstack/react-start";

export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(async ({ next }) => next());
