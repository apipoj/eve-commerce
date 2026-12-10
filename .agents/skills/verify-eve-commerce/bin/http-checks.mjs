#!/usr/bin/env node
// HTTP checks for verify-eve-commerce. Drives the real Next.js server the
// runner booted on an isolated loopback port, and reads the runner-owned
// disposable Postgres container to confirm side effects. Zero dependencies.
//
// Required env: VEC_BASE (http://127.0.0.1:<port>), VEC_ROOT, VEC_CONTAINER,
// VEC_ORIGIN (public origin the build was given), VEC_OWNER_CODE,
// VEC_RESULTS (TSV file to append results to).
// Exit: 0 when every check passed, 1 when any check failed or errored.

import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = must("VEC_BASE");
const ROOT = must("VEC_ROOT");
const CONTAINER = must("VEC_CONTAINER");
const ORIGIN = must("VEC_ORIGIN");
const OWNER_CODE = must("VEC_OWNER_CODE");
const RESULTS = must("VEC_RESULTS");
const PRODUCT = "cotton-bath-towel";
const results = [];

function must(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`missing env ${name}`);
    process.exit(2);
  }
  return value;
}

function redact(text) {
  return String(text)
    .replace(/(\/pay\/)([A-Za-z0-9_%.-]{8})[A-Za-z0-9_%.-]+/g, "$1$2...<redacted>")
    .replace(OWNER_CODE, "<redacted-code>")
    .replace(/(session_token=)[^;\s]+/g, "$1<redacted>")
    .replace(/guest%3A[0-9a-f-]{36}|guest:[0-9a-f-]{36}/g, "guest:<redacted>");
}

function record(id, title, expected, observed, pass) {
  const status = pass ? "PASS" : "FAIL";
  results.push({ id, status });
  const line = [id, status, title, redact(expected), redact(observed)].map((v) => String(v).replace(/[\t\n]/g, " "));
  appendFileSync(RESULTS, line.join("\t") + "\n");
  console.log(`${status.padEnd(4)} ${id} ${title}\n       expected: ${redact(expected)}\n       observed: ${redact(observed)}`);
}

async function check(id, title, fn) {
  try {
    const { expected, observed, pass } = await fn();
    record(id, title, expected, observed, pass);
  } catch (error) {
    record(id, title, "check completes", `error: ${error?.message ?? error}`, false);
  }
}

function sql(query) {
  return execFileSync("docker", ["exec", CONTAINER, "psql", "-h", "127.0.0.1", "-U", "postgres",
    "-d", "eve_commerce", "-AtX", "-v", "ON_ERROR_STOP=1", "-c", query], { encoding: "utf8" }).trim();
}

function guestIdFrom(cookie) {
  const value = decodeURIComponent(cookie.split("=")[1] ?? "");
  if (!/^guest:[0-9a-f-]{36}$/.test(value)) throw new Error("guest cookie has an unexpected shape");
  return value;
}

async function get(path, headers = {}) {
  const res = await fetch(BASE + path, { headers, redirect: "manual" });
  return { res, body: await res.text() };
}

function decodeEntities(s) {
  return s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

function actionId(file, exportedName) {
  const manifest = JSON.parse(readFileSync(join(ROOT, ".next/server/server-reference-manifest.json"), "utf8"));
  for (const [id, entry] of Object.entries(manifest.node)) {
    if (entry.filename === file && entry.exportedName === exportedName) return id;
  }
  throw new Error(`server action ${file}#${exportedName} not in build manifest`);
}

function hiddenInputs(formHtml) {
  const fd = new FormData();
  for (const m of formHtml.matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?\/>/g)) {
    fd.append(decodeEntities(m[1]), decodeEntities(m[2] ?? ""));
  }
  return fd;
}

function cookieHeader(res) {
  return res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}

// ------------------------------------------------------------- storefront --

