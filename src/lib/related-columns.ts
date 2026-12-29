import type { Treatment } from "@/content/treatments";
import type { DocNode, Notice } from "@/lib/data";

// 시술 제목을 줄여 쓰거나 여러 이름을 함께 쓰는 경우
const aliases: Record<string, string[]> = {
  "/lifting/laser/shrink": ["슈링크"],
  "/lifting/thread/qtl": ["QTL"],
  "/lifting/thread/jamber": ["잼버"],
  "/petit/botox/face": ["보톡스"],
  "/petit/botox/body": ["보톡스"],
  "/skin/booster/rejuran": ["리쥬란"],
  "/acne-pore": ["여드름", "모공"],
  "/removal/hair": ["제모"],
  "/removal/tattoo": ["타투제거"],
};

const normalize = (text: string) => text.replace(/\s/g, "").toLowerCase();

// 칼럼 하단의 관련 글 상자에서 이 시술을 직접 안내한 경우만 포함한다.
// "스킨부스터 안내"도 리쥬란 주소로 연결되므로 링크 문구에 시술명이 있어야 한다.
function linksTo(
  node: DocNode,
  path: string,
  names: string[],
  related = false,
): boolean {
  if (node.type === "columnCallout" && node.attrs?.kind === "related")
    related = true;
  if (
    related &&
    node.text &&
    names.some((name) => normalize(node.text ?? "").includes(name)) &&
    node.marks?.some(
      ({ type, attrs }) =>
        type === "link" &&
        typeof attrs?.href === "string" &&
        attrs.href
          .replace(/^https?:\/\/(www\.)?praveil\.com(?=\/)/i, "")
          .replace(/\/$/, "") === path,
    )
  )
    return true;
  return (
    node.content?.some((child) => linksTo(child, path, names, related)) ?? false
  );
}

export type ColumnLink = Pick<Notice, "id" | "type" | "title" | "createdAt">;

export function relatedColumns(
  t: Pick<Treatment, "href" | "title" | "variantOf">,
  notices: Notice[],
): ColumnLink[] {
  // 얼굴 · 바디 보톡스는 한 주소에서 전환한다.
  const path = t.variantOf === "/petit/botox" ? t.variantOf : t.href;
  const names = [t.title, ...(aliases[t.href] ?? [])].map(normalize);
  const primary: ColumnLink[] = [];
  const secondary: ColumnLink[] = [];
  for (const post of notices) {
    if (post.type !== "column" || post.isPrivate || post.scheduledAt) continue;
    const { id, type, title, createdAt, body } = post;
    const text = normalize(title);
    const main = text.split(/[（(]/, 1)[0];
    const link = { id, type, title, createdAt };
    if (names.some((name) => main.includes(name))) primary.push(link);
    else if (
      names.some((name) => text.includes(name)) ||
      (body.kind === "doc" && linksTo(body.doc, path, names))
    )
      secondary.push(link);
    if (primary.length === 3) break;
  }
  // 같은 우선순위 안에서는 공개 게시판의 최신순을 유지한다.
  return [...primary, ...secondary].slice(0, 3);
}
