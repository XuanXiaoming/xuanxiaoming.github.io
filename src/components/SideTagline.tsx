"use client";

import { useContent } from "./ContentProvider";

const FALLBACK = ["重新发现", "文字之美"];

/** Sidebar slogan — plain text, one line per entry, editable from the about editor. */
export default function SideTagline() {
  const { about } = useContent();
  const lines = about.profile.tagline?.length ? about.profile.tagline : FALLBACK;
  return (
    <p className="side-tagline">
      {lines.map((line, index) => (
        <span key={index}>{line}</span>
      ))}
    </p>
  );
}
