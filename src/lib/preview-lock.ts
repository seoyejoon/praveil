// 컨펌 기간 잠금 설정 (middleware · 사이트맵이 함께 씀)
// 전체 공개할 때는 LOCKED 를 false 로 바꾸면 됨
// 로컬 확인용: PREVIEW_UNLOCK=1 pnpm start 로 켜면 잠금 없이 모든 페이지가 열림 (파일은 그대로 둠, 실서버에는 넣지 말 것)
export const LOCKED = true;

// 잠금 중에도 공개하는 페이지
export const OPEN = [
  /^\/$/,
  /^\/lifting\/coolsonic\/?$/,
  /^\/petit\/filler\/?$/,
  // PR 2~11 공개 승인: 검토가 끝난 시술 페이지 10개만 추가합니다.
  /^\/lifting\/(coolphase|laser|thread)\/?$/,
  /^\/petit\/botox\/?$/,
  /^\/skin\/(retuo|booster|collagen)\/?$/,
  /^\/acne-pore\/?$/,
  /^\/removal\/(hair|tattoo)\/?$/,
  // 2026-12-12 묶음 페이지 분리: 이미 공개된 묶음 안의 시술이 각자 주소를 가짐
  /^\/lifting\/laser\/(shrink|potenza|clarity)\/?$/,
  /^\/lifting\/thread\/(qtl|jamber)\/?$/,
  /^\/skin\/booster\/(rejuran|exosome)\/?$/,
  /^\/skin\/collagen\/(juvelook|ultracol)\/?$/,
  // 2026-11-01 병원 요청으로 공개: 병원소개 · 의료진 · 오시는길
  /^\/about\/(philosophy|doctor)\/?$/,
  /^\/location\/?$/,
  /^\/notice(\/.*)?$/,
  // 2026-11-19 병원 요청: 원장칼럼 글 주소를 /column/글번호 로 (공지 · 이벤트는 /notice 그대로)
  /^\/column(\/.*)?$/,
  /^\/before-after(\/.*)?$/,
  /^\/terms\/?$/,
  /^\/privacy\/?$/,
  /^\/preparing\/?$/,
];

export const isOpen = (path: string) =>
  !LOCKED ||
  process.env.PREVIEW_UNLOCK === "1" ||
  OPEN.some((r) => r.test(path || "/"));
