import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MessageCircle,
  Phone,
} from "lucide-react";
import BestMark from "@/components/BestMark";
import NaverReviews from "@/components/naver-reviews/NaverReviews";
import AreaRows from "@/components/sub/AreaRows";
import BlogSection from "@/components/sub/BlogSection";
import FaceZoneIcon, { hasFaceZone } from "@/components/sub/FaceZoneIcon";
import type { BlogPost } from "@/lib/blog";
import { formatDate, postHref } from "@/lib/notice";
import type { ColumnLink } from "@/lib/related-columns";
import { BaPreview } from "@/components/BeforeAfterBoard";
import ConsultCta from "@/components/sub/ConsultCta";
import FaqList from "@/components/sub/FaqList";
import MoreToggle from "@/components/sub/MoreToggle";
import PriceCard from "@/components/sub/PriceCard";
import PriceMatrix, { splitForMatrix } from "@/components/sub/PriceMatrix";
import SectionHead from "@/components/sub/SectionHead";
import {
  StoryAbout,
  StoryFacts,
  StoryFeatures,
  StoryCompare,
  StoryProducts,
  StoryProcess,
} from "@/components/sub/DeviceStory";
import StoryProtection from "@/components/sub/StoryProtection";
import type { DeviceStory } from "@/content/device-story";
import TreatmentMedia from "@/components/sub/TreatmentMedia";
import { treatmentMedia } from "@/content/treatment-media";
import Reveal from "@/components/Reveal";
import {
  chooseCriteria,
  josa,
  type TreatmentGuide,
} from "@/content/treatment-guide";
import {
  commonCautions,
  treatmentSteps,
  type Treatment,
} from "@/content/treatments";
import type { BeforeAfterCase, Doctor, Hospital, Procedure } from "@/lib/data";

export type CompareColumn = {
  href: string;
  /** 지금 페이지의 시술 (하위 시술은 주소가 달라 따로 표시) */
  me?: boolean;
  title: string;
  profile: TreatmentGuide["profile"];
};

type Props = {
  t: Treatment;
  g: TreatmentGuide;
  best?: boolean;
  hospital: Hospital;
  doctor: Doctor;
  /** 가격이 입력된 시술만 */
  prices: Procedure[];
  compare: CompareColumn[];
  faq: { q: string; a: string }[];
  /** 지역 검색어 (예: 인천 남동구) */
  area: string;
  updated: string;
  /** 장비 시술: 장비 사진 · 원리 그림 · 특징 사진 · 시술 장면 구성 */
  story?: DeviceStory;
  /** 이 시술 전후사진 (최대 3개, 시술 전 사진까지 공개) */
  baCases?: BeforeAfterCase[];
  columns: ColumnLink[];
  /** 네이버 블로그 최신 글 (리뷰 위에 표시) */
  blog?: BlogPost[];
};

const compareRows: { key: keyof TreatmentGuide["profile"]; label: string }[] = [
  { key: "method", label: "방식" },
  { key: "depth", label: "작용 층" },
  { key: "concern", label: "주된 고민" },
  { key: "pain", label: "통증" },
  { key: "recovery", label: "회복" },
  { key: "interval", label: "권장 주기" },
];

