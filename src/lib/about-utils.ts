import type { AboutData, ContactIcon } from "./types";

const ICONS: ContactIcon[] = ["mail", "github", "x", "link"];

export const DEFAULT_ABOUT: AboutData = {
  profile: {
    monogram: "墨",
    monogramSub: "MY SEAL",
    greeting: "你好，我是阿墨",
    role: "写作者 · 排版爱好者 · 活版印字主理人",
    intro: [
      "白天和文字打交道，晚上在旧书与铅字之间消磨时间。开这个博客，是想把那些读过的、被击中的句子，认认真真排好版，留在一个不慌不忙的地方。",
    ],
    avatar: "",
  },
  sections: [
    {
      title: "关于本站",
      paragraphs: ["「活版印字」取名自活字印刷：一个一个铅字排成版面，油墨压进纸里，字便有了分量。"],
      bullets: [],
    },
  ],
  facts: [{ label: "常驻", value: "杭州" }],
  timeline: [{ year: "2026", text: "「活版印字」正式上线，继续慢慢写。" }],
  contact: {
    title: "联系我",
    intro: "读后有感、发现错字，或只是想聊聊某篇文章，都欢迎来信。",
    links: [{ label: "hello@example.com", href: "mailto:hello@example.com", icon: "mail" }],
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown, max: number): string {
  return typeof value === "string" ? Array.from(value.trim()).slice(0, max).join("") : "";
}

function list(value: unknown, maxItems: number): unknown[] {
  return Array.isArray(value) ? value.slice(0, maxItems) : [];
}

function strList(value: unknown, maxItems: number, maxChars: number): string[] {
  return list(value, maxItems)
    .map((item) => str(item, maxChars))
    .filter(Boolean);
}

function safeHref(raw: string): string {
  return /^(https?:\/\/|mailto:|\/|#)/i.test(raw) ? raw : "#";
}

/** Avatar may be a remote URL or an uploaded file URL; reject javascript: etc. */
function safeAvatar(raw: string): string {
  return /^(https?:\/\/|\/uploads\/|\/api\/uploads\/file\/)/i.test(raw) ? raw : "";
}

/** Normalise arbitrary input into a complete, length-limited AboutData (client-safe). */
export function normalizeAbout(raw: unknown): AboutData {
  if (!isRecord(raw)) return DEFAULT_ABOUT;
  const profile = isRecord(raw.profile) ? raw.profile : {};
  const contact = isRecord(raw.contact) ? raw.contact : {};

  const sections = list(raw.sections, 12)
    .filter(isRecord)
    .map((section) => ({
      title: str(section.title, 40),
      paragraphs: strList(section.paragraphs, 12, 800),
      bullets: strList(section.bullets, 16, 400),
    }))
    .filter((section) => section.title || section.paragraphs.length || section.bullets.length);

  const facts = list(raw.facts, 12)
    .filter(isRecord)
    .map((fact) => ({ label: str(fact.label, 24), value: str(fact.value, 80) }))
    .filter((fact) => fact.label || fact.value);

  const timeline = list(raw.timeline, 24)
    .filter(isRecord)
    .map((item) => ({ year: str(item.year, 12), text: str(item.text, 300) }))
    .filter((item) => item.year || item.text);

  const links = list(contact.links, 8)
    .filter(isRecord)
    .map((link) => {
      const icon = str(link.icon, 10) as ContactIcon;
      return {
        label: str(link.label, 60),
        href: safeHref(str(link.href, 400)),
        icon: ICONS.includes(icon) ? icon : ("link" as ContactIcon),
      };
    })
    .filter((link) => link.label);

  return {
    profile: {
      monogram: str(profile.monogram, 2) || DEFAULT_ABOUT.profile.monogram,
      monogramSub: str(profile.monogramSub, 20) || DEFAULT_ABOUT.profile.monogramSub,
      greeting: str(profile.greeting, 48) || DEFAULT_ABOUT.profile.greeting,
      role: str(profile.role, 96),
      intro: strList(profile.intro, 8, 600),
      avatar: safeAvatar(str(profile.avatar, 600)),
    },
    sections,
    facts,
    timeline,
    contact: {
      title: str(contact.title, 32) || DEFAULT_ABOUT.contact.title,
      intro: str(contact.intro, 600),
      links,
    },
  };
}
