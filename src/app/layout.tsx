import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Learnify AI — Turn Your Lectures Into Smart Learning",
  description:
    "Upload a lecture PDF and get summaries, exam notes, MCQs, flashcards and timed quizzes, built from your own course material.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#F8FAFC] text-[#1E293B] antialiased">{children}</body>
    </html>
  );
}
