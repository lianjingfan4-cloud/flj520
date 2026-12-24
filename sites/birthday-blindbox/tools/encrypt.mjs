#!/usr/bin/env node
/* =============================================================================
 * 方案 B：把题目/文案/素材路径加密成 secrets.js（AES-256-GCM + PBKDF2）
 *
 * 用法：
 *   node tools/encrypt.mjs tools/payload.example.json "你的暗号"
 * 输出：当前目录生成 secrets.js，并提示你改 config.js 的 secret.enabled = true
 *
 * 加密后仍然要做的事：
 *   1) 从 config.js 里删掉 puzzles / finale（否则明文还在，等于白加密）
 *   2) 素材文件改名成猜不出的哈希名，例如 assets/photos/7c3f9a.jpg
 *      —— 因为加密只保护“路径字符串”，不保护文件本身
 * ============================================================================= */
import { readFileSync, writeFileSync } from "node:fs";
import { createCipheriv, pbkdf2Sync, randomBytes } from "node:crypto";

const [payloadPath, password] = process.argv.slice(2);
if (!payloadPath || !password) {
  console.error('用法: node tools/encrypt.mjs <payload.json> "<暗号>"');
  process.exit(1);
}

const raw = readFileSync(payloadPath, "utf8").replace(/^\uFEFF/, "");
let payload;
try { payload = JSON.parse(raw); }
catch (e) { console.error("payload JSON 解析失败：", e.message); process.exit(1); }

if (!Array.isArray(payload.puzzles) || payload.puzzles.length === 0) {
  console.error("payload 里必须有非空的 puzzles 数组");
  process.exit(1);
}
console.log(`谜题数量: ${payload.puzzles.length} · 最终页字段: ${Object.keys(payload.finale || {}).join(", ") || "无"}`);

const iters = 150000;
const salt = randomBytes(16);
const iv = randomBytes(12);
const key = pbkdf2Sync(Buffer.from(normalize(password), "utf8"), salt, iters, 32, "sha256");
const cipher = createCipheriv("aes-256-gcm", key, iv);
const pt = Buffer.from(JSON.stringify(payload), "utf8");
const ct = Buffer.concat([cipher.update(pt), cipher.final()]);
const tag = cipher.getAuthTag();

const out = `/* 由 tools/encrypt.mjs 自动生成，不要手改。口令遗失只能重新加密。 */
window.BB_SECRET = {
  v: 1, kdf: "PBKDF2-SHA256", iters: ${iters},
  salt: "${salt.toString("base64")}",
  iv: "${iv.toString("base64")}",
  ct: "${Buffer.concat([ct, tag]).toString("base64")}",
};
`;
writeFileSync("secrets.js", out, "utf8");
console.log("已生成 secrets.js");
console.log("下一步：config.js 里设 secret.enabled = true，并删除明文 puzzles / finale。");

/* 必须和 app.js 的 normalize 保持一致 */
function normalize(s) {
  return String(s).normalize("NFKC").toLowerCase()
    .replace(/[\s\u00a0\u3000]/g, "")
    .replace(/[·—…,。、；;：:!！?？~～"'“”‘’()（）\[\]【】<>《》\-_+.·]/g, "");
}
