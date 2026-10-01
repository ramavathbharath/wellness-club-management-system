import type { Metadata, Viewport } from "next";
import "./globals.css";
import SidebarWrapper from "./ui/sidebar-wrapper";

export const metadata: Metadata = {
  title: "Wellness Club",
  description: "Wellness Club Management System",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {/* Global Wellness Background */}
        <div className="wellness-background">
          <div className="wellness-background-image" />
          <div className="wellness-background-overlay" />
        </div>

        {/* Main Application Layout */}
        <div className="relative z-10 flex min-h-screen w-full flex-col md:flex-row">
          
          {/* Sidebar / Mobile Header */}
          <SidebarWrapper />

          {/* Page Content */}
          <main className="min-w-0 w-full flex-1">
            {children}
          </main>

        </div>
      </body>
    </html>
  );
}