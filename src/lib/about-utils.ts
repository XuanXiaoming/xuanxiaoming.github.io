import type { AboutData, ContactIcon } from "./types";

const ICONS: ContactIcon[] = ["mail", "github", "steam", "x", "link"];

export const DEFAULT_ABOUT: AboutData = {
  profile: {
    monogram: "明",
    monogramSub: "MING",
    penName: "晓明",
    siteTitle: "晓明的博客",
    siteSubtitle: "Ming's Blog",
    greeting: "你好，我是晓明",
    role: "运维开发 · 偶尔写点东西",
    tagline: ["重新发现", "文字之美"],
    intro: [
      "网名小明，也叫 Almost。现在做运维开发，平时跟 Linux、数据库和各种脚本打交道。",
    ],
    avatar: "",
  },
  sections: [
    {
      title: "关于本站",
      paragraphs: ["这里是我从 2014 年开始折腾的个人博客，中间换过好几个地方，现在搬到了 GitHub Pages。"],
      bullets: [],
    },
  ],
  facts: [{ label: "常驻", value: "安徽合肥" }],
  migration: {
    startDate: "2020-01-13",
    records: [
      { year: "2014", text: "年初启用网易博客，博客的诞辰忘了，大约就是这时候。" },
      { year: "2014", text: "年末，网易博客停止服务，博客迁至网易 Lofter。" },
      { year: "2016", text: "10 月迁入 CSDN 博客。" },
      { year: "2017", text: "3 月迁入 Jekyll，托管于 GitHub Pages。" },
      { year: "2020", text: "1 月迁入 Hexo，托管于 GitHub Pages。" },
      { year: "2026", text: "迁入「晓明的博客」，用 Next.js 重写成静态站，继续托管于 GitHub Pages。" },
    ],
  },
  contact: {
    title: "联系我",
    intro: "想聊什么直接发邮件，或者加个 Steam 好友也行。",
    links: [
      { label: "825485548@qq.com", href: "mailto:825485548@qq.com", icon: "mail" },
      { label: "GitHub", href: "https://github.com/XuanXiaoming", icon: "github" },
      { label: "Steam", href: "https://steamcommunity.com/id/Almost_2333/", icon: "steam" },
    ],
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

  const migrationRaw = isRecord(raw.migration) ? raw.migration : {};
  const legacyTimeline = list(raw.timeline, 30);
  const recordSource = Array.isArray(migrationRaw.records) && migrationRaw.records.length ? migrationRaw.records : legacyTimeline;
  const records = list(recordSource, 30)
    .filter(isRecord)
    .map((item) => ({ year: str(item.year, 12), text: str(item.text, 300) }))
    .filter((item) => item.year || item.text);
  const startDateRaw = str(migrationRaw.startDate, 10);
  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(startDateRaw) ? startDateRaw : DEFAULT_ABOUT.migration.startDate;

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
      penName: str(profile.penName, 24) || DEFAULT_ABOUT.profile.penName,
      siteTitle: str(profile.siteTitle, 24) || DEFAULT_ABOUT.profile.siteTitle,
      siteSubtitle: str(profile.siteSubtitle, 24) || DEFAULT_ABOUT.profile.siteSubtitle,
      greeting: str(profile.greeting, 48) || DEFAULT_ABOUT.profile.greeting,
      role: str(profile.role, 96),
      tagline: (() => {
        const lines = strList(profile.tagline, 4, 24);
        return lines.length ? lines : DEFAULT_ABOUT.profile.tagline;
      })(),
      intro: strList(profile.intro, 8, 600),
      avatar: safeAvatar(str(profile.avatar, 600)),
    },
    sections,
    facts,
    migration: {
      startDate,
      records: records.length ? records : DEFAULT_ABOUT.migration.records,
    },
    contact: {
      title: str(contact.title, 32) || DEFAULT_ABOUT.contact.title,
      intro: str(contact.intro, 600),
      links,
    },
  };
}
