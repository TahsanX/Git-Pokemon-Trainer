import type { Metadata } from "next";
import { Archivo, Archivo_Black, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap" });
const archivoBlack = Archivo_Black({
  subsets: ["latin"], weight: "400", variable: "--font-archivo-black", display: "swap",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "GitDex — your GitHub, as a Pokémon team",
  description:
    "Your GitHub history, read as a trainer card: six stats, a level out of 99, and the three Pokémon your commit history says you'd actually be handed.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${archivoBlack.variable} ${mono.variable}`}>
      <body>
        <div className="bg" />
        <div className="dots" />
        {children}
      </body>
    </html>
  );
}
