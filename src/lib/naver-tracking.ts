// 광고 설치 안내에서 발급된 공개 사이트 식별자 (로그인/API 비밀키가 아님).
export const NAVER_ADS_ID = "s_3a5efadbf90e";

// 클릭 의도만 집계한다. 예약 완료(schedule) 또는 상담 신청 완료(lead)가 아니다.
export type NaverConversion = "custom001" | "custom002";
export type NaverWindow = Window & {
  wcs_add?: Record<string, string>;
  wcs?: {
    inflow?: (domain: string) => void;
    trans?: (event: { type: NaverConversion }) => void;
  };
  wcs_do?: () => void;
};

export function isNaverAdsHost(hostname: string) {
  return hostname === "praveil.com" || hostname === "www.praveil.com";
}

export function naverConversionForHref(href: string, baseUrl: string) {
  try {
    const url = new URL(href, baseUrl);
    if (url.protocol === "tel:") return "custom002" as const;
    if (
      url.protocol === "https:" &&
      ["booking.naver.com", "m.booking.naver.com"].includes(url.hostname) &&
      /^\/booking\/13\/bizes\/466071(?:\/|$)/.test(url.pathname)
    ) {
      return "custom001" as const;
    }
  } catch {}
  return null;
}

function selectAccount(w: NaverWindow, accountId: string) {
  w.wcs_add = w.wcs_add || {};
  w.wcs_add.wa = accountId;
}

// SDK는 호출 시 wa를 읽는다. 애널리틱스와 광고 각각 1회 전송하고
// 광고 ID를 마지막에 설정해 이후 클릭 전환도 광고 계정으로 보낸다.
export function sendNaverPageViews(w: NaverWindow, analyticsId?: string) {
  if (!w.wcs || !w.wcs_do) return false;
  const adsEnabled = isNaverAdsHost(w.location.hostname);
  if (adsEnabled) w.wcs.inflow?.("praveil.com");
  for (const id of new Set(
    [analyticsId, adsEnabled ? NAVER_ADS_ID : undefined].filter(
      (id): id is string => Boolean(id),
    ),
  )) {
    selectAccount(w, id);
    w.wcs_do();
  }
  return true;
}

export function sendNaverConversion(w: NaverWindow, type: NaverConversion) {
  if (!isNaverAdsHost(w.location.hostname) || !w.wcs?.trans) return false;
  selectAccount(w, NAVER_ADS_ID);
  w.wcs.trans({ type });
  return true;
}