async function storefront() {
  const dbStock = Number(sql(`select stock from products where id='${PRODUCT}'`));
  await check("H01.1", "Thai root redirects to the storefront", async () => {
    const { res } = await get("/", { "Accept-Language": "th" });
    const loc = res.headers.get("location") ?? "";
    return { expected: "307 Location ends with /shop", observed: `${res.status} ${loc}`, pass: res.status === 307 && /\/shop$/.test(loc) };
  });
  await check("H01.2", "Thai /shop renders Thai catalog with hreflang, guest cookie, and is not shared-cached across languages", async () => {
    const { res, body } = await get("/shop", { "Accept-Language": "th" });
    const cookie = res.headers.getSetCookie().find((c) => c.startsWith("eve_commerce_guest=")) ?? "";
    const vary = res.headers.get("vary") ?? "";
    const cc = res.headers.get("cache-control") ?? "";
    const hreflang = ["th", "en", "x-default"].filter((l) => new RegExp(`hrefLang="${l}"`, "i").test(body));
    const cacheSafe = /Accept-Language/.test(vary) || /private|no-store|no-cache/.test(cc);
    const pass = res.status === 200 && body.includes("ผ้าขนหนูอาบน้ำฝ้าย") && /HttpOnly/i.test(cookie) && /Secure/i.test(cookie) &&
      hreflang.length === 3 && cacheSafe;
    return { expected: "200, Thai name ผ้าขนหนูอาบน้ำฝ้าย, hreflang th/en/x-default, eve_commerce_guest HttpOnly Secure cookie, Vary has Accept-Language or Cache-Control forbids shared caching",
      observed: `${res.status}, thai=${body.includes("ผ้าขนหนูอาบน้ำฝ้าย")}, hreflang=${hreflang.join("/")}, cookie=${cookie ? cookie.split(";").slice(3).join(";").trim() : "none"}, cache-control=${cc}, vary=${vary}`, pass };
  });
  await check("H01.3", "English browser on Thai /shop moves to /en/shop", async () => {
    const { res } = await get("/shop", { "Accept-Language": "en-US,en;q=0.9" });
    const loc = res.headers.get("location") ?? "";
    const vary = res.headers.get("vary") ?? "";
    return { expected: "307 to /en/shop with Vary: Accept-Language, Cookie", observed: `${res.status} ${loc} vary=${vary}`,
      pass: res.status === 307 && /\/en\/shop$/.test(loc) && /Accept-Language/.test(vary) && /Cookie/.test(vary) };
  });
  await check("H01.4", "/en/shop lists the English catalog with THB prices", async () => {
    const { res, body } = await get("/en/shop");
    return { expected: "200 with 'Cotton bath towel' and '฿199.00'", observed: `${res.status} towel=${body.includes("Cotton bath towel")} price=${body.includes("฿199.00")}`,
      pass: res.status === 200 && body.includes("Cotton bath towel") && body.includes("฿199.00") };
  });
  await check("H01.5", "Product page carries live SKU, price and stock attributes", async () => {
    const { res, body } = await get(`/en/shop/${PRODUCT}`);
    const want = [`data-sku="HG-001"`, `data-price-satang="19900"`, `data-stock="${dbStock}"`];
    const have = want.filter((w) => body.includes(w));
    return { expected: `200 with ${want.join(" ")}`, observed: `${res.status} found ${have.join(" ") || "none"}`, pass: res.status === 200 && have.length === want.length };
  });
  await check("H01.6", "Unknown product returns 404", async () => {
    const { res } = await get("/en/shop/no-such-product-verify");
    return { expected: "404", observed: String(res.status), pass: res.status === 404 };
  });
}

// ------------------------------------------------------------ catalog API --

