# Eve Commerce: YouTube demo script

Target length: 2 minutes 30 seconds to 3 minutes.
Audience: eve Builder Challenge judges (technical complexity, usefulness, creativity).
Build: private local demo of `apipoj/eve-commerce` on Claude Sonnet 5.5. Fake catalog only. Mock payment links only. No live card fields, no Omise, no Agentcard.

This file is the spoken script plus on-screen cues. The draft MP4s are silent. Add this voiceover in the final cut. Do not upload or post this video until Captain gives a public and X GO.

## TLDR

Open the bilingual store, show the eve agent in Web Chat, compare two products in Thai, check out with a fake Bangkok address, mark the mock payment paid, confirm order status, then repeat a short compare and status check in English. Close on the eve pieces that make the agent work.

## On-screen setup

- Browser at 1280x720, light theme, `http://127.0.0.1:3000`.
- Start on `/shop`, then work in `/chat` and `/pay/<token>`.
- Use a fresh guest session so the cart is empty.
- Fake shipping address (do not use a real address): 123 Sukhumvit Road, Khlong Toei, Bangkok 10110, Thailand.
- On the pay page, press only the "Pay (demo)" button.

Catalog cues (from the seeded fake products):

| ID | Thai | English | SKU | Price |
| --- | --- | --- | --- | --- |
| cotton-bath-towel | ผ้าขนหนูอาบน้ำฝ้าย | Cotton bath towel | HG-001 | ฿199 |
| cotton-bed-sheet | ผ้าปูที่นอนฝ้าย | Cotton bed sheet | HG-002 | ฿690 |
| stainless-kettle | กาต้มน้ำสแตนเลส 1.5 ลิตร | Stainless kettle 1.5 L | KT-002 | ฿459 |
| glass-food-container | กล่องอาหารแก้ว | Glass food container | KT-004 | ฿159 |

## Beat sheet

### 0:00 to 0:12. Open on the store

On screen: `/shop`, scroll the catalog once so Thai names and THB prices are visible. For the English take, open `/en/shop` (or press EN in the header) and use the English page for the English prompts; the chat replies in the page language.

Voiceover (English):
Eve Commerce is a Thai and English general-goods store with a shopping agent, built with eve for the eve Builder Challenge. The catalog is fake. Payments are mock only.

### 0:12 to 0:32. Name the eve pieces

On screen: cut to `/chat`. Keep the empty composer in frame. Optionally flash a short code still of `defineAgent` if you add one in the final cut. The draft recording stays on the product UI.

Voiceover (English):
The agent is a defineAgent. Catalog, cart, and order tools do the shopping work. defineDynamic checks that an authenticated shopper owns the conversation before a live turn. Compaction starts at 0.7. The model is Claude Sonnet 5.5, called directly.

Voiceover (Thai, one line):
แชทเว็บเป็นช่องทางหลัก คุยเป็นภาษาไทยหรืออังกฤษก็ได้ และใช้ตะกร้าเดียวกับหน้าร้าน

### 0:32 to 1:20. Thai: browse, compare, add to cart, checkout

On screen: type and send, then wait for the reply and tools to settle.

Prompt 1 (Thai):
ช่วยค้นผ้าขนหนูอาบน้ำฝ้ายกับผ้าปูที่นอนฝ้ายในแคตตาล็อกของร้าน แล้วเทียบราคา สต็อก และจุดต่างให้หน่อย

Voiceover (Thai):
ขอให้เอเจนต์ค้นของในแคตตาล็อกของร้าน แล้วเทียบผ้าขนหนูอาบน้ำฝ้ายกับผ้าปูที่นอนฝ้าย ให้เห็นราคา สต็อก และจุดต่าง

Expect a compare of the ฿199 towel and the ฿690 sheet. If the agent asks which to buy, answer in the next prompt.

Prompt 2 (Thai):
ใส่ผ้าขนหนูอาบน้ำฝ้าย 1 ผืนในตะกร้า จัดส่งที่ 123 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพฯ 10110 แล้วสร้างออเดอร์กับลิงก์ชำระเงินแบบเดโมให้หน่อย ไม่ต้องใส่สินค้าอื่น

