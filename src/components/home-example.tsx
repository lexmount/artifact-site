"use client";

import { useState } from "react";
import { Mountain, MessageCircle, Check, Link2 } from "lucide-react";
import { useT } from "./locale-provider";

// This illustration only uses sample data. Switching steps never creates a site.
export default function HomeExample() {
  const t = useT();
  const [step, setStep] = useState(0);
  const stages = [
    { icon: Link2, name: t("Share a draft"), note: t("Upload a report or ask your agent to publish it. Choose who can open the link.") },
    { icon: MessageCircle, name: t("Review a detail"), note: t("A signed-in reviewer selects the count and leaves a comment.") },
    { icon: Check, name: t("Publish a revision"), note: t("Update the report yourself or ask your agent. The same link now opens the revised version.") },
  ];

  return <section className="home-example" aria-label={t("How it works")}>
    <h2>{t("Why artifact-site?")}</h2>
    <div className="example-steps" role="group" aria-label={t("How it works")}>
      {stages.map(({ icon: Icon, name }, index) => (
        <button key={name} type="button" aria-pressed={step === index} onClick={() => setStep(index)}>
          <Icon size={17} aria-hidden="true" />{name}
        </button>
      ))}
    </div>
    <div className="example-scene" data-step={step}>
      <svg aria-hidden="true" viewBox="0 0 920 300" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="trail-sky" x2="0" y2="1">
            <stop stopColor="#ffdda2"/><stop offset="1" stopColor="#fff8d9"/>
          </linearGradient>
          <path id="trail-pine" d="M0 0l-8 23h4l-10 19h10l-14 22h36L5 42h9L4 23h4Z"/>
        </defs>
        <path fill="url(#trail-sky)" d="M0 0H920V300H0z"/>
        <circle fill="#ff7341" cx="654" cy="107" r="67"/>
        <path fill="#fff6d9" d="M470 72q26-21 46-5q35-37 71 0l68 5ZM730 43l36-5q26-31 56 0l53 5Z"/>
        <path fill="#92bba7" d="M0 182L126 98l133 72 89-55 62 29 92-62 118 72 126-59 70 25 104-50v230H0Z"/>
        <path fill="#40877a" d="M0 120L155 178l94-20 111 33L555 89l108 68 93-40 86 27 78-56v212H0Z"/>
        <path fill="#216357" d="M0 140l267 58 103-9 93-46 155 53 148-56 154-18v178H0Z"/>
        <path fill="#84ac64" d="M0 215Q165 159 474 206T920 175V300H0Z"/>
        <path fill="#ffe3a3" d="M624 210Q422 229 551 252T516 300H344Q621 279 506 259T624 210"/>
        <g fill="#103f39">
          <path d="M0 132Q176 180 395 300H0ZM920 150Q730 214 620 300H920Z"/>
          {[0, 24, 54, 90, 139, 160, 776, 812, 837, 893, 915].map((x,i) =>
            <use key={x} href="#trail-pine" transform={`translate(${x} ${[74,100,133,114,161,155,177,150,90,53,102][i]}) scale(${1+i%4*.38})`} />)}
        </g>
      </svg>
      <div className="example-report">
        <span><Mountain size={19} aria-hidden="true" /> {t("Trail club")} · {step === 2 ? "v2" : "v1"}</span>
        <strong>{t("Weekend hikes")}</strong>
        <div><output>{step === 2 ? 43 : 42}</output> {t("signups")}</div>
      </div>
      {step > 0 && <p key={step} className="example-note">{step === 1 ? t("One signup is missing. Should this be 43?") : t("The original stays in version history.")}</p>}
    </div>
    <p className="example-caption" aria-live="polite">{stages[step].note}</p>
  </section>;
}
