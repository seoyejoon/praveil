import type { Metadata } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/oswald/300.css";
import "@fontsource/oswald/400.css";
import "@fontsource/oswald/500.css";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FloatingCta from "@/components/FloatingCta";
import QuickMenu from "@/components/QuickMenu";
import SmoothScroll from "@/components/SmoothScroll";
import CustomCursor from "@/components/CustomCursor";
import PopupLayer from "@/components/PopupLayer";
import Analytics from "@/components/Analytics";
import TrackingTags from "@/components/TrackingTags";
import {
  getHospital,
  getPopups,
  getTracking,
  getWebsiteInfo,
} from "@/lib/data";
import { getMember, getSignupSettings } from "@/lib/member";
import { isPreviewHost, SITE_URL } from "@/lib/site-url";
import { BLOG_URL } from "@/lib/blog";

// 관리자에서 바꾼 내용이 바로 보이도록 요청마다 화면을 만든다. (DB 조회 결과는 source-db.ts 에서 캐시)
export const dynamic = "force-dynamic";

const baseMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "인천 남동구 피부과 프라베일 맑고고운의원 | 리프팅 · 필러 · 보톡스 · 스킨부스터",
    template: "%s | 프라베일 맑고고운의원",
  },
  description:
    "인천 남동구 프라베일 맑고고운의원. 페이닥터 없이 대표원장이 모든 시술을 직접 진행합니다. 리프팅 · 필러 · 보톡스 · 스킨부스터 · 레이저.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "프라베일 맑고고운의원",
    images: [
      {
        url: "/images/og-praveil-20261110.png",
        width: 1200,
        height: 630,
        alt: "PRAVEIL 프라베일 맑고고운의원 로고",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  // 임시 확인용(Vercel)에서는 검색 노출 안 함
  // 검색 결과에 큰 이미지 · 긴 요약을 허용
  robots: isPreviewHost
    ? { index: false, follow: false }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      },
};

// 사이트 제목 · 설명(관리자 > 웹사이트 정보)과 검색 · 광고 사이트 소유 확인 값(관리자 > 외부 서비스)
export async function generateMetadata(): Promise<Metadata> {
  const [t, site] = await Promise.all([getTracking(), getWebsiteInfo()]);
  const other: Record<string, string> = {};
  if (t.naver_site_verification)
    other["naver-site-verification"] = t.naver_site_verification;
  if (t.meta_domain_verification)
    other["facebook-domain-verification"] = t.meta_domain_verification;
  return {
    ...baseMetadata,
    ...(site.siteTitle && {
      title: {
        default: site.siteTitle,
        template: "%s | 프라베일 맑고고운의원",
      },
    }),
    ...(site.siteDescription && { description: site.siteDescription }),
    verification: {
      ...(t.google_site_verification && { google: t.google_site_verification }),
      ...(Object.keys(other).length && { other }),
    },
  };
}

const DAYS: Record<string, string> = {
  월: "Monday",
  화: "Tuesday",
  수: "Wednesday",
  목: "Thursday",
  금: "Friday",
  토: "Saturday",
  일: "Sunday",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [hospital, popups, member, signup, tracking, site] = await Promise.all([
    getHospital(),
    getPopups(),
    getMember(),
    getSignupSettings(),
    getTracking(),
    getWebsiteInfo(),
  ]);
  const [region = "", locality = "", ...street] = hospital.address.split(" ");
  // 병원 기본 정보 (모든 페이지 공통): 검색엔진 · AI가 병원 이름 · 주소 · 전화 · 진료시간을 정확히 알도록
  const clinicLd = {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    "@id": `${SITE_URL}/#clinic`,
    name: hospital.name,
    url: SITE_URL,
    description: site.siteDescription || baseMetadata.description,
    logo: `${SITE_URL}/praveil-logo.svg`,
    image: `${SITE_URL}/images/photos/hero-lobby.webp`,
    telephone: hospital.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: `${street.join(" ")} ${hospital.addressDetail}`,
      addressLocality: locality,
      addressRegion: region,
      addressCountry: "KR",
    },
    ...(hospital.coords && {
      geo: {
        "@type": "GeoCoordinates",
        latitude: hospital.coords.lat,
        longitude: hospital.coords.lng,
      },
    }),
    // "월 · 화 · 수 · 금 / 10:00 – 19:00" → Monday, Tuesday … 10:00 ~ 19:00
    openingHoursSpecification: hospital.hours
      .filter((h) => !h.closed)
      .map((h) => {
        const [opens, closes] = h.time.split(/\s*[–~-]\s*/);
        return {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: [...h.label.replace(/요일/g, "")]
            .map((c) => DAYS[c])
            .filter(Boolean)
            .map((d) => `https://schema.org/${d}`),
          opens,
          closes,
        };
      })
      .filter((o) => o.dayOfWeek.length && o.closes),
    founder: {
      "@type": "Physician",
      "@id": `${SITE_URL}/about/doctor#physician`,
      name: hospital.director,
    },
    // 병원 공식 채널: 인스타그램 · 네이버 블로그 · 카카오톡 채널 (관리자에 넣은 주소만)
    sameAs: [hospital.instagramUrl, BLOG_URL, hospital.kakaoUrl].filter((u) =>
      u.startsWith("http"),
    ),
  };

  // 사이트 정보: 검색 결과에 사이트 이름을 정확히 보여 주도록
  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: hospital.name,
    inLanguage: "ko-KR",
    publisher: { "@id": `${SITE_URL}/#clinic` },
  };

  return (
    <html lang="ko">
      <head>
        {/* 각 페이지의 canonical 메타데이터가 있어도 RSS 발견 링크를 유지한다. */}
        <link
          rel="alternate"
          type="application/rss+xml"
          title="프라베일 맑고고운의원 새 소식"
          href={`${SITE_URL}/rss.xml`}
        />
      </head>
      <body>
        {!isPreviewHost && tracking.google_tag_manager && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${tracking.google_tag_manager}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([clinicLd, websiteLd]).replace(/</g, "\\u003c"),
          }}
        />
        <Header
          phone={hospital.phone}
          reservationUrl={hospital.naverReservationUrl}
          member={member}
          signup={signup && { enabled: signup.enabled, fields: signup.fields }}
        />
        <main>{children}</main>
        <Footer hospital={hospital} />
        <FloatingCta hospital={hospital} />
        <QuickMenu hospital={hospital} />
        <PopupLayer popups={popups} />
        <SmoothScroll />
        <CustomCursor />
        <Analytics />
        {!isPreviewHost && <TrackingTags ids={tracking} />}
      </body>
    </html>
  );
}
