import type { CatalogCategory } from "../catalog/seed-data.ts";

/** One-line scope note per department, Thai first. Shown in the collection header and meta description. */
export const collectionScope: Record<CatalogCategory, { th: string; en: string }> = {
  home: {
    th: "ผ้าขนหนู เครื่องนอน โคมไฟ และของใช้ในบ้านทุกวัน",
    en: "Towels, bedding, a desk lamp and other everyday home items.",
  },
  kitchen: {
    th: "จาน กาต้มน้ำ เขียง กล่องอาหาร และตะเกียบ",
    en: "Plates, a kettle, a cutting board, food boxes and chopsticks.",
  },
  stationery: {
    th: "สมุด ปากกา และที่เย็บกระดาษ สำหรับบ้านหรือที่ทำงาน",
    en: "A notebook, pens and a stapler for home or the office.",
  },
  "personal-care": {
    th: "สบู่ล้างมือ แปรงสีฟัน แชมพู และทิชชู่",
    en: "Hand soap, a toothbrush, shampoo and tissues.",
  },
  cleaning: {
    th: "น้ำยาซักผ้า น้ำยาล้างจาน ถุงมือยาง และไม้กวาด",
    en: "Laundry and dish liquid, rubber gloves and a broom set.",
  },
  grocery: {
    th: "ข้าวหอมมะลิ ข้าวโอ๊ต ชาเขียว และถั่วอบ",
    en: "Jasmine rice, oats, green tea and roasted peanuts.",
  },
  outdoor: {
    th: "ร่มพับ กระเป๋าผ้า ขวดน้ำ และเสื่อออกกำลังกาย",
    en: "An umbrella, a tote, a water bottle and an exercise mat.",
  },
  baby: {
    th: "ผ้ากันเปื้อนผ้าฝ้ายสำหรับเด็กเล็ก",
    en: "A cotton bib for small children.",
  },
};
