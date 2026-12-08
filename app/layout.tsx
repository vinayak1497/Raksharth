import type { Metadata } from "next";
import "./style.css";
export const metadata: Metadata = {
  title: {
    default: "Raksharth · Financial workspace",
    template: "%s · Raksharth",
  },
  description: "Financial intelligence for Indian microenterprise owners.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
