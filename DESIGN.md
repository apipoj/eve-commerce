---
name: Eve Commerce
description: Refined Blueprint editorial-industrial design system for a Thai and English demo storefront and Web Chat shopping agent.
colors:
  ink: "#0e0e0e"
  soot: "#2a2a2a"
  graphite: "#4f4d48"
  concrete: "#c8c2b5"
  paper: "#efe9dd"
  chalk: "#f8f4ea"
  blueprint: "#1e3a5f"
  hivis: "#ff5a1f"
  hivis-ink: "#ad3000"
  marker: "#ffb800"
  success: "#1b5e32"
  destructive: "#9b1c1c"
typography:
  display:
    fontFamily: "Bai Jamjuree, ui-sans-serif, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Bai Jamjuree, ui-sans-serif, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Bai Jamjuree, ui-sans-serif, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0em"
  body:
    fontFamily: "IBM Plex Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "IBM Plex Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0.06em"
rounded:
  none: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-store:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  button-store-hover:
    backgroundColor: "{colors.hivis}"
    textColor: "{colors.ink}"
  button-store-accent:
    backgroundColor: "{colors.hivis}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  button-store-outline:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  input-store:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  demo-stamp:
    backgroundColor: "{colors.marker}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "4px 10px"
---

# Design System: Eve Commerce

## Overview

**Creative North Star: "Refined Blueprint Stockroom"**

Eve Commerce preserves its oCommerce-inspired editorial-industrial palette (warm paper, sharp ink, drafting-blueprint navy, safety orange, and tag yellow) while shedding print-shop ornament that got in the way of Thai phone shoppers. Rather than starting with a giant hero and repeated category indexes, the storefront leads directly with products, uses quiet SKU plates for the 22 photo-less items so every tile carries the product name and one price in a shared footer, frames cart and payment as clean order slips with dashed receipt dividers, and stamps DEMO honesty into the visual language instead of burying it in tiny low-contrast text.

The system is always light on customer-facing storefront routes, locking its semantic tokens inside `.storefront` so a visitor's dark OS setting never washes out stock indicators, placeholders, or error text. Every interactive control meets a 44px touch-target floor, every Thai label stays at 14px or larger in IBM Plex Sans Thai without wide uppercase tracking, and focus states use a high-contrast blueprint outline.

**Key Characteristics:**
- Products above the fold on both 1280px desktop and 360px phones, with a single category filter bar, 2-column phone grid, and one unified card footer anatomy across photo and plate tiles.
- Calm warm-paper price-tag plates for the 22 photo-less items, marked only by a thin top category band, matching ink SKU chip, with the Thai product name and tabular-mono price in the shared footer.
- Dashed-rule order slips for `/cart`, `/pay/[token]`, and `/pay/demo` with compact footers that keep focus on checkout.
- One consistent ink-on-marker DEMO stamp across header (visible at 360px and 1280px), merged chat desk header, cart, pay, paid slips, and footers.
- Sharp zero-radius geometry, blueprint crop marks on primary product media and the chat desk, and zero side-stripe accent bars.

## Colors

Warm industrial paper neutrals anchor the screen, while blueprint navy handles structure and focus, marker yellow carries every DEMO stamp, hivis orange handles high-salience action fills, and burnt hivis-ink handles orange text links.

### Primary
- **Ink** (`#0e0e0e`): Primary headings, primary button fill (`store`), borders, SKU chips, and high-contrast text on paper, chalk, hivis, and marker surfaces.
- **Hi-Vis Orange** (`#ff5a1f`): Fill-only high-salience action color (`store-accent`, hover fill on `store`, cart count badge, kitchen category plate band). Always paired with Ink text (6.2:1 contrast).
- **Hi-Vis Ink** (`#ad3000`): Accessible darker orange for inline links, active accents, grocery category plate band, and hover link states on paper and chalk (5.4:1+ contrast).

### Secondary
- **Blueprint Navy** (`#1e3a5f`): Active sort controls, user chat bubbles, paid receipt header bar, top rule on prompt cards, home category plate band, and keyboard focus outlines across the storefront (9.6:1 contrast on paper).

### Tertiary
- **Marker Yellow** (`#ffb800`): The single unified DEMO stamp background across header, chat, cart, pay, paid slips, and footers, plus personal-care category plate band and text selection highlight. Always paired with Ink text (11.4:1 contrast).

### Neutral
- **Paper** (`#efe9dd`): Page ground with a subtle 48px drafting grid, sticky header ground, calm surface for photo-less product plates, and recessed slip total bands.
- **Chalk** (`#f8f4ea`): Primary surface for product cards, order slips, inputs, and chat desk background.
- **Soot** (`#2a2a2a`): Supporting body copy and outdoor category plate band.
- **Graphite** (`#4f4d48`): Secondary metadata, English subtitles, baby category plate band, and 100%-opacity input placeholders (7.1:1 contrast on paper).
- **Concrete** (`#c8c2b5`): Structural muted tone reserved for non-text accents only.

