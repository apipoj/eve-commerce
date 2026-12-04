# Product

## Register
product

## What it is
Eve Commerce is a demo general-goods shop (Thai and English, prices in THB) with a first-party shopping agent in Web Chat. A shopper browses a fake 30-item catalog, asks the agent about products, adds to a cart, places a demo order, and opens a mock payment page. It is a public showcase of the Eve agent framework, not a real business.

## Users
Thai and English speaking shoppers on phone first (360px) and desktop (1280px). Visitors who watch the demo video or open the demo link and want to see a believable shop with an agent that really acts.

## Hard constraints
- Everything is DEMO: fake products only, mock payment only, no card numbers, no real charge. DEMO labels stay visible on cart, pay, paid and chat.
- Catalog tool, cart, order and /pay behaviour must not change. Only presentation, layout and copy.
- Thai copy and English copy must pass the banned-words list (no em dash, no en dash, no hype words such as ยกระดับ, ครบวงจร, ปลดล็อก).
- Never show internal order UUIDs to shoppers.
- Language: Thai stays at the plain URLs and English lives under `/en`. A header TH / EN switch keeps the current page. The chat replies in the page language on every turn.
- English selector equivalents on `/en` pages: send button text `Send`, input `aria-label="Message"`, add to cart `Add to cart`, create order `Place demo order`, paid slip `Demo payment complete`. `Pay (demo)`, `#deliveryAddress`, `[data-chat-text]` and the bubble classes are the same in both languages.
- Recorder and test selectors that must survive (Thai pages): assistant bubble `div.mr-8`, user bubble `ml-8`, `[data-chat-text]`, `p.type-body`, send button text `ส่ง / Send`, input `aria-label="Message"`, `Pay (demo)`, `#deliveryAddress`, `เพิ่มลงตะกร้า`, `ยืนยันสร้างออเดอร์ทดลอง`, `ชำระเงินทดลองสำเร็จแล้ว`.
- Thai text is never below 14px. Touch targets are at least 44px. Focus is always visible. Respect prefers-reduced-motion.

## Brand
Current direction (oCommerce-style editorial industrial): ink #0E0E0E, paper #EFE9DD, chalk #F8F4EA, blueprint #1E3A5F, hivis #FF5A1F, marker #FFB800. Bai Jamjuree (display), IBM Plex Sans Thai (body), JetBrains Mono (labels). Sharp corners, subtle grid. Keep this unless a clearly better direction is justified in DESIGN.md.

## Anti-references
Generic AI landing page, dark glow gradients, glass panels, identical card grids, side-stripe accent boxes, stock SaaS blue, rounded pill everything.