Voiceover (Thai):
ใส่ผ้าขนหนูหนึ่งผืน ใส่ที่อยู่จัดส่งทดสอบในกรุงเทพฯ แล้วขอลิงก์ชำระเงินแบบเดโม ไม่มีการตัดเงินจริง

Expect: cart has 1 towel, total ฿199, and a `http://127.0.0.1:3000/pay/...` link. If the agent asks a follow-up, reply "ยืนยันออเดอร์ผ้าขนหนูหนึ่งผืน แล้วส่งลิงก์ชำระเงินแบบเดโมได้เลย".

### 1:20 to 1:50. Mock payment

On screen: open the pay link from the reply. Show the DEMO banner, the line items, the amount, and the shipping address. Press only "Pay (demo)". Wait until the page says the demo order is marked paid.

Voiceover (Thai):
เปิดหน้าชำระเงินทดลอง ไม่มีช่องกรอกบัตร กดปุ่ม Pay demo อย่างเดียว เพื่อทำเครื่องหมายว่าออเดอร์นี้จ่ายแล้วในโหมดเดโม

Voiceover (English, short):
This page never collects a card number. The only action is the demo paid button.

### 1:50 to 2:10. Order status, still in Thai

On screen: back to `/chat`.

Prompt 3 (Thai):
เช็คสถานะออเดอร์ล่าสุดให้หน่อย บอกยอดและสถานะการชำระด้วย

Voiceover (Thai):
ให้เอเจนต์อ่านออเดอร์ล่าสุด ควรเห็นสถานะว่าจ่ายแล้ว ยอด 199 บาท และที่อยู่จัดส่งเดิม

### 2:10 to 2:45. English segment

On screen: same guest chat, so the paid order is still in context.

Prompt 4 (English):
In English, compare the stainless kettle 1.5 L and the glass food container from this catalog. Then confirm the paid status of my latest order.

Voiceover (English):
Same shopper, now on the English page (press EN in the header, then open chat). The agent compares two kitchen products, then confirms the towel order is already marked paid.

Expect a compare of the ฿459 kettle and the ฿159 container, plus a paid status for the ฿199 towel order. Do not add the kettle unless you have time for a second mock checkout in a later take.

### 2:45 to 3:00. Close

On screen: hold the last chat reply, or cut back to `/shop` for one second.

Voiceover (English):
A bilingual storefront and Web Chat, first-party catalog tools, and a mock checkout, all on eve. Thanks for watching.

## Backup prompts

Use these only if a turn stalls or asks for a missing detail.

- Thai, if compare is thin: "เทียบอีกครั้ง ให้เห็นราคาเป็นบาท สต็อก และข้อต่างหลักของผ้าขนหนูกับผ้าปูที่นอน"
- Thai, if checkout asks for quantity: "หนึ่งผืน พร้อมที่อยู่ที่ส่งไปแล้ว ขอลิงก์ชำระเงินแบบเดโม"
- English, if the paid status is skipped: "What is the status and total of my latest order?"

## What to emphasize for judges

- Usefulness: a shopper can browse, compare, check out, and track an order in Thai or English, in one Web Chat, with the same cart as the storefront.
- Technical complexity: defineAgent, first-party catalog and cart tools, defineDynamic ownership checks, compaction at 0.7, and a direct Claude Sonnet 5.5 model. Checkout signs an expiring mock payment URL. The pay page has no card fields.
- Creativity: a first-party THB catalog instead of an external merchant flow, bilingual replies, and a clearly labelled demo payment so the walkthrough stays safe to record.

## Recording notes

- Draft takes live model time, so raw clips may run longer than 3 minutes. Tighten pauses in the final cut to hit the target.
- The draft MP4s have no voiceover and no system audio.
- Do not click anything on `/pay` except "Pay (demo)".
- Do not show `.env.local`, keys, or the repo remote.
- Keep the repo private. No deploy, no upload, and no X post without Captain's own GO.