### Semantic
- **Success Green** (`#1b5e32`): In-stock counts and add-to-cart confirmations on light surfaces (7.2:1 contrast on chalk).
- **Destructive Red** (`#9b1c1c`): Out-of-stock states, required markers, and error banners on light surfaces (6.8:1 contrast on chalk).

### Named Rules
**The Fill-Only Hi-Vis Rule.** Never set `#ff5a1f` as text on light paper or chalk (2.6:1 fails AA), and never set white or paper text on `#ff5a1f`. Pair `#ff5a1f` fills with `#0e0e0e` ink text, and use `#ad3000` (`hivis-ink`) whenever orange text is needed on light ground.

**The Light-Locked Storefront Rule.** `.storefront` pins `color-scheme: light` and all light semantic tokens (`--success`, `--destructive`, `--muted-foreground`, `--ring`) locally so a dark OS preference on `<html>` never leaks low-contrast dark-mode tints onto paper or chalk.

## Typography

**Display Font:** Bai Jamjuree (weights 500, 600, 700, Thai and Latin)
**Body Font:** IBM Plex Sans Thai (weights 300, 400, 500, 600, Thai and Latin)
**Mono Font:** JetBrains Mono (weights 400, 500, 600, Latin and digits only)

**Character:** Geometric industrial Thai display headings paired with a clean neo-grotesque Thai workhorse for body copy and controls, reserving monospace strictly for prices, SKUs, and short ASCII stamps.

### Hierarchy
- **Display** (Bai Jamjuree 700, 2rem / 32px desktop, 1.5rem / 24px mobile, line-height 1.15): Page titles on `/shop`, `/shop/[id]`, `/cart`, and `/pay`.
- **Headline** (Bai Jamjuree 700, 1.5rem / 24px, line-height 1.2): Section headings and chat empty-state heading.
- **Title** (Bai Jamjuree 600/700, 1rem to 1.125rem, line-height 1.3): Product names on cards, cart line items, and slip headers.
- **Body** (IBM Plex Sans Thai 400, 1rem / 16px, line-height 1.6, max 65 to 75ch): Descriptions, chat messages (`p.type-body`), and order notices.
- **Store Label** (IBM Plex Sans Thai 500, 0.875rem / 14px, line-height 1.35, 0 letter-spacing): All Thai UI labels, buttons, tabs, breadcrumbs, and DEMO notes.
- **Mono Data** (JetBrains Mono 500/700, 0.75rem to 1.875rem, tabular-nums): Prices (`฿199.00`), SKUs (`HG-001`), quantities, and `DEMO` / `THB` ASCII stamps only.

### Named Rules
**The 14px Thai Floor Rule.** No Thai text appears below 14px (`0.875rem`), and Thai text never uses `font-mono` or wide uppercase letter-spacing.

**The No-Kicker Rule.** Headings carry their own hierarchy without an uppercase eyebrow label or pill chip stacked above them.

## Layout

A centered 7xl (`1280px`) container with 12px mobile (`px-3`) and 24px tablet-up (`px-6`) gutters holds the storefront. The sticky top header is a single row: `64px` (`4rem`) on phones and `72px` (`4.5rem`) on desktop, exposing `--shop-chrome-height` (`4.25rem` mobile, `4.75rem` desktop) so `/chat` occupies the remaining `100dvh` cleanly with its composer pinned.

- **Storefront `/shop`**: Compact header strip, one horizontal category rail with a right-edge scroll fade on mobile and full-width wrapping on desktop, inline sort controls, and a 2-column phone / 3-column tablet / 4-column desktop grid. Show 12 items at a time with a server-rendered load-more link.
- **Product `/shop/[id]`**: 12-column split (6 media, 6 specs and purchase controls) stacking cleanly on phones.
- **Cart `/cart`**: 12-column split (7 itemized cart list, 5 order summary slip) with compact footer.
- **Payment `/pay/[token]` and `/pay/demo`**: Centered `max-w-2xl` single-column order slip with compact footer.
- **Web Chat `/chat`**: Full-viewport `max-w-5xl` blueprint desk with a single merged desk header row (`แชทเว็บ` + compact `DEMO` stamp + `เริ่มใหม่`/`TH / EN`) and no footer below the fold.

## Elevation & Depth

Surfaces are flat by default with zero drop shadows and zero decorative blur. Hierarchy comes from tonal stepping (`paper` ground to `chalk` surface to `ink` or `blueprint` headers), hairline 1px borders (`rgb(14 14 14 / 20%)`), dashed slip dividers, and 2px structural top rules on active cards and assistant chat messages.

### Named Rules
**The Hairline-Over-Shadow Rule.** Depth is communicated through surface contrast (`paper` vs `chalk`), crisp borders, and dashed slip perforations rather than drop shadows or glass blur.

## Shapes

