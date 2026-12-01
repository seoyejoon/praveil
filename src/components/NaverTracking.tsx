"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  isNaverAdsHost,
  isNaverDebug,
  naverConversionForHref,
  sendNaverConversion,
  sendNaverPageViews,
  type NaverWindow,
} from "@/lib/naver-tracking";

export default function NaverTracking({ analyticsId }: { analyticsId?: string }) {
  const pathname = usePathname();
  const [adsEnabled, setAdsEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const lastPage = useRef("");

  useEffect(() => {
    setAdsEnabled(isNaverAdsHost(window.location.hostname));
  }, []);

  useEffect(() => {
    if (!ready) return;
    const key = `${window.location.href}|${analyticsId || ""}`;
    if (lastPage.current === key) return;
    try {
      if (sendNaverPageViews(window as NaverWindow, analyticsId)) {
        lastPage.current = key;
      }
    } catch {}
  }, [pathname, analyticsId, ready]);

  useEffect(() => {
    if (!adsEnabled) return;
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      const type = naverConversionForHref(anchor.href, window.location.href);
      if (!type) return;
      // 검수 주소에서는 실제 전화 앱/예약 화면을 열지 않고 클릭 전송만 확인.
      // 일반 방문자의 이동/전화 동작은 막거나 지연하지 않는다.
      if (isNaverDebug(window.location.search)) event.preventDefault();
      try {
        sendNaverConversion(window as NaverWindow, type);
      } catch {}
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [adsEnabled]);

  if (!analyticsId && !adsEnabled) return null;
  return (
    <Script
      id="naver-wcs"
      src="https://wcs.naver.net/wcslog.js"
      strategy="afterInteractive"
      onReady={() => setReady(true)}
    />
  );
}