// 시술 상세 본문 (모든 시술 공통 틀)
// 한눈에 보기 → 어떤 시술 → 이런 분께 → 비교 → 특징 → 세부 시술 → 의료진 → 병원 고르는 기준
// → 과정 → 효과 타임라인 → 통증 · 회복 · 주의사항 → 비용 → 전후사진 → 자주 묻는 질문 → 상담
export default function TreatmentDetail({
  t,
  g,
  best,
  hospital,
  doctor,
  prices,
  compare,
  faq,
  area,
  updated,
  story,
  baCases = [],
  columns,
  blog = [],
}: Props) {
  // 쉬어 가는 사진: 병원 공간 사진 중 시술마다 다른 한 장 (같은 분류끼리 겹치지 않게)
  // 1 인포메이션 · 2 대기실 · 3 상담실 · 4 파우더룸 · 5 시술실 · 6 복도
  const spaceNo: Record<string, number> = {
    "/lifting/coolsonic": 3,
    "/lifting/coolphase": 5,
    "/lifting/laser": 6,
    "/lifting/thread": 2,
    "/petit/filler": 3,
    "/petit/botox": 4,
    "/skin/retuo": 4,
    "/skin/booster": 2,
    "/skin/collagen": 6,
    "/acne-pore": 5,
    "/removal/hair": 1,
    "/removal/tattoo": 6,
  };
  const space = `/images/photos/clinic-${spaceNo[t.href] ?? 1}.webp`;
  const eun = josa(t.title, "은", "는");
  // 부위마다 자세한 설명이 있으면 부위별 탭으로
  const byArea = t.items?.some((it) => it.detail) ?? false;
  const summary = [
    { label: "시술 방식", value: g.profile.method },
    { label: "시술 부위", value: g.area },
    ...t.facts,
    { label: "효과", value: g.onset },
    {
      label: "비용",
      value: prices.length ? "아래 비용 안내 참고" : "상담 후 안내",
    },
    { label: "시술", value: `대표원장 ${doctor.name} 직접` },
    {
      label: "위치",
      value: `${area} ${hospital.addressDetail.split(" ")[0]}`,
    },
  ];
  const jumps = [
    { id: "what", label: "어떤 시술" },
    compare.length > 1 && { id: "compare", label: "비교" },
    { id: "result", label: "효과 · 유지" },
    { id: "aftercare", label: "통증 · 회복" },
    (!story || story.showPrices) && { id: "price", label: "비용" },
    { id: "faq", label: "자주 묻는 질문" },
    { id: "visit", label: "상담 · 위치" },
  ].filter(Boolean) as { id: string; label: string }[];

  // 의료진이 중요한 이유: 어두운 판 위에 이유 3가지 + 오른쪽 원장 카드 (모든 시술 페이지 공통)
  const priceSplit = splitForMatrix(prices);
  const doctorReasons = t.doctorReasons ?? [
    {
      title: "대표원장 직접 시술 설계",
      text: `개개인의 피부 두께, 탄력 저하 양상, 볼륨 상태를 대표원장이 직접 확인하고, ${t.title} 시술의 범위와 방법을 직접 설계합니다.`,
    },
    {
      title: "1:1 맞춤 설계",
      text: "같은 시술이라도 얼굴형과 피부 컨디션에 따라 세팅은 달라져야 합니다. 부위별 특성에 맞춰 양과 세기, 범위를 정교하게 나누어 설계합니다.",
    },
    {
      title: "대표원장 직접 진행 및 세심한 경과 확인",
      text: "풍부한 임상 경험과 노하우를 갖춘 대표원장이 모든 시술 과정을 직접 진행하며, 시술 후 경과도 꼼꼼하게 확인해 안심을 더해 드립니다.",
    },
  ];
  // 의료진이 중요한 이유 우측 사진: 시술군별 원내 자료 사진 (없으면 상담실 사진)
  const doctorPhoto = [
    {
      at: ["/lifting/coolsonic", "/lifting/coolphase", "/lifting/laser"],
      src: "/images/photos/doctor-room-lifting-20261105.webp",
      alt: "쿨소닉 · 쿨페이즈 등 리프팅 장비를 갖춘 프라베일 시술실",
      pos: "object-[50%_72%]",
    },
    {
      at: ["/removal/tattoo", "/acne-pore"],
      src: "/images/photos/doctor-room-laser-20261105.webp",
      alt: "피코케이와 클라리티 레이저를 갖춘 프라베일 레이저 시술실",
      pos: "object-[50%_88%]",
    },
    {
      at: ["/skin/booster", "/skin/collagen", "/skin/retuo"],
      src: "/images/photos/doctor-cert-booster-20261105.webp",
      alt: "엘라비에 리투오 공식 인증 병원 등 프라베일에 비치된 인증 자료",
      pos: "object-[47%_60%]",
    },
    {
      at: ["/petit/filler", "/petit/botox"],
      src: "/images/photos/doctor-cert-petit-20261105.webp",
      alt: "포텐자 · 쿨페이즈 · 레스틸렌 등 프라베일에 비치된 제품 자료",
      pos: "object-[66%_58%]",
    },
  ].find((d) => d.at.some((a) => t.href === a || t.href.startsWith(a + "/"))) ?? {
    src: "/images/photos/retouched/web/coolsonic-consult.jpg",
    alt: `대표원장 ${doctor.name}`,
    pos: "object-[62%_40%]",
  };
  const doctorSection = (
    <section
      id="doctor"
      className={`scroll-mt-36 px-3 md:scroll-mt-44 md:px-6 ${t.items && !story ? "pt-16 md:pt-24" : ""}`}
    >
      <div className="mx-auto grid max-w-[1560px] gap-10 rounded-[28px] bg-espresso px-6 py-12 text-white md:rounded-[40px] md:px-14 md:py-14 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-14">
        <div>
          <SectionHead
            en="Doctor"
            tone="dark"
            title={`${t.title}, 의료진이 중요한 이유`}
          />
          <p className="mt-4 text-[15px] leading-[1.8] text-white/65 md:text-[16px]">
            {hospital.name}
            {josa(hospital.name, "은", "는")} 대표원장이 1:1로 직접
            시술합니다.
          </p>
          <ol className="mt-7 border-t border-white/15">
            {doctorReasons.map((r, i) => (
              <Reveal
                as="li"
                key={r.title}
                delay={i * 100}
                className="flex gap-5 border-b border-white/15 py-4 md:gap-7 md:py-5"
              >
                <span className="font-display text-[28px] leading-none font-extralight text-gold md:text-[36px]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-[18px] font-semibold tracking-[-0.02em] md:text-[20px]">
                    {r.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-white/60 md:text-[15px]">
                    {r.text}
                  </p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>

        {/* 원장 사진만 (상담실 단독 사진, 병원 보정본) */}
        <Reveal
          delay={150}
          className="mx-auto w-full max-w-[460px] overflow-hidden rounded-[28px] md:rounded-[32px] lg:max-w-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={doctorPhoto.src}
            alt={doctorPhoto.alt}
            loading="lazy"
            className={`aspect-[4/3] w-full object-cover lg:aspect-[5/4] ${doctorPhoto.pos}`}
          />
        </Reveal>
      </div>
    </section>
  );

  return (
    <>
      {/* 한눈에 보기 */}
      <section
        id="summary"
        className="mx-auto max-w-[1400px] scroll-mt-36 px-5 pt-20 pb-16 md:scroll-mt-44 md:px-10 md:pt-28 md:pb-24"
      >
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            {best && (
              <Reveal>
                <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-ivory px-4 py-1.5 text-sm text-mocha">
                  <BestMark />
                  프라베일 시그니처
                </p>
              </Reveal>
            )}
            <Reveal
              variant="line"
              className="text-[28px] leading-[1.35] font-light tracking-[-0.03em] md:text-[44px]"
            >
              {/* 마지막 줄(시술 이름)은 굵게 */}
              {t.headline.map((h, i) => (
                <span key={h}>
                  <span
                    className={
                      i === t.headline.length - 1 ? "font-semibold" : undefined
                    }
                  >
                    {h}
                  </span>
                </span>
              ))}
            </Reveal>
          </div>
          <Reveal delay={150} className="lg:pt-3">
            <p className="font-display text-xs tracking-[0.35em] text-gold uppercase">
              Summary
            </p>
            <p className="mt-5 text-[16px] leading-[1.85] text-ink md:text-[18px]">
              {g.answer}
            </p>
            <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span>
                {hospital.name} 대표원장 {doctor.name}
              </span>
              <span aria-hidden className="h-3 w-px bg-line" />
              <time dateTime={updated}>
                업데이트 {updated.replaceAll("-", ".")}
              </time>
            </p>
          </Reveal>
        </div>

        {story ? (
          <StoryFacts facts={t.facts} />
        ) : (
          <Reveal delay={200}>
            <dl className="mt-14 grid grid-cols-2 border-t border-ink/80 md:mt-20 lg:grid-cols-5">
              {summary.map((f) => (
                <div
                  key={f.label}
                  className="border-b border-line py-6 pr-4 md:py-7"
                >
                  <dt className="text-[13px] text-gold">{f.label}</dt>
                  <dd className="mt-2 text-[15px] leading-snug font-medium tracking-[-0.02em] md:text-lg">
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        )}

        {!story && (
          <nav aria-label="이 페이지 바로 보기" className="mt-8">
            <ul className="flex flex-wrap gap-2">
              {jumps.map((j) => (
                <li key={j.id}>
                  <a
                    href={`#${j.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-[13px] text-muted transition hover:border-gold hover:text-ink"
                  >
                    {j.label}
                    <ArrowRight
                      className="h-3 w-3 rotate-90"
                      strokeWidth={1.6}
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </section>

      {/* 어떤 시술인가요? */}
      {story ? (
        <StoryAbout title={t.title} story={story} />
      ) : (
        <section
          id="what"
          className="mx-auto max-w-[1400px] scroll-mt-36 px-5 pb-24 md:scroll-mt-44 md:px-10 md:pb-32"
        >
          <div className="grid gap-8 border-t border-line pt-16 md:pt-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <SectionHead
              en="What is"
              title={`${t.title}${eun} 어떤 시술인가요?`}
            />
            <Reveal className="space-y-5 text-[15px] leading-[1.9] text-muted md:text-[17px]">
              <p>{t.intro}</p>
              <p>{g.principle}</p>
            </Reveal>
          </div>
        </section>
      )}

      {treatmentMedia[t.href] && (
        <TreatmentMedia items={treatmentMedia[t.href]} />
      )}

      {/* 어떤 고민에 고려하나요? */}
      {!story && (
        <section className="px-3 md:px-6">
          <div className="mx-auto grid max-w-[1560px] overflow-hidden rounded-[28px] bg-ivory md:rounded-[40px] lg:grid-cols-2">
            <div className="relative min-h-[300px] lg:min-h-[560px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={t.photo}
                alt={`${t.title} 이미지`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              {t.photo.startsWith("/images/stock/") && (
                <span className="absolute bottom-3 left-4 text-[10px] text-white/80 drop-shadow">
                  ※ 이해를 돕기 위한 연출 이미지입니다
                </span>
              )}
            </div>
            <div className="flex flex-col justify-center px-6 py-14 md:px-16 md:py-20">
              <SectionHead
                en="Who it's for"
                title={`${t.title}, 어떤 고민에 고려하나요?`}
              />
              <ul className="mt-10 grid gap-3">
                {t.recommend.map((r, i) => (
                  <Reveal
                    as="li"
                    key={r}
                    delay={i * 80}
                    className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4 md:px-6 md:py-5"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold text-white">
                      <Check className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <span className="text-[15px] md:text-base">{r}</span>
                  </Reveal>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* 다른 시술과 어떻게 다른가요? (필러 · 보톡스는 쓰는 제품 소개) */}
      {story?.products ? (
        <StoryProducts story={story} />
      ) : story?.compare ? (
        <StoryCompare title={t.title} story={story} />
      ) : (
        <>
          {compare.length > 1 && (
            <section
              id="compare"
              className={`mx-auto max-w-[1400px] scroll-mt-36 px-5 md:scroll-mt-44 md:px-10 ${story ? "pb-24 md:pb-36" : "pt-24 md:pt-36"}`}
            >
              <SectionHead
                en="Compare"
                title={`${t.title}, 다른 시술과 어떻게 다른가요?`}
              />
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
                같은 고민도 원인에 따라 맞는 시술이 다릅니다. 프라베일에서 함께
                상담하는 시술을 나란히 정리했습니다.
              </p>
              <p className="mt-10 text-xs text-muted md:hidden">
                ← 옆으로 밀어서 비교해 보세요
              </p>
              <Reveal className="no-scrollbar -mx-5 mt-3 overflow-x-auto overscroll-x-contain px-5 md:mx-0 md:mt-16 md:px-0">
                <table className="w-full min-w-[720px] table-fixed border-separate border-spacing-0 text-left">
                  <caption className="sr-only">
                    {t.title} 및 비슷한 시술 비교
                  </caption>
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="sticky left-0 z-10 w-[112px] bg-white md:w-[160px]"
                      >
                        <span className="sr-only">항목</span>
                      </th>
                      {compare.map((c) => {
                        const me = c.me ?? c.href === t.href;
                        return (
                          <th
                            key={c.href}
                            scope="col"
                            className={`rounded-t-[20px] px-5 pt-7 pb-5 align-top font-normal md:px-7 ${me ? "bg-espresso text-white" : ""}`}
                          >
                            <span
                              className={`font-display text-[11px] tracking-[0.25em] uppercase ${me ? "text-taupe" : "text-gold"}`}
                            >
                              {me ? "This page" : "Compare"}
                            </span>
                            {me ? (
                              <span className="mt-2 block text-xl font-semibold tracking-[-0.02em] md:text-2xl">
                                {c.title}
                              </span>
                            ) : (
                              <Link
                                href={c.href}
                                className="group mt-2 flex items-center gap-1 text-xl font-semibold tracking-[-0.02em] transition hover:text-gold md:text-2xl"
                              >
                                {c.title}
                                <ArrowUpRight
                                  className="h-4 w-4 text-muted transition group-hover:text-gold"
                                  strokeWidth={1.6}
                                />
                              </Link>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {compareRows.map((r, ri) => (
                      <tr key={r.key}>
                        <th
                          scope="row"
                          className="sticky left-0 z-10 border-t border-line bg-white py-5 pr-4 align-top text-[13px] font-normal text-gold md:text-sm"
                        >
                          {r.label}
                        </th>
                        {compare.map((c) => {
                          const me = c.me ?? c.href === t.href;
                          const last = ri === compareRows.length - 1;
                          return (
                            <td
                              key={c.href}
                              className={`px-5 py-5 align-top text-[14px] leading-snug md:px-7 md:text-[15px] ${me ? `border-t border-white/10 bg-espresso text-white ${last ? "rounded-b-[20px]" : ""}` : "border-t border-line text-ink/80"}`}
                            >
                              {c.profile[r.key]}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Reveal>
            </section>
          )}
        </>
      )}

      {/* 특징 3가지 (필러처럼 after-ba 면 전후사진 아래로) */}
      {story ? (
        story.featuresPlacement !== "after-ba" && (
          <StoryFeatures title={t.title} story={story} />
        )
      ) : (
        <section className="mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-36">
          <SectionHead en="Point" title={`프라베일 ${t.title}의 특징`} />
          <ol className="no-scrollbar -mx-5 mt-12 flex scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 md:mx-0 md:mt-16 md:grid md:grid-cols-3 md:gap-px md:overflow-hidden md:rounded-[24px] md:border md:border-line md:bg-line md:px-0">
            {t.points.map((p, i) => (
              <Reveal
                as="li"
                key={p.title}
                delay={i * 120}
                className="group min-w-[78%] snap-start rounded-[24px] border border-line bg-white p-8 transition-colors duration-500 hover:bg-ivory md:min-w-0 md:rounded-none md:border-0 md:p-10"
              >
                <span className="font-display text-[44px] leading-none font-extralight text-gold/60 transition-colors duration-500 group-hover:text-gold md:text-[56px]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-8 text-xl font-semibold tracking-[-0.02em] md:text-2xl">
                  {p.title}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">
                  {p.text}
                </p>
              </Reveal>
            ))}
          </ol>
        </section>
      )}

      {/* 세부 시술 */}
      {t.items && (
        <section className="bg-espresso px-5 py-24 text-white md:px-10 md:py-32">
          <div className="mx-auto max-w-[1400px]">
            <SectionHead
              en={t.itemsEn ?? (byArea || t.itemsTitle ? "By Area" : "Program")}
              tone="dark"
              title={
                // 제목을 따로 적어 두었으면 그것을 쓴다 (부위가 아닌 프로그램 목록 등)
                t.itemsTitle ??
                (byArea ? (
                  <>
                    {t.title}, 부위별로
                    <br className="md:hidden" /> 어떻게 다른가요?
                  </>
                ) : (
                  `${t.title} 세부 시술`
                ))
              }
            />
            {byArea ? (
              <AreaRows items={t.items} />
            ) : (
              <ul
                className={`mt-12 grid gap-3 md:mt-16 ${t.items.length > 4 ? "grid-cols-2 lg:grid-cols-4" : t.items.length === 4 ? "md:grid-cols-2 lg:grid-cols-4" : t.items.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}
              >
                {t.items.map((it, i) => (
                  <Reveal
                    as="li"
                    key={it.name}
                    delay={(i % 4) * 80}
                    className="group rounded-[20px] border border-white/12 p-6 transition duration-500 hover:border-gold/60 hover:bg-white/[0.04] md:p-8"
                  >
                    {it.image && (
                      <div className="relative -mx-2 -mt-2 mb-6 overflow-hidden rounded-[14px] md:-mx-4 md:-mt-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={it.image}
                          alt={it.alt ?? `${it.name} 장비`}
                          loading="lazy"
                          className="aspect-[4/3] w-full bg-[#f3f0eb] object-contain transition-[scale] duration-[1.2s] group-hover:scale-105"
                        />
                        {/* AI 설명용 이미지는 사진 바로 아래에 그 사실을 적어 둔다 */}
                        {it.caption && (
                          <p className="absolute right-3 bottom-3 max-w-[80%] text-right text-[10px] leading-snug text-white/90 [text-shadow:0_1px_4px_rgba(0,0,0,0.85)]">
                            {it.caption}
                          </p>
                        )}
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-display text-xs tracking-[0.2em] text-taupe">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {!it.image && hasFaceZone(it.name) && (
                        <span className="-mt-2 -mr-2 grid h-[72px] w-[72px] shrink-0 place-items-center rounded-full bg-white/[0.06] text-white transition duration-500 group-hover:bg-gold/15 md:h-20 md:w-20">
                          <FaceZoneIcon
                            name={it.name}
                            className="h-11 w-11 md:h-12 md:w-12"
                          />
                        </span>
                      )}
                    </div>
                    <h3 className="mt-6 text-lg font-semibold md:text-xl">
                      {it.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/55">
                      {it.text}
                    </p>
                  </Reveal>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* 누가 상담하고 시술하나요? */}
      {!story && doctorSection}

      {/* 병원 고르는 기준 */}
      {!story && (
        <section className="mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-36">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div>
              <SectionHead
                en="How to choose"
                title={
                  <>
                    {area}에서 {t.title} 병원,
                    <br className="hidden md:block" /> 무엇을 확인할까요?
                  </>
                }
              />
              <p className="mt-5 text-[15px] leading-relaxed text-muted">
                시술 전에 확인해 보면 좋은 다섯 가지와, 프라베일이 지키는 방식을
                함께 정리했습니다.
              </p>
            </div>
            <MoreToggle hidden={3} label="확인할 점 더 보기">
              <ol className="border-t border-ink/80">
                {chooseCriteria(t.title, g.pain).map((c, i) => (
                  <Reveal
                    as="li"
                    key={c.q}
                    delay={i * 80}
                    className={`grid gap-2 border-b border-line py-7 md:grid-cols-[56px_1fr_1.2fr] md:gap-6 md:py-8 ${i >= 2 ? "more-item" : ""}`}
                  >
                    <span className="font-display text-sm text-gold">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="text-[17px] font-semibold tracking-[-0.02em] md:text-lg">
                      {c.q}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-muted">
                      <span className="mr-2 text-ink">프라베일은</span>
                      {c.a}
                    </p>
                  </Reveal>
                ))}
              </ol>
            </MoreToggle>
          </div>
        </section>
      )}

      {/* 쉬어 가는 사진: 병원 공간 (시술마다 다른 사진) */}
      {!story && (
        <section
          aria-label="프라베일 공간"
          className="relative h-[52svh] min-h-[340px] overflow-hidden md:h-[72svh]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={space}
            alt={`${hospital.name} 내부`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(24,19,15,0.05),rgba(24,19,15,0.55))]" />
          <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-12 text-white md:px-10 md:pb-16">
            <p className="font-display text-xs tracking-[0.35em] text-[#f1e2c6] uppercase">
              Praveil Clinic
            </p>
            <p className="mt-3 text-[22px] leading-snug font-light tracking-[-0.03em] md:text-[34px]">
              상담부터 회복까지,
              <br />
              <span className="font-semibold">한 공간에서 편안하게.</span>
            </p>
          </div>
        </section>
      )}

      {/* 시술 과정 (+ 보호 장비 안내) */}
      {story ? (
        <>
          <StoryProcess title={t.title} story={story} />
          {story.protection && (
            <StoryProtection protection={story.protection} />
          )}
        </>
      ) : (
        <section className="bg-ivory px-5 py-24 md:px-10 md:py-32">
          <div className="mx-auto max-w-[1400px]">
            <SectionHead
              en="Process"
              title={`${t.title}, 어떻게 진행되나요?`}
            />
            <ol className="relative mt-14 grid gap-10 md:mt-20 md:grid-cols-4 md:gap-6">
              <span
                aria-hidden
                className="absolute top-7 right-[12.5%] left-[12.5%] hidden h-px bg-gold/40 md:block"
              />
              {treatmentSteps.map((s, i) => (
                <Reveal
                  as="li"
                  key={s.title}
                  delay={i * 120}
                  className="relative flex gap-5 md:flex-col md:items-center md:text-center"
                >
                  <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full border border-gold bg-white font-display text-lg text-gold">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold md:mt-6">{s.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      {s.text}
                    </p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* 효과 발현 기간 및 유지 기간 */}
      <section
        id="result"
        className="scroll-mt-36 px-3 pt-16 md:scroll-mt-44 md:px-6 md:pt-24"
      >
        <div className="relative mx-auto max-w-[1560px] overflow-hidden rounded-[28px] bg-espresso px-6 py-16 text-white md:rounded-[40px] md:px-16 md:py-24">
          <div className="absolute inset-0 bg-[radial-gradient(50%_70%_at_10%_0%,rgba(168,142,106,0.28),transparent_70%)]" />
          <div className="relative">
            <SectionHead
              en="Result"
              tone="dark"
              title={g.timelineTitle ?? `${t.title} 효과 발현 기간 및 유지 기간`}
            />
            {g.timelineLead && (
              <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-white/60 md:text-base">
                {g.timelineLead}
              </p>
            )}
            <ol className="no-scrollbar -mx-6 mt-12 flex scroll-px-6 gap-3 overflow-x-auto overscroll-x-contain px-6 md:mx-0 md:mt-20 md:grid md:grid-cols-4 md:gap-px md:overflow-hidden md:rounded-[20px] md:bg-white/10 md:px-0">
              {g.timeline.map((s, i) => (
                <Reveal
                  as="li"
                  key={s.when}
                  delay={i * 120}
                  className="min-w-[78%] snap-start rounded-[20px] border border-white/10 bg-espresso p-7 md:min-w-0 md:rounded-none md:border-0 md:p-8"
                >
                  <span aria-hidden className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-gold ring-4 ring-gold/20" />
                    <span className="h-px flex-1 bg-white/15" />
                  </span>
                  <p className="mt-6 font-display text-[22px] font-light tracking-[-0.01em] text-[#f1e2c6] md:text-[26px]">
                    {s.when}
                  </p>
                  <h3 className="mt-6 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/60">
                    {s.text}
                  </p>
                </Reveal>
              ))}
            </ol>
            <p className="mt-8 text-xs text-white/45">
              ※ 효과가 나타나는 시기와 유지 기간은 피부 상태 · 나이 · 생활
              습관에 따라 개인차가 있습니다.
            </p>
          </div>
        </div>
      </section>

      {/* 통증 · 회복 · 주의사항 */}
      <section
        id="aftercare"
        className="mx-auto max-w-[1400px] scroll-mt-36 px-5 pt-24 pb-6 md:scroll-mt-44 md:px-10 md:py-36"
      >
        <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
          <div className="lg:sticky lg:top-36 lg:self-start">
            <SectionHead
              en="Aftercare"
              title={
                <>
                  <span className="block">{t.title}</span>
                  <span className="block">통증 · 회복 · 주의사항</span>
                </>
              }
            />
            <p className="mt-5 text-[15px] leading-relaxed text-muted md:text-[17px]">
              시술 전 꼭 확인해 주세요.
            </p>
          </div>
          <ol className="grid">
            {[
              { en: "Pain", q: `${t.title}, 아프지 않나요?`, a: g.pain },
              { en: "Recovery", q: "회복은 얼마나 걸리나요?", a: g.recovery },
              {
                en: "Caution",
                q: "시술 전후 주의사항 · 부작용",
                list: [...t.cautions, ...commonCautions],
              },
            ].map((c, i) => (
              <Reveal
                as="li"
                key={c.q}
                delay={i * 140}
                className="ac-row group relative grid gap-4 py-9 md:grid-cols-[120px_1fr] md:gap-8 md:py-12"
              >
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-px bg-line"
                />
                <span
                  aria-hidden
                  className="ac-line absolute inset-x-0 top-0 h-px origin-left bg-gold"
                />
                <div className="flex items-baseline gap-3 md:block">
                  <p className="font-display text-[40px] leading-none font-light text-gold transition-transform duration-500 group-hover:-translate-y-1 md:text-[56px]">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <p className="font-display text-xs tracking-[0.3em] text-muted uppercase md:mt-3">
                    {c.en}
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold tracking-[-0.02em] md:text-[22px]">
                    {c.q}
                  </h3>
                  {c.a && (
                    <p className="mt-4 text-[15px] leading-[1.85] text-muted md:text-[17px]">
                      {c.a}
                    </p>
                  )}
                  {c.list && (
                    <ul className="mt-5 grid gap-3 text-[15px] leading-relaxed text-muted md:text-base">
                      {c.list.map((x, k) => (
                        <li
                          key={x}
                          className="ac-item flex gap-3"
                          style={
                            {
                              "--d": `${300 + k * 90}ms`,
                            } as React.CSSProperties
                          }
                        >
                          <svg
                            aria-hidden
                            viewBox="0 0 16 16"
                            className="mt-[5px] h-3.5 w-3.5 shrink-0 text-gold"
                          >
                            <path
                              d="M3 8.5l3 3 7-7"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          {x}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 비용 */}
      {(!story || story.showPrices) && (
        <section
          id="price"
          className="scroll-mt-36 px-3 md:scroll-mt-44 md:px-6"
        >
          <div
            className={`mx-auto grid max-w-[1560px] grid-cols-1 gap-10 rounded-[28px] bg-ivory px-6 py-16 md:rounded-[40px] md:px-16 md:py-20 ${priceSplit.matrix.length ? "" : "lg:grid-cols-[0.8fr_1.2fr] lg:gap-20"}`}
          >
            <div>
              <SectionHead en="Price" title={`${t.title} 비용은 어떻게 되나요?`} />
              <p className="mt-5 text-[15px] leading-relaxed text-muted">
                표시된 비용은 본원의 시술 비용이며, 시술 범위와 구성에 따른
                정확한 비용은 상담 시 안내해 드립니다.
              </p>
            </div>
            {/* 부위 × 제품이 반복되는 가격(필러 · 보톡스)은 한 표로, 나머지는 카드 */}
            {priceSplit.matrix.length ? (
              <div className="grid min-w-0 gap-6">
                <PriceMatrix procedures={priceSplit.matrix} />
                {priceSplit.rest.length > 0 && (
                  // 한 장만 남으면 표 아래에서 반쪽만 차지해 허전하므로 가로를 꽉 채운다
                  <div
                    className={`grid gap-3 ${priceSplit.rest.length > 1 ? "md:grid-cols-2" : ""}`}
                  >
                    {priceSplit.rest.map((p) => (
                      <PriceCard key={p.slug} p={p} />
                    ))}
                  </div>
                )}
              </div>
            ) : prices.length ? (
              <div className="grid gap-3">
                {prices.map((p) => (
                  <PriceCard key={p.slug} p={p} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col justify-center rounded-[20px] bg-white p-8 md:p-10">
                <p className="text-lg font-semibold tracking-[-0.02em] md:text-xl">
                  {t.title} 비용은 상담 후 안내해 드립니다.
                </p>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">
                  {hospital.kakaoUrl ? "전화 · 카카오톡으로" : "전화로"} 원하는
                  부위를 알려 주시면 대략적인 비용을 먼저 안내해 드릴 수
                  있습니다.
                </p>
                <div className="mt-8 flex flex-wrap gap-2.5">
                  <a
                    href={`tel:${hospital.phone}`}
                    className="flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm transition hover:border-gold"
                  >
                    <Phone className="h-4 w-4" strokeWidth={1.6} />
                    {hospital.phone}
                  </a>
                  {hospital.kakaoUrl && (
                    <a
                      href={hospital.kakaoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm transition hover:border-gold"
                    >
                      <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                      카카오톡 문의
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 전후사진: 실제 사례 목록 (없으면 같은 모양의 빈 카드) */}
      <section className="mx-auto max-w-[1400px] px-5 pt-16 md:px-10 md:pt-28">
        <BaPreview cases={baCases} title={t.title} />
      </section>

      {story?.featuresPlacement === "after-ba" && (
        <StoryFeatures title={t.title} story={story} layout="cards" />
      )}

      {/* 자주 묻는 질문 */}
      <section
        id="faq"
        className={`mx-auto max-w-[1400px] scroll-mt-36 px-5 md:scroll-mt-44 md:px-10 ${story ? "pt-20 pb-10 md:pt-32 md:pb-16" : "py-24 md:py-32"}`}
      >
        <div>
          <p className="font-display text-xs tracking-[0.35em] text-gold uppercase">
            FAQ
          </p>
          <h2 className="mt-4 text-[28px] leading-snug font-bold tracking-[-0.03em] text-balance break-keep md:text-[40px]">
            {t.title} 자주 묻는 질문
          </h2>
          <p className="mt-3 text-[15px] text-muted">
            {t.title} 상담 시 자주 묻는 질문을 정리했습니다.
          </p>
        </div>
        <div className="mt-10 md:mt-12">
          <FaqList items={faq} mobileLimit={4} variant="pill" />
        </div>
      </section>

      {/* 장비 시술: 의료진은 자주 묻는 질문 아래 */}
      {story && <div className="pb-16 md:pb-24">{doctorSection}</div>}

      {columns.length > 0 && (
        <section
          aria-label="관련 원장칼럼"
          className="mx-auto max-w-[1400px] px-5 pb-16 md:px-10 md:pb-24"
        >
          <SectionHead en="Column" title="관련 원장칼럼" />
          <ul className="mt-8 border-t border-ink/80">
            {columns.map((post) => (
              <li key={post.id} className="border-b border-line">
                <Link
                  href={postHref(post)}
                  className="group flex items-center gap-4 py-5 transition-colors hover:text-mocha md:gap-8 md:py-6"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:items-center md:gap-8">
                    <span className="flex-1 text-base leading-relaxed font-medium break-keep [overflow-wrap:anywhere] md:text-lg">
                      {post.title}
                    </span>
                    <span className="shrink-0 font-display text-xs tracking-widest text-muted">
                      {formatDate(post.createdAt)}
                    </span>
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="h-5 w-5 shrink-0 text-gold transition-transform group-hover:translate-x-1"
                    strokeWidth={1.5}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {story && (
        <>
          <BlogSection posts={blog} />
          <NaverReviews />
        </>
      )}

      {/* 상담 안내: 장비 시술 페이지는 바로 아래 푸터(지도 · 진료시간 · 전화 · 예약)와 겹쳐 생략 */}
      {story ? (
        <span id="visit" aria-hidden className="block scroll-mt-0" />
      ) : (
        <ConsultCta
          id="visit"
          hospital={hospital}
          title={`나에게 맞는 ${t.title},`}
        />
      )}
    </>
  );
}