async function catalogApi() {
  const dbCount = Number(sql("select count(*) from products"));
  await check("H02.1", "GET /api/catalog returns the full demo catalog with safe headers", async () => {
    const { res, body } = await get("/api/catalog");
    const json = JSON.parse(body);
    const towel = json.products?.find((p) => p.id === PRODUCT);
    const ok = res.status === 200 && /application\/json/.test(res.headers.get("content-type") ?? "") &&
      res.headers.get("cache-control") === "no-store" && /noindex/.test(res.headers.get("x-robots-tag") ?? "") &&
      json.demo === true && json.currency === "THB" && json.count === json.products.length && json.count === Math.min(dbCount, 30) &&
      towel?.priceSatang === 19900 && towel?.url === `${ORIGIN}/shop/${PRODUCT}`;
    return { expected: `200 json, Cache-Control no-store, X-Robots-Tag noindex, demo=true, THB, count=${Math.min(dbCount, 30)}, towel 19900 at ${ORIGIN}/shop/${PRODUCT}`,
      observed: `${res.status} cc=${res.headers.get("cache-control")} robots=${res.headers.get("x-robots-tag")} demo=${json.demo} count=${json.count} towel=${towel?.priceSatang} url=${towel?.url}`, pass: ok };
  });
  await check("H02.2", "Catalog search q=towel finds the towel", async () => {
    const { res, body } = await get("/api/catalog?q=towel");
    const json = JSON.parse(body);
    const ids = (json.products ?? []).map((p) => p.id);
    return { expected: "200, query.q=towel, results include cotton-bath-towel", observed: `${res.status} q=${json.query?.q} ids=${ids.join(",")}`,
      pass: res.status === 200 && json.query?.q === "towel" && ids.includes(PRODUCT) };
  });
  await check("H02.3", "Unknown category is rejected with 400", async () => {
    const { res, body } = await get("/api/catalog?category=not-a-category");
    const json = JSON.parse(body);
    return { expected: "400, demo=true, error names the allowed categories", observed: `${res.status} demo=${json.demo} error=${json.error}`,
      pass: res.status === 400 && json.demo === true && /home, kitchen/.test(json.error ?? "") };
  });
  await check("H02.4", "Category filter returns only that category", async () => {
    const { res, body } = await get("/api/catalog?category=home");
    const json = JSON.parse(body);
    const cats = [...new Set((json.products ?? []).map((p) => p.category))];
    return { expected: "200, >=1 product, every category=home", observed: `${res.status} count=${json.count} categories=${cats.join(",")}`,
      pass: res.status === 200 && json.count > 0 && cats.length === 1 && cats[0] === "home" };
  });
}

// --------------------------------------------------------------- checkout --

