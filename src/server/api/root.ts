import { otpRouter } from "~/server/api/routers/otp";
import { createTRPCRouter } from "~/server/api/trpc";

export const appRouter = createTRPCRouter({
  otp: otpRouter,
});

export type AppRouter = typeof appRouter;
