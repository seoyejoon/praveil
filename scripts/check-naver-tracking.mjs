// 순수 추적 로직 검증. 외부 요청/실제 전환/전화 발신 없음.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/naver-tracking.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const context = { exports: {}, URL, Set };
vm.runInNewContext(compiled, context);
const { NAVER_ADS_ID, isNaverDebug, naverConversionForHref, sendNaverPageViews, sendNaverConversion } = context.exports;
assert.equal(isNaverDebug("?naver_debug=1"), true);
assert.equal(isNaverDebug("?utm_source=naver&naver_debug=1"), true);
assert.equal(isNaverDebug("?naver_debug=10"), false);
assert.equal(isNaverDebug("?utm_source=naver"), false);
const base = "https://praveil.com/petit/filler";
const cases = [
  ["https://m.booking.naver.com/booking/13/bizes/466071", "custom001"],
  ["https://booking.naver.com/booking/13/bizes/466071/items/1?area=web", "custom001"],
  ["tel:032-429-7522", "custom002"],
  ["/location", null],
  ["https://m.booking.naver.com.evil.example/booking/13/bizes/466071", null],
  ["https://m.booking.naver.com/booking/13/bizes/4660710", null],
  ["https://m.booking.naver.com/booking/13/bizes/999999", null],
  ["https://example.com/?next=booking.naver.com", null],
  ["javascript:alert(1)", null],
];
for (const [href, expected] of cases) assert.equal(naverConversionForHref(href, base), expected);

function fakeWindow(hostname = "praveil.com") {
  const calls = [];
  const w = {
    location: { hostname },
    wcs_add: {},
    wcs: {
      inflow: (domain) => calls.push(["inflow", domain]),
      trans: (event) => calls.push(["conversion", w.wcs_add.wa, event.type, event.value]),
    },
    wcs_do: () => calls.push(["pv", w.wcs_add.wa]),
  };
  return { w, calls };
}
const { w, calls } = fakeWindow();
assert.equal(sendNaverPageViews(w, "843469a6eb9438"), true);
assert.deepEqual(calls, [["inflow", "praveil.com"], ["pv", "843469a6eb9438"], ["pv", NAVER_ADS_ID]]);
// 다른 태그가 전역 ID를 바꾸더라도 클릭 직전에 광고 ID를 다시 선택한다.
w.wcs_add.wa = "843469a6eb9438";
assert.equal(sendNaverConversion(w, "custom001"), true);
assert.equal(sendNaverConversion(w, "custom002"), true);
assert.deepEqual(calls.slice(3), [["conversion", NAVER_ADS_ID, "custom001", "50000"], ["conversion", NAVER_ADS_ID, "custom002", "50000"]]);
assert.equal(calls.filter(([kind]) => kind === "pv").length, 2, "클릭이 추가 PV를 만들면 안 됨");

const sameId = fakeWindow();
sendNaverPageViews(sameId.w, NAVER_ADS_ID);
assert.equal(sameId.calls.filter(([kind]) => kind === "pv").length, 1);
for (const host of ["localhost", "admin.praveil.com", "praveil.com.evil.example"]) {
  const preview = fakeWindow(host);
  sendNaverPageViews(preview.w, "843469a6eb9438");
  assert.deepEqual(preview.calls, [["pv", "843469a6eb9438"]]);
  assert.equal(sendNaverConversion(preview.w, "custom001"), false);
}
const noSdk = { location: { hostname: "praveil.com" } };
assert.equal(sendNaverPageViews(noSdk, "843469a6eb9438"), false);
assert.equal(sendNaverConversion(noSdk, "custom001"), false);
console.log("PASS: 예약/전화 구분, 다른 병원·위장 주소 제외, 계정별 PV 1회, 전환 1회, 추가 PV 없음, 동일 ID 중복 방지, 운영 호스트 제한, SDK 미수신 처리");
