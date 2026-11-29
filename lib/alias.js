/** 地方叫法 ↔ 通用叫法，只在展示层用，不参与食材匹配 */
const COMMON = {
  洋芋: "土豆",
  番茄: "西红柿",
  酸腌菜: "酸菜",
  青蚕豆: "蚕豆",
  儿菜: "抱子芥",
  豌豆尖: "豌豆苗",
  香干: "豆腐干",
  北豆腐: "老豆腐",
  腐竹: "豆筋",
  木耳: "黑木耳",
  藜麦: "藜麦米",
};

export function commonName(name) {
  const n = String(name || "");
  return COMMON[n] || "";
}
