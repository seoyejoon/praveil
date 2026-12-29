import type { MetadataRoute } from "next";
import { sitemap as pages } from "@/content/sitemap";
import { findTreatment } from "@/content/treatments";
import { isOpen } from "@/lib/preview-lock";
import { getNotices, getWebsiteInfo } from "@/lib/data";
import { columnPageCount, columnPageHref, postHref } from "@/lib/notice";
import { SITE_URL as base } from "@/lib/site-url";

// 검색엔진에 알려 줄 주소 목록: 메뉴(사이트맵)의 모든 페이지 + 전후사진 · 약관
// 공지 글은 DB에서 읽으므로 빌드 때가 아니라 요청 때 만든다 (DB 조회는 source-db.ts 에서 캐시)
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 관리자 > 웹사이트 정보에서 사이트맵을 끄면 주소 목록을 알리지 않는다
  if (!(await getWebsiteInfo()).sitemapEnabled) return [];
  const posts = await getNotices();
  const columnPages = columnPageCount(
    posts.filter((n) => n.type === "column").length,
  );
  const paths = new Set([
    "",
    ...pages.flatMap((s) =>
      s.pages.flatMap((p) =>
        // 하위 시술마다 주소가 따로 있는 묶음은 하위 시술 주소를 알린다 (묶음 주소는 이동만 함)
        p.entry
          ? findTreatment(p.href)!.variants!.map((v) => v.href)
          : p.href === "/notice?type=notice"
            ? "/notice"
            : p.href,
      ),
    ),
    "/before-after",
    "/terms",
    "/privacy",
    ...Array.from({ length: columnPages }, (_, i) => columnPageHref(i + 1)),
    ...posts.map(postHref),
  ]);
  // 컨펌 기간에는 공개 중인 페이지만 (준비 중 페이지는 검색엔진에 알리지 않음)
  return (
    [...paths]
      .filter((path) => isOpen(new URL(path || "/", base).pathname))
      // Next 15는 loc에 URL을 그대로 쓰므로 여러 쿼리 항목을 구분하는 &를 XML로 이스케이프한다.
      .map((path) => ({ url: `${base}${path.replaceAll("&", "&amp;")}` }))
  );
}
