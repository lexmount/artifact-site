import type { CSSProperties } from "react";
import { appPath } from "@/lib/app-path";
import "./studio-gallery.css";

export const studioStyle = { "--studio": `url("${appPath("/brand/studio.webp")}")` } as CSSProperties;

export default function StudioGallery({ pair }: { pair?: "top" | "bottom" }) {
  return (
    <div className="studio-gallery" aria-hidden="true" data-pair={pair} style={studioStyle}>
      {pair !== "bottom" && <>
        <span className="studio-stone"><i /></span>
        <span className="studio-portrait"><i /></span>
      </>}
      {pair !== "top" && <>
        <span className="studio-sky"><i /></span>
        <span className="studio-arch"><i /></span>
      </>}
    </div>
  );
}
