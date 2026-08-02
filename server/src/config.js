// =====================================================================
//  منطق التسعير والأرباح — مصدر الحقيقة الوحيد
// =====================================================================

// سعر النقطة الواحدة للمشتري (بالدولار)
export const COIN_PRICE_USD = 0.014;

// حصة المضيف من قيمة كل هدية (50%)
export const HOST_SHARE = 0.5;

// الحد الأدنى للسحب (بالنقاط) — يقابل تقريباً 5$ من الأرباح
export const MIN_WITHDRAW_COINS = 1000;

// قيمة النقاط بالدولار (قيمة سوقية كاملة)
export function coinsToUSD(coins) {
  return Math.round(coins * COIN_PRICE_USD * 100) / 100;
}

// أرباح المضيف بالدولار من عدد نقاط الأرباح
// ملاحظة: نقاط الأرباح مخزّنة أصلاً بعد ضرب الحصة، فتُحوّل مباشرة
export function earningsCoinsToUSD(earnCoins) {
  return Math.round(earnCoins * COIN_PRICE_USD * 100) / 100;
}

// عدد نقاط الأرباح التي يكسبها المضيف من هدية بقيمة coins
export function hostEarnCoins(giftCoins) {
  return Math.round(giftCoins * HOST_SHARE);
}
