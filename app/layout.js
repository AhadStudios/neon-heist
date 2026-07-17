import "./globals.css";

export const metadata = {
  title: "NEON HEIST — An AhadStudios Game",
  description:
    "Enter the vault, evade security, steal the data, and escape in NEON HEIST by AhadStudios."
};

export const viewport = {
  themeColor: "#a889e8",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="menu-cursor">{children}</body>
    </html>
  );
}
