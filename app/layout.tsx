import Workspace from "@/components/Workspace";
import { GeistSans } from "geist/font/sans";
import "../styles/app.css";
export const metadata = {
  title: "WA Manager",
  description: "Your messaging workspace",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={GeistSans.className}>
        <Workspace />
        {children}
      </body>
    </html>
  );
}
