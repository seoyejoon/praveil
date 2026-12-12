"use client";

import { ArrowLeftRight } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

// 하위 시술 바꿔 보기 (예: 스킨부스터 → 리쥬란힐러 · 엑소좀). 두 가지 방식:
// 1) 주소가 따로 있는 시술 (current 를 줌): 버튼이 링크이고, 누르면 그 시술 주소(/skin/booster/exosome)로 이동
// 2) 한 페이지 안에서 바꾸는 시술 (보톡스 얼굴 · 바디): 서버는 모든 시술을 그려 두고, 화면에 붙은 뒤 고른 것만 남김
//    주소는 ?type=body (첫 번째 시술은 주소 그대로)
// - 첫 화면 제목 아래 버튼: 맨 위에서 바꿈
// - 화면 아래 떠 있는 버튼: 지금 읽던 섹션 그대로 다른 시술로 바꿈
type Variant = { key: string; label: string; title: string; href?: string };
type Ctx = {
  variants: Variant[];
  active: number;
  select: (i: number, keep: boolean, from?: Element) => void;
};

const SwitchContext = createContext<Ctx | null>(null);
const HEADER = 120;

// 다른 시술로 바꾼 뒤 돌아갈 자리. 주소가 바뀌면 화면이 새로 그려지므로 컴포넌트 밖에 둔다.
// top: 누른 링크가 있던 섹션의 화면 위치 (그 자리 그대로 다른 시술로 바꿈)
let pendingJump: {
  sig: string;
  index: number;
  ratio: number;
  top?: number;
} | null = null;

// 섹션 제목에서 시술 이름 · 조사를 빼고 비교 ("리쥬란힐러, 어떤 시술인가요?" = "엑소좀, 어떤 시술인가요?")
const signature = (el: Element, labels: string[]) => {
  let t = el.querySelector("h2")?.textContent ?? "";
  for (const l of labels) t = t.split(l).join("");
  return t.replace(/^\s*(을|를|은|는|이|가|의|,)\s*/, "").trim();
};