Every container, button, input, stamp, and badge uses sharp `0px` corners (`rounded-none`). Two architectural accents provide recognition without ornament:
- **Crop marks** (`12px` corner brackets in `ink`) frame only the main product showcase on `/shop/[id]` and the Web Chat desk on `/chat`.
- **Dashed slip rules** (`border-dashed border-ink/25`) separate header, line items, total band, and delivery block on cart and payment slips.

## Components

### Buttons
- **Shape:** Sharp rectangle (`0px` radius), minimum height `44px` (`h-11 min-h-11`), `14px` IBM Plex Sans Thai.
- **Primary (`store`):** `ink` fill with `paper` text; shifts to `hivis` fill with `ink` text on hover.
- **Accent (`store-accent`):** `hivis` fill with `ink` text and `2px ink` border for the primary demo payment trigger (`Pay (demo)`) and dark-footer CTA; shifts to `marker` fill on hover.
- **Outline (`store-outline`):** `chalk` fill with `1px ink` border and `ink` text; inverts to `ink` fill with `paper` text on hover.
- **Prompt (`store-prompt`):** `paper` card button with `1px` neutral border and `2px blueprint` top rule (no left side-stripe), showing the four suggestions in the page language. Product context replaces the first two. There is no language control in the chat: the header TH / EN switch sets the language of the whole page, the suggestions and the replies.

### Inputs / Fields
- **Style:** Sharp `0px` corners, `44px` minimum height, `1px ink` border, `paper` or `chalk` background, `16px` (`text-base`) text on mobile stepping to `14px` (`md:text-sm`) from `768px` up to prevent iOS focus zoom, and `graphite` placeholder at full `100%` opacity.
- **Focus:** `2px solid blueprint` outline with `2px` offset (9.6:1 contrast on light surfaces).

### Price-Tag Product Plate (`ProductPlate`)
Used for the 22 catalog items without photographs. Every plate shares one calm `paper` surface with a subtle drafting grid and a single thin top category color band (6px on cards, 8px on detail, 4px on compact thumbnails) so real product photos lead the grid.
- **Card (`variant="card"`):** Thin category band and drafting grid with the same top-left `ink` SKU chip as photo cards. Both cards use the same footer on `/shop` with the Thai name first, then the category, a single tabular-mono price, and the stock count.
- **Detail (`variant="detail"`):** Architectural category specimen showing the thin category band, `ink` SKU chip, department code, and a geometric crosshair. The details column carries the product name, category, and price.
- **Compact (`variant="compact"`):** Small square thumbnail for cart rows and chat cards with a 4px category band and SKU chip.

### Demo Stamp (`DemoStamp`)
One shared component and one unified color treatment (`ink` text on `marker` yellow) everywhere across the site: compact `DEMO` tag in the sticky header (visible below `640px` too), compact inline stamp in the merged chat desk header, full-width slip header bars on cart, pay, and paid slips (`paper` bar for unpaid/cart, `blueprint` bar for paid, both carrying the `marker` DEMO badge), and footer stamps. Never hidden on mobile.

### Navigation
Single-row sticky header preceded by a keyboard skip link (`ข้ามไปเนื้อหา`), carrying the brand mark with always-visible compact `DEMO` badge, desktop search bar (expandable mobile search drawer behind a 44px icon button on phones), cart button with high-contrast count badge, and labeled chat button (`แชท` on phones, `แชทเว็บ` on desktop). Category filtering lives once on `/shop`. Cart item rows reuse the PDP quantity stepper styling. Quantity changes save after a short delay with visible feedback, and `ลบ` submits through its own form.

## Do's and Don'ts

### Do:
- **Do** keep all Thai text at `14px` or larger in IBM Plex Sans Thai or Bai Jamjuree with `0` letter-spacing.
- **Do** keep every interactive link, tab, breadcrumb, and button at least `44px` tall.
- **Do** use `hivis` (`#ff5a1f`) as a background fill paired with `ink` (`#0e0e0e`) text, and `hivis-ink` (`#ad3000`) for orange text on light surfaces.
- **Do** display the shared `DemoStamp` on cart, pay, paid, and chat at both `360px` and `1280px`.
- **Do** use plain Thai shopper language (`หน้าร้าน`, `ตะกร้า`, `แชทเว็บ`, `ยืนยันสร้างออเดอร์ทดลอง`, `ลบ`).

### Don't:
- **Don't** put `border-l-4` side-stripe accents on chat bubbles, prompt buttons, or callouts; use top rules or full borders instead.
- **Don't** place uppercase kickers, section numbers, or eyebrow chips above headings.
- **Don't** render internal order UUIDs on any customer-facing page or chat card.
- **Don't** stack multi-row sticky headers or mega-CTA footers on transactional pages (`/cart`, `/pay`, `/chat`).
- **Don't** rely on `html.dark` tokens inside `.storefront` or leave photo-less product cards displaying only a category name.
