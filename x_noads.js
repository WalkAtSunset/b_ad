// X (Twitter) 去广告：删除 GraphQL 响应中的推广条目
const REMOVE_WHO_TO_FOLLOW = true; // 不想屏蔽“推荐关注”就改成 false

const raw = $response.body;
let removed = 0;

function isAd(item) {
  if (!item || typeof item !== "object") return false;
  const id = item.entryId || item.entry_id || "";
  if (/promoted/i.test(id)) return true;
  if (REMOVE_WHO_TO_FOLLOW && /^who-?to-?follow/i.test(id)) return true;
  const c = (item.content && (item.content.itemContent || item.content.content || item.content)) ||
            (item.item && (item.item.itemContent || item.item.content));
  return !!(c && (c.promotedMetadata || c.promoted_metadata));
}

function clean(node) {
  if (Array.isArray(node)) {
    const out = [];
    for (const item of node) {
      if (isAd(item)) { removed++; continue; }
      const items = item && item.content && item.content.items;
      const before = Array.isArray(items) ? items.length : 0;
      const next = clean(item);
      // 模块内容被删空时，整块移除
      if (before > 0 && next.content.items.length === 0) continue;
      out.push(next);
    }
    return out;
  }
  if (node && typeof node === "object") {
    for (const key of Object.keys(node)) node[key] = clean(node[key]);
  }
  return node;
}

let body = raw;
try {
  const json = clean(JSON.parse(raw));
  if (removed > 0) {
    body = JSON.stringify(json);
    console.log("x-noads: removed " + removed);
  }
} catch (e) {
  console.log("x-noads: " + e); // 出错时原样放行
}
$done({ body });