export default function TreatmentSwitch({
  variants,
  current,
  children,
}: {
  variants: Variant[];
  /** 주소가 따로 있는 시술: 지금 주소의 시술 순서. 주면 children 은 그 시술 하나 */
  current?: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const linked = current !== undefined;
  const [picked, setActive] = useState(0);
  const active = current ?? picked;
  const [mounted, setMounted] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // 섹션 제목에서 뺄 이름: 시술 이름(긴 것부터) · 버튼 이름
  const labels = [
    ...variants.map((v) => v.title),
    ...variants.map((v) => v.label),
  ].sort((a, b) => b.length - a.length);

  useEffect(() => {
    if (!linked) {
      const key = new URLSearchParams(location.search).get("type");
      const i = variants.findIndex((v) => v.key === key);
      if (i > 0) setActive(i);
    }
    setMounted(true);
  }, [variants, linked]);

  const sections = () =>
    Array.from(box.current?.querySelectorAll("section") ?? []).filter((s) =>
      s.querySelector("h2"),
    );

  const select = useCallback(
    (i: number, keep: boolean, from?: Element) => {
      if (i === active) return;
      pendingJump = null;
      const list0 = sections();
      const at = from ? list0.indexOf(from as HTMLElement) : -1;
      if (from && at >= 0) {
        pendingJump = {
          sig: signature(from, labels),
          index: at,
          ratio: 0,
          top: from.getBoundingClientRect().top,
        };
      } else if (keep) {
        // 지금 화면 위쪽에 걸친 섹션과, 그 안에서 얼마나 읽었는지
        const list = sections();
        let index = -1;
        list.forEach((s, n) => {
          if (s.getBoundingClientRect().top <= HEADER) index = n;
        });
        if (index >= 0) {
          const r = list[index].getBoundingClientRect();
          pendingJump = {
            sig: signature(list[index], labels),
            index,
            ratio: Math.min(1, (HEADER - r.top) / r.height),
          };
        }
      }
      if (linked) {
        // 읽던 자리를 지킬 때는 맨 위로 올리지 않고, 새 화면이 그려진 뒤 같은 섹션으로 맞춘다
        router.push(variants[i].href!, { scroll: !keep });
        return;
      }
      setActive(i);
      const url = new URL(location.href);
      if (i === 0) url.searchParams.delete("type");
      else url.searchParams.set("type", variants[i].key);
      history.replaceState(history.state, "", url);
      if (!keep) window.scrollTo({ top: 0 });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active, variants, linked],
  );

  // 바꾼 뒤: 같은 섹션(제목이 같은 것, 없으면 같은 순서)으로 이동
  useLayoutEffect(() => {
    const p = pendingJump;
    if (!p) return;
    pendingJump = null;
    const list = sections();
    const target =
      list.find((s) => signature(s, labels) === p.sig) ??
      list[Math.min(p.index, list.length - 1)];
    if (!target) return;
    const r = target.getBoundingClientRect();
    window.scrollTo({
      top:
        p.top !== undefined
          ? window.scrollY + r.top - p.top
          : window.scrollY + r.top - HEADER + p.ratio * r.height,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // 본문 안 링크(예: 비교표의 '엑소좀 보기')가 같은 페이지의 다른 시술이면, 새로 열지 않고 그 자리에서 바꿈
  const onClick = (e: React.MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    const a = (e.target as Element).closest("a[href]");
    if (!a) return;
    const url = new URL((a as HTMLAnchorElement).href);
    if (url.origin !== location.origin) return;
    if (!linked && url.pathname !== location.pathname) return;
    const i = linked
      ? variants.findIndex((v) => v.href === url.pathname)
      : variants.findIndex((v) => v.key === url.searchParams.get("type"));
    if (i < 0) return;
    e.preventDefault();
    // 첫 화면의 전환 버튼은 맨 위에서 바꿈, 본문 링크는 읽던 자리 그대로
    if (a.hasAttribute("data-switch-top")) return select(i, false);
    const from = sections().find((s) => s.contains(a));
    select(i, true, from);
  };

  return (
    <SwitchContext.Provider value={{ variants, active, select }}>
      <div ref={box} onClickCapture={onClick}>
        {linked ? (
          <div data-variant={variants[active].key}>{children}</div>
        ) : (
          (children as React.ReactNode[]).map((child, i) =>
          i === active ? (
            <div key={variants[i].key} data-variant={variants[i].key}>
              {child}
            </div>
          ) : mounted ? null : (
            <div key={variants[i].key} data-variant={variants[i].key} hidden>
              {child}
            </div>
          ),
          )
        )}
      </div>
      <FloatingSwitch />
    </SwitchContext.Provider>
  );
}

/** 첫 화면 제목 아래 전환 버튼 */
export function HeroSwitch() {
  const ctx = useContext(SwitchContext);
  if (!ctx) return null;
  return (
    <div
      role={ctx.variants[0].href ? undefined : "tablist"}
      aria-label="시술 선택"
      className="inline-flex max-w-full rounded-full border border-ink/10 bg-white/75 p-1.5 shadow-[0_10px_30px_-18px_rgba(40,30,20,0.5)] backdrop-blur-sm"
    >
      {ctx.variants.map((v, i) => {
        const on = i === ctx.active;
        const cls = `rounded-full px-4 py-3 text-[14px] whitespace-nowrap transition duration-300 md:px-7 md:text-[15px] ${on ? "bg-ink font-semibold text-white" : "text-ink/60 hover:text-ink"}`;
        // 주소가 따로 있는 시술은 링크 (검색엔진이 따라갈 수 있게). 누르면 TreatmentSwitch 가 받아서 이동
        return v.href ? (
          <a
            key={v.key}
            href={v.href}
            data-switch-top
            aria-current={on ? "page" : undefined}
            className={cls}
          >
            {v.label}
          </a>
        ) : (
          <button
            key={v.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => ctx.select(i, false)}
            className={cls}
          >
            {v.label}
          </button>
        );
      })}
    </div>
  );
}

/** 화면 아래 떠 있는 전환 버튼 (첫 화면을 지나면 나타나고, 맨 아래 상담 안내 근처에선 숨김) */
function FloatingSwitch() {
  const ctx = useContext(SwitchContext);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const footer = document.querySelector("footer");
      const nearEnd = footer
        ? footer.getBoundingClientRect().top < innerHeight
        : false;
      setShow(scrollY > innerHeight * 0.7 && !nearEnd);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  if (!ctx) return null;
  return (
    <div
      className={`fixed bottom-5 left-1/2 z-30 -translate-x-1/2 transition-[opacity,translate] duration-500 md:bottom-8 ${show ? "" : "pointer-events-none translate-y-4 opacity-0"}`}
    >
      <div
        role={ctx.variants[0].href ? undefined : "tablist"}
        aria-label="같은 내용으로 다른 시술 보기"
        className="flex items-center gap-1 rounded-full bg-espresso/95 p-1.5 pl-3 text-white shadow-[0_12px_32px_-12px_rgba(40,30,20,0.55)] backdrop-blur-md"
      >
        <ArrowLeftRight
          aria-hidden
          className="mr-1 h-4 w-4 shrink-0 text-taupe"
          strokeWidth={1.6}
        />
        {ctx.variants.map((v, i) => {
          const on = i === ctx.active;
          const cls = `rounded-full px-4 py-2 text-[13px] whitespace-nowrap transition duration-300 md:px-5 md:text-sm ${on ? "bg-white font-semibold text-ink" : "text-white/70 hover:text-white"}`;
          return v.href ? (
            <a
              key={v.key}
              href={v.href}
              aria-current={on ? "page" : undefined}
              onClick={(e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey) return;
                e.preventDefault();
                ctx.select(i, true);
              }}
              className={cls}
            >
              {v.label}
            </a>
          ) : (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => ctx.select(i, true)}
              className={cls}
            >
              {v.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
