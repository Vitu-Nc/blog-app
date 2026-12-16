import type { Metadata } from "next";
import { ThemePicker } from "@/components/theme-picker";

export const metadata: Metadata = {
  title: "Settings",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SettingsPage() {
  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 sm:px-8 sm:py-16"
    >
      <h1 className="text-fg font-serif text-4xl">Settings</h1>
      <section className="mt-8 max-w-xl" aria-labelledby="theme-heading">
        <h2 id="theme-heading" className="text-fg text-xl font-semibold">
          Theme
        </h2>
        <p className="text-muted mt-2 leading-7">
          Choose a colour theme. Your choice is saved in this browser on this
          device.
        </p>
        <div className="mt-5">
          <ThemePicker />
        </div>
      </section>
    </main>
  );
}
