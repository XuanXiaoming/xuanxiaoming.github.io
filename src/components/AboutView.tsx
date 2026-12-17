"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { normalizeAbout } from "@/lib/about-utils";
import { saveAboutData } from "@/lib/github-client";
import type { AboutData } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { useContent } from "./ContentProvider";
import { PenIcon, iconByName } from "./Icons";
import SinceTimer from "./SinceTimer";
import { showToast } from "./ToastHost";

const AboutEditor = dynamic(() => import("./AboutEditor"), { ssr: false });

function Bullet({ text }: { text: string }) {
  const index = text.indexOf("——");
  if (index === -1) return <>{text}</>;
  const head = text.slice(0, index).trim();
  const tail = text.slice(index + 2).trim();
  return (
    <>
      <strong>{head}</strong>
      {" —— "}
      {tail}
    </>
  );
}

export default function AboutView() {
  const { session, token } = useAuth();
  const { about, setAbout } = useContent();
  const canEdit = session.canEdit;
  const [editorOpen, setEditorOpen] = useState(false);

  useEffect(() => {
    if (!canEdit) setEditorOpen(false);
  }, [canEdit]);

  const { profile, sections, facts, migration, contact } = about;

  const handleSave = async (draft: AboutData): Promise<AboutData> => {
    if (!token) throw new Error("登录状态已失效，请重新登录作者账号。");
    const normalized = normalizeAbout(draft);
    await saveAboutData(normalized, token);
    setAbout(normalized);
    setEditorOpen(false);
    showToast({ message: "关于页已更新。", tone: "ok" });
    return normalized;
  };

  return (
    <>
      {canEdit ? (
        <div className="about-toolbar">
          <button type="button" className="about-edit-trigger is-prominent" onClick={() => setEditorOpen(true)}>
            <PenIcon />
            <span>编辑本页</span>
          </button>
        </div>
      ) : null}

      <header className="about-intro">
        <div
          className={`about-portrait${profile.avatar ? " has-avatar" : ""}`}
          role="img"
          aria-label={
            profile.avatar
              ? `作者头像：${profile.greeting}`
              : `作者头像：墨蓝印章底上的竖排“${profile.monogram}”字`
          }
        >
          {profile.avatar ? (
            <img className="about-avatar" src={profile.avatar} alt="" width={150} height={190} decoding="async" />
          ) : (
            <>
              <span className="mono" aria-hidden="true">
                {profile.monogram}
              </span>
              <span className="mono-sub" aria-hidden="true" lang="en">
                {profile.monogramSub}
              </span>
            </>
          )}
        </div>
        <div>
          <h1>{profile.greeting}</h1>
          {profile.role ? <p className="about-role">{profile.role}</p> : null}
          {profile.intro.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </header>

      {sections.map((section, index) => (
        <section
          className="about-section"
          aria-labelledby={`about-sec-${index}`}
          key={`${section.title}-${index}`}
          style={{ "--i": index } as CSSProperties}
        >
          {section.title ? <h2 id={`about-sec-${index}`}>{section.title}</h2> : null}
          {section.paragraphs.map((paragraph, pIndex) => (
            <p key={pIndex}>{paragraph}</p>
          ))}
          {section.bullets.length > 0 ? (
            <ul className="topic-list">
              {section.bullets.map((bullet, bIndex) => (
                <li key={bIndex}>
                  <Bullet text={bullet} />
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}

      {facts.length > 0 ? (
        <section className="about-section" aria-labelledby="about-facts">
          <h2 id="about-facts">一些事实</h2>
          <ul className="fact-grid">
            {facts.map((fact, index) => (
              <li key={index}>
                <span className="k">{fact.label}</span>
                <span className="v">{fact.value}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="about-section" aria-labelledby="about-migration">
        <h2 id="about-migration">博客迁移记录</h2>
        <SinceTimer startDate={migration.startDate} />
        {migration.records.length > 0 ? (
          <ul className="timeline migration-timeline">
            {migration.records.map((item, index) => (
              <li key={index}>
                <span className="year">{item.year}</span>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="about-section" id="contact" aria-labelledby="about-contact">
        <h2 id="about-contact">{contact.title}</h2>
        {contact.intro ? <p>{contact.intro}</p> : null}
        {contact.links.length > 0 ? (
          <ul className="contact-list">
            {contact.links.map((link, index) => {
              const Icon = iconByName(link.icon);
              const external = /^https?:\/\//i.test(link.href);
              return (
                <li key={`${link.href}-${index}`}>
                  <a href={link.href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    <Icon />
                    <span>{link.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      {canEdit ? (
        <AboutEditor
          open={editorOpen}
          data={about}
          onClose={() => setEditorOpen(false)}
          onSave={handleSave}
        />
      ) : null}
    </>
  );
}
