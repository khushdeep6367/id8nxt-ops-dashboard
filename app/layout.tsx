import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Service overview · id8nxt",
  description: "Service health, reliability and operating costs.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