async function checkout() {
  const first = await fetch(BASE + "/en/shop", { redirect: "manual" });
  const cookie = cookieHeader(first);
  const guest = guestIdFrom(cookie);
  const stockBefore = Number(sql(`select stock from products where id='${PRODUCT}'`));
  const ordersFor = () => sql(`select id||'|'||status||'|'||total_thb_satang||'|'||coalesce(to_char(paid_at,'YYYY-MM-DD"T"HH24:MI:SS.MS'),'') from orders where shopper_id='${guest}' order by created_at`).split("\n").filter(Boolean);
  let payPath = "";
  let payForm = null;

  await check("H03.1", "Add to cart through the real server action (addProductToCart)", async () => {
    const id = actionId("app/shop/actions.ts", "addProductToCart");
    const res = await fetch(BASE + `/en/shop/${PRODUCT}`, { method: "POST", redirect: "manual",
      headers: { cookie, "Next-Action": id, Accept: "text/x-component", "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify([PRODUCT, 2]) });
    const text = await res.text();
    const line = text.split("\n").find((l) => l.includes('"ok"')) ?? "";
    const result = line ? JSON.parse(line.slice(line.indexOf(":") + 1)) : {};
    return { expected: "200, ok=true, count=2, subtotalThbSatang=39800", observed: `${res.status} ok=${result.ok} count=${result.count} subtotal=${result.value?.subtotalThbSatang}`,
      pass: res.status === 200 && result.ok === true && result.count === 2 && result.value?.subtotalThbSatang === 39800 };
  });
  let createOrderId = "";
  await check("H03.2", "Cart page shows the line, total and the order form", async () => {
    const { res, body } = await get("/en/cart", { cookie });
    const wanted = actionId("app/cart/actions.ts", "createOrderAction");
    createOrderId = [...body.matchAll(/name="\$ACTION_ID_([0-9a-f]+)"/g)].map((m) => m[1])
      .find((id) => id === wanted) ?? "";
    return { expected: "200, 'Cotton bath towel', total ฿398.00, createOrderAction form", observed: `${res.status} towel=${body.includes("Cotton bath towel")} total=${body.includes("฿398.00")} form=${Boolean(createOrderId)}`,
      pass: res.status === 200 && body.includes("Cotton bath towel") && body.includes("฿398.00") && Boolean(createOrderId) };
  });
  const placeOrder = async (address) => {
    const fd = new FormData();
    fd.append(`$ACTION_ID_${createOrderId}`, "");
    fd.append("deliveryAddress", address);
    return fetch(BASE + "/en/cart", { method: "POST", body: fd, headers: { cookie }, redirect: "manual" });
  };
  await check("H03.3", "Place order with a too-short address is refused", async () => {
    const res = await placeOrder("short");
    const loc = res.headers.get("location") ?? "";
    const orders = ordersFor();
    return { expected: "303 to /en/cart?error=..., no order created", observed: `${res.status} ${decodeURIComponent(loc)} orders=${orders.length}`,
      pass: res.status === 303 && /\/en\/cart\?error=/.test(loc) && orders.length === 0 };
  });
  await check("H03.4", "Place order reserves stock, prices the order and clears the cart", async () => {
    const res = await placeOrder("99/9 Verify Demo Road, Bangkok 10110");
    payPath = res.headers.get("location") ?? "";
    const orders = ordersFor();
    const [orderId, status, total] = (orders[0] ?? "").split("|");
    const items = orderId ? sql(`select product_id||'|'||quantity||'|'||unit_price_thb_satang||'|'||line_total_thb_satang from order_items where order_id='${orderId}'`) : "";
    const stockAfter = Number(sql(`select stock from products where id='${PRODUCT}'`));
    const cart = Number(sql(`select count(*) from cart_items where shopper_id='${guest}'`));
    const pass = res.status === 303 && /^\/en\/pay\/[A-Za-z0-9_%.-]+$/.test(payPath) && orders.length === 1 && status === "new" &&
      total === "39800" && items === `${PRODUCT}|2|19900|39800` && stockAfter === stockBefore - 2 && cart === 0;
    return { expected: `303 to /en/pay/<token>; 1 order new 39800; item ${PRODUCT}|2|19900|39800; stock ${stockBefore}->${stockBefore - 2}; cart empty`,
      observed: `${res.status} ${payPath}; orders=${orders.length} ${status} ${total}; item ${items}; stock ${stockBefore}->${stockAfter}; cart rows=${cart}`, pass };
  });
  await check("H03.5", "Demo payment page shows the order and no card fields", async () => {
    const { res, body } = await get(payPath, { cookie });
    payForm = body.match(/<form[^>]*>[\s\S]*?<\/form>/g)?.find((f) => f.includes("$ACTION_REF")) ?? null;
    const cardField = /autocomplete="cc-|name="(card|cc)[^"]*"/i.test(body);
    return { expected: "200, 'Cotton bath towel', ฿398.00, 'Pay (demo)' form, no card inputs", observed: `${res.status} towel=${body.includes("Cotton bath towel")} amount=${body.includes("฿398.00")} payForm=${Boolean(payForm)} cardFields=${cardField}`,
      pass: res.status === 200 && body.includes("Cotton bath towel") && body.includes("฿398.00") && body.includes("Pay (demo)") && Boolean(payForm) && !cardField };
  });
  let paidAt = "";
  await check("H03.6", "Pay (demo) marks the order paid", async () => {
    const res = await fetch(BASE + payPath, { method: "POST", body: hiddenInputs(payForm ?? ""), headers: { cookie }, redirect: "manual" });
    await res.text();
    const orders = ordersFor();
    const [, status, , at] = (orders[0] ?? "").split("|");
    paidAt = at;
    const { body } = await get(payPath, { cookie });
    return { expected: "order status paid with paid_at set; page reads 'Demo payment complete' with an ORD- reference",
      observed: `post=${res.status} status=${status} paid_at=${at ? "set" : "empty"} copy=${body.includes("Demo payment complete")} ref=${/ORD-[A-Z0-9]+/.test(body)}`,
      pass: status === "paid" && Boolean(at) && body.includes("Demo payment complete") && /ORD-[A-Z0-9]+/.test(body) };
  });
  await check("H03.7", "Payment retry (replayed Pay form) does not charge twice", async () => {
    const res = await fetch(BASE + payPath, { method: "POST", body: hiddenInputs(payForm ?? ""), headers: { cookie }, redirect: "manual" });
    await res.text();
    const orders = ordersFor();
    const [, status, , at] = (orders[0] ?? "").split("|");
    return { expected: `still 1 order, status paid, paid_at unchanged (${paidAt})`, observed: `post=${res.status} orders=${orders.length} status=${status} paid_at=${at}`,
      pass: orders.length === 1 && status === "paid" && at === paidAt };
  });
  await check("H03.8", "Tampered payment token is refused", async () => {
    const tampered = payPath.slice(0, -1) + (payPath.endsWith("A") ? "B" : "A");
    const { res, body } = await get(tampered, { cookie });
    return { expected: "200 error page 'This payment link does not work'", observed: `${res.status} refused=${body.includes("This payment link does not work")}`,
      pass: res.status === 200 && body.includes("This payment link does not work") && !body.includes("Demo payment complete") };
  });
  await check("H03.9", "Place order on an empty cart is refused", async () => {
    const res = await placeOrder("99/9 Verify Demo Road, Bangkok 10110");
    const loc = decodeURIComponent(res.headers.get("location") ?? "");
    const orders = ordersFor();
    return { expected: "303 to /en/cart?error=The cart is empty., still 1 order", observed: `${res.status} ${loc} orders=${orders.length}`,
      pass: res.status === 303 && /error=The cart is empty/.test(loc) && orders.length === 1 };
  });
  await check("H03.10", "Six parallel Place order posts on one cart create exactly one payable order", async () => {
    const addId = actionId("app/shop/actions.ts", "addProductToCart");
    const add = await fetch(BASE + `/en/shop/${PRODUCT}`, { method: "POST", redirect: "manual",
      headers: { cookie, "Next-Action": addId, Accept: "text/x-component", "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify([PRODUCT, 1]) });
    await add.text();
    const ordersBefore = ordersFor().length;
    const stockBefore = Number(sql(`select stock from products where id='${PRODUCT}'`));
    const responses = await Promise.all(Array.from({ length: 6 }, () => placeOrder("99/9 Verify Demo Road, Bangkok 10110")));
    const locations = responses.map((r) => decodeURIComponent(r.headers.get("location") ?? ""));
    const paid = locations.filter((l) => /^\/en\/pay\/[A-Za-z0-9_%.-]+$/.test(l)).length;
    const empty = locations.filter((l) => /error=The cart is empty/.test(l)).length;
    const orders = ordersFor();
    const created = orders.slice(ordersBefore);
    const stockAfter = Number(sql(`select stock from products where id='${PRODUCT}'`));
    const cart = Number(sql(`select count(*) from cart_items where shopper_id='${guest}'`));
    const pass = add.status === 200 && responses.every((r) => r.status === 303) && paid === 1 && empty === 5 &&
      created.length === 1 && created[0]?.split("|")[1] === "new" && created[0]?.split("|")[2] === "19900" &&
      stockAfter === stockBefore - 1 && cart === 0;
    return { expected: "6x 303: 1 to /en/pay/<token>, 5 to ?error=The cart is empty.; 1 new order of 19900; stock -1; cart empty",
      observed: `add=${add.status} statuses=${responses.map((r) => r.status).join(",")} pay=${paid} empty=${empty}; new orders=${created.length} ${created.map((o) => o.split("|").slice(1, 3).join("|")).join(",")}; stock ${stockBefore}->${stockAfter}; cart rows=${cart}`, pass };
  });
}

// ------------------------------------------------------------------ admin --

async function admin() {
  await check("H04.1", "/admin without a session redirects to owner sign-in, noindex", async () => {
    const { res } = await get("/admin", { "Accept-Language": "en" });
    const loc = res.headers.get("location") ?? "";
    return { expected: "307 to /admin/sign-in, X-Robots-Tag noindex, nofollow", observed: `${res.status} ${loc} robots=${res.headers.get("x-robots-tag")}`,
      pass: res.status === 307 && /\/admin\/sign-in$/.test(loc) && /noindex, nofollow/.test(res.headers.get("x-robots-tag") ?? "") };
  });
  await check("H04.2", "Dashboard API without a session is 401", async () => {
    const { res, body } = await get("/api/admin/dashboard");
    return { expected: "401 json 'Sign in required', Cache-Control no-store", observed: `${res.status} ${body} cc=${res.headers.get("cache-control")}`,
      pass: res.status === 401 && /Sign in required/.test(body) && res.headers.get("cache-control") === "no-store" };
  });
  await check("H04.3", "Dashboard API with only a shopper guest cookie is 401", async () => {
    const shop = await fetch(BASE + "/shop", { redirect: "manual" });
    const { res } = await get("/api/admin/dashboard", { cookie: cookieHeader(shop) });
    return { expected: "401", observed: String(res.status), pass: res.status === 401 };
  });
  const signIn = (code, origin) => fetch(BASE + "/api/auth/demo-owner/sign-in", { method: "POST", redirect: "manual",
    headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify({ accessCode: code }) });
  await check("H04.4", "Owner sign-in refuses a wrong code and an untrusted origin", async () => {
    const wrong = await signIn("wrong-code-000000", ORIGIN);
    const evil = await signIn(OWNER_CODE, "https://attacker.invalid");
    return { expected: "wrong code 401, untrusted origin 403, no session cookie", observed: `wrong=${wrong.status} origin=${evil.status} cookies=${wrong.headers.getSetCookie().length + evil.headers.getSetCookie().length}`,
      pass: wrong.status === 401 && evil.status === 403 && wrong.headers.getSetCookie().length === 0 && evil.headers.getSetCookie().length === 0 };
  });
  let owner = "";
  await check("H04.5", "Owner sign-in opens the dashboard with live paid sales", async () => {
    const res = await signIn(OWNER_CODE, ORIGIN);
    owner = res.headers.getSetCookie().filter((c) => c.includes("session_token")).map((c) => c.split(";")[0]).join("; ");
    const dash = await get("/api/admin/dashboard", { cookie: owner });
    const json = dash.res.status === 200 ? JSON.parse(dash.body) : {};
    const page = await get("/admin", { cookie: owner, "Accept-Language": "en" });
    const pass = res.status === 200 && Boolean(owner) && dash.res.status === 200 && json.sales?.paidCount >= 1 &&
      json.sales?.revenueThb >= 398 && page.res.status === 200 && page.body.includes("Store owner");
    return { expected: "sign-in 200 with session cookie; dashboard 200 paidCount>=1 revenueThb>=398; /admin 200 'Store owner'",
      observed: `sign-in=${res.status} cookie=${Boolean(owner)} dashboard=${dash.res.status} paidCount=${json.sales?.paidCount} revenue=${json.sales?.revenueThb} admin=${page.res.status} heading=${page.body.includes("Store owner")}`, pass };
  });
  await check("H04.6", "Revoking the owner role closes the dashboard at once (403)", async () => {
    sql("update auth_user set role='shopper' where id='demo-owner'");
    try {
      const dash = await get("/api/admin/dashboard", { cookie: owner });
      const page = await get("/admin", { cookie: owner });
      return { expected: "dashboard 403 'Owner access required', /admin 403", observed: `dashboard=${dash.res.status} ${dash.body} admin=${page.res.status}`,
        pass: dash.res.status === 403 && /Owner access required/.test(dash.body) && page.res.status === 403 };
    } finally {
      sql("update auth_user set role='owner' where id='demo-owner'");
    }
  });
}

// ------------------------------------------------------------- chat/agent --

async function chat() {
  await check("H05.1", "Web chat pages render the chat shell (en and th)", async () => {
    const en = await get("/en/chat");
    const th = await get("/chat", { "Accept-Language": "th" });
    return { expected: "both 200; /en/chat has 'Web chat' and 'Type a message'", observed: `en=${en.res.status} heading=${en.body.includes("Web chat")} input=${en.body.includes("Type a message")} th=${th.res.status}`,
      pass: en.res.status === 200 && th.res.status === 200 && en.body.includes("Web chat") && en.body.includes("Type a message") };
  });
  await check("H05.2", "Chat agent backend is wired through Next (/eve/v1/health)", async () => {
    const { res, body } = await get("/eve/v1/health");
    let json = {};
    try { json = JSON.parse(body); } catch { /* reported below */ }
    return { expected: "200 {ok:true,status:'ready'}", observed: `${res.status} ${body.slice(0, 120)}`, pass: res.status === 200 && json.ok === true && json.status === "ready" };
  });
}

// ---------------------------------------------------------- crawler files --

async function crawlerFiles() {
  await check("H06.1", "/llms.txt describes the demo store at the configured origin", async () => {
    const { res, body } = await get("/llms.txt");
    const pass = res.status === 200 && /text\/markdown/.test(res.headers.get("content-type") ?? "") &&
      body.startsWith("# Eve Commerce (demo store)") && body.includes(`${ORIGIN}/api/catalog`) && !/127\.0\.0\.1|localhost/.test(body);
    return { expected: `200 text/markdown, starts '# Eve Commerce (demo store)', links ${ORIGIN}/api/catalog, no loopback URLs`,
      observed: `${res.status} ${res.headers.get("content-type")} title=${body.split("\n")[0]} catalogLink=${body.includes(`${ORIGIN}/api/catalog`)} loopback=${/127\.0\.0\.1|localhost/.test(body)}`, pass };
  });
  await check("H06.2", "/robots.txt blocks indexing when INDEXABLE is unset", async () => {
    const { res, body } = await get("/robots.txt");
    return { expected: "200 with 'User-Agent: *' and 'Disallow: /'", observed: `${res.status} ${body.replace(/\n/g, " | ")}`,
      pass: res.status === 200 && /User-Agent: \*/.test(body) && /Disallow: \//.test(body) };
  });
  await check("H06.3", "/sitemap.xml lists 80 storefront URLs with alternates", async () => {
    const { res, body } = await get("/sitemap.xml");
    const urls = (body.match(/<url>/g) ?? []).length;
    return { expected: "200 xml with 80 <url> entries at the configured origin", observed: `${res.status} urls=${urls} origin=${body.includes(`${ORIGIN}/shop`)}`,
      pass: res.status === 200 && urls === 80 && body.includes(`${ORIGIN}/shop`) };
  });
}

for (const group of [storefront, catalogApi, checkout, admin, chat, crawlerFiles]) {
  try {
    await group();
  } catch (error) {
    record(`${group.name}`, `${group.name} group setup`, "group runs", `error: ${error?.message ?? error}`, false);
  }
}
const failed = results.filter((r) => r.status !== "PASS");
console.log(`\nHTTP checks: ${results.length - failed.length}/${results.length} passed${failed.length ? `; failed: ${failed.map((r) => r.id).join(", ")}` : ""}`);
process.exit(failed.length ? 1 : 0);
