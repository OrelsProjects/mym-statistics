/** Descriptive Hebrew alts and intrinsic sizes for lodging photos. Scene text comes from the actual files. */

export type LodgingImageMeta = { alt: string; width: number; height: number };

const PRIVATE = "/lodging/img/private";
const CP = "/deepsiam/img/central-park";
const DS = "https://deepsiam.co.il/uploads/public/deep_siam/Category_1329";

export const LODGING_IMAGES: Record<string, LodgingImageMeta> = {
  [`${PRIVATE}/hatmarim-13-1.webp`]: { alt: "סלון בהתמרים 13 באילת עם ספה אפורה, כורסה כתומה, טלוויזיה ויציאה למרפסת", width: 1400, height: 930 },
  [`${PRIVATE}/hatmarim-13-2.webp`]: { alt: "מרפסת פרטית בהתמרים 13 באילת עם שולחן אוכל עגול ונוף להרים", width: 1400, height: 933 },
  [`${PRIVATE}/hatmarim-13-3.webp`]: { alt: "פינת ישיבה בהתמרים 13 באילת עם ספה בהירה, שולחן עץ וקיר עץ כהה", width: 1400, height: 933 },
  [`${PRIVATE}/hatmarim-13-4.webp`]: { alt: "חדר רחצה בהתמרים 13 באילת עם כיור עץ, מראה ואסלה תלויה", width: 1400, height: 933 },
  [`${PRIVATE}/hatmarim-13-5.webp`]: { alt: "מטבח מאובזר בהתמרים 13 באילת עם מקרר שחור, מדיח ופינת אוכל", width: 1400, height: 933 },

  [`${PRIVATE}/golf-residence-3-1.webp`]: { alt: "סלון ופינת אוכל בגולף רזידנס 3 באילת עם שולחן עץ וספות אפורות", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-3-2.webp`]: { alt: "בריכת השחייה במתחם גולף רזידנס באילת עם ביתן לבן ועצי דקל", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-3-3.webp`]: { alt: "סלון פתוח למטבח בגולף רזידנס 3 באילת עם מקרר ופינת אוכל", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-3-4.webp`]: { alt: "מרפסת פרטית בגולף רזידנס 3 באילת עם ספה, כורסאות ועציץ", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-3-5.webp`]: { alt: "חדר רחצה בגולף רזידנס 3 באילת עם מקלחת, אסלה ומכונת כביסה", width: 1400, height: 933 },

  [`${PRIVATE}/golf-residence-5-1.webp`]: { alt: "סלון בגולף רזידנס 5 באילת עם שתי ספות בהירות ושולחן לבן", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-5-2.webp`]: { alt: "מרפסת פרטית בגולף רזידנס 5 באילת עם ספת רביצה ונוף לעצים", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-5-3.webp`]: { alt: "חדר שינה בגולף רזידנס 5 באילת עם מיטה זוגית, מצעים לבנים וקיר אפור", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-5-4.webp`]: { alt: "בריכת השחייה במתחם גולף רזידנס באילת, תמונה משותפת עם גולף רזידנס 3", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-5-5.webp`]: { alt: "חדר רחצה בגולף רזידנס 5 באילת עם מקלחון זכוכית וקירות פסיפס כהים", width: 1400, height: 933 },

  [`${PRIVATE}/golf-residence-8-1.webp`]: { alt: "מרפסת בגולף רזידנס 8 באילת עם כורסאות, שולחן ונוף לים ולהרים", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-8-2.webp`]: { alt: "סלון בגולף רזידנס 8 באילת עם ספה אפורה, כריות כתומות ויציאה למרפסת", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-8-3.webp`]: { alt: "מטבח לבן בגולף רזידנס 8 באילת עם מקרר כפול, כיריים ופינת אוכל", width: 1400, height: 933 },
  [`${PRIVATE}/golf-residence-8-4.webp`]: { alt: "סלון פתוח בגולף רזידנס 8 באילת עם ספה, פינת אוכל ומטבח מול המרפסת", width: 1400, height: 932 },
  [`${PRIVATE}/golf-residence-8-5.webp`]: { alt: "סלון ופינת אוכל בגולף רזידנס 8 באילת עם ספה אפורה ושולחן לבן", width: 1400, height: 933 },

  [`${PRIVATE}/avnei-hahoshen-3-1.webp`]: { alt: "סלון באבני החושן 3 באילת עם ספה אפורה, פינת אוכל ויציאה למרפסת", width: 1400, height: 933 },
  [`${PRIVATE}/avnei-hahoshen-3-2.webp`]: { alt: "חדר רחצה באבני החושן 3 באילת עם אמבטיה, כיור ואסלה", width: 1400, height: 933 },
  [`${PRIVATE}/avnei-hahoshen-3-3.webp`]: { alt: "מטבח באבני החושן 3 באילת עם מקרר, תנור, מדיח ומכונת אספרסו", width: 1400, height: 923 },
  [`${PRIVATE}/avnei-hahoshen-3-4.webp`]: { alt: "חדר שינה באבני החושן 3 באילת עם מיטה זוגית לבנה וחלון", width: 1400, height: 944 },
  [`${PRIVATE}/avnei-hahoshen-3-5.webp`]: { alt: "מרפסת פרטית באבני החושן 3 באילת עם קשתות, שולחן עץ ונוף לעיר", width: 1400, height: 933 },

  [`${PRIVATE}/avnei-hahoshen-38-3-1.webp`]: { alt: "סלון ומטבח באבני החושן 38.3 באילת עם טלוויזיה, מקרר ופינת אוכל", width: 1400, height: 933 },
  [`${PRIVATE}/avnei-hahoshen-38-3-2.webp`]: { alt: "פינת אוכל ומטבח באבני החושן 38.3 באילת עם כיסאות לבנים", width: 1400, height: 933 },
  [`${PRIVATE}/avnei-hahoshen-38-3-3.webp`]: { alt: "חדר רחצה באבני החושן 38.3 באילת עם מקלחון זכוכית ואסלה", width: 1400, height: 933 },
  [`${PRIVATE}/avnei-hahoshen-38-3-4.webp`]: { alt: "חדר שינה עם מיטה זוגית לבנה, תמונה משותפת לאבני החושן 3 ולאבני החושן 38.3 באילת", width: 1400, height: 944 },
  [`${PRIVATE}/avnei-hahoshen-38-3-5.webp`]: { alt: "מרפסת באבני החושן 38.3 באילת עם שולחן עץ, קשתות ונוף לבריכה", width: 1400, height: 933 },

  [`${PRIVATE}/avnei-hahoshen-38-4-1.webp`]: { alt: "סלון ופינת אוכל באבני החושן 38.4 באילת עם טלוויזיה וכיסאות צהובים", width: 1400, height: 933 },
  [`${PRIVATE}/avnei-hahoshen-38-4-2.webp`]: { alt: "חדר רחצה באבני החושן 38.4 באילת עם כיור, אסלה ומקלחון", width: 1400, height: 933 },
  [`${PRIVATE}/avnei-hahoshen-38-4-3.webp`]: { alt: "מטבח באבני החושן 38.4 באילת עם ארונות עץ, מדיח ומקרר כסוף", width: 1400, height: 933 },
  [`${PRIVATE}/avnei-hahoshen-38-4-4.webp`]: { alt: "מרפסת באבני החושן 38.4 באילת עם ספה כחולה, שולחן עץ וקשתות", width: 1400, height: 933 },
  [`${PRIVATE}/avnei-hahoshen-38-4-5.webp`]: { alt: "סלון באבני החושן 38.4 באילת עם ספה כחולה, פינת אוכל ויציאה למרפסת", width: 1400, height: 933 },

  [`${CP}/central-park-garden-1.webp`]: { alt: "סלון בסוויטת גארדן סנטרל פארק רזידנס באילת עם ספה שחורה וטלוויזיה", width: 1400, height: 934 },
  [`${CP}/central-park-garden-2.webp`]: { alt: "פינת אוכל בסוויטת גארדן סנטרל פארק רזידנס באילת מול המטבח והטלוויזיה", width: 1400, height: 934 },
  [`${CP}/central-park-garden-3.webp`]: { alt: "חדר רחצה בסוויטת גארדן סנטרל פארק רזידנס באילת עם כיור ואסלה", width: 1400, height: 934 },
  [`${CP}/central-park-garden-4.webp`]: { alt: "מיטה זוגית בסוויטת גארדן סנטרל פארק רזידנס באילת עם ציור פרחים ומגבות", width: 1400, height: 934 },
  [`${CP}/central-park-garden-5.webp`]: { alt: "חדר שינה בסוויטת גארדן סנטרל פארק רזידנס באילת עם מיטה זוגית ושני חלונות", width: 900, height: 600 },

  [`${CP}/central-park-royal-1.webp`]: { alt: "חדר שינה בסוויטת Royal סנטרל פארק רזידנס באילת עם מיטה זוגית וציור פרחים", width: 900, height: 600 },
  [`${CP}/central-park-royal-2.webp`]: { alt: "מטבח בסוויטת Royal סנטרל פארק רזידנס באילת עם מקרר נירוסטה וכיור", width: 1400, height: 934 },
  [`${CP}/central-park-royal-3.webp`]: { alt: "חדר שינה בסוויטת Royal סנטרל פארק רזידנס באילת עם מיטה זוגית ודלת פתוחה", width: 1400, height: 934 },
  [`${CP}/central-park-royal-4.webp`]: { alt: "חדר עם שתי מיטות יחיד בסוויטת Royal סנטרל פארק רזידנס באילת", width: 1400, height: 934 },
  [`${CP}/central-park-royal-5.webp`]: { alt: "חדר שינה בסוויטת Royal סנטרל פארק רזידנס באילת עם מיטה זוגית וחלון לווילון", width: 1400, height: 934 },

  [`${CP}/central-park-tulip-1.webp`]: { alt: "סלון ופינת אוכל בסוויטת Tulip סנטרל פארק רזידנס באילת עם חלונות גדולים", width: 1400, height: 934 },
  [`${CP}/central-park-tulip-2.webp`]: { alt: "חדר שינה בסוויטת Tulip סנטרל פארק רזידנס באילת עם מיטה זוגית וציור צבעונים", width: 1400, height: 934 },
  [`${CP}/central-park-tulip-3.webp`]: { alt: "מרפסת בסוויטת Tulip סנטרל פארק רזידנס באילת עם כורסאות ונוף לעיר", width: 1400, height: 934 },
  [`${CP}/central-park-tulip-4.webp`]: { alt: "מטבח בסוויטת Tulip סנטרל פארק רזידנס באילת עם ארונות לבנים, תמונה משותפת עם סוויטת Prime", width: 1400, height: 934 },
  [`${CP}/central-park-tulip-5.webp`]: { alt: "סלון בסוויטת Tulip סנטרל פארק רזידנס באילת עם ספה אפורה וכורסה אדומה", width: 900, height: 600 },

  [`${CP}/central-park-royal-tulip-1.webp`]: { alt: "סלון בסוויטת Royal Tulip סנטרל פארק רזידנס באילת עם ספה אפורה וציור ורדים", width: 1400, height: 934 },
  [`${CP}/central-park-royal-tulip-2.webp`]: { alt: "חדר רחצה בסוויטת Royal Tulip סנטרל פארק רזידנס באילת עם כיור ואסלה", width: 1400, height: 934 },
  [`${CP}/central-park-royal-tulip-3.webp`]: { alt: "מטבח בסוויטת Royal Tulip סנטרל פארק רזידנס באילת עם מקרר נירוסטה", width: 1400, height: 934 },
  [`${CP}/central-park-royal-tulip-4.webp`]: { alt: "חדר עם שתי מיטות בסוויטת Royal Tulip סנטרל פארק רזידנס באילת", width: 1400, height: 934 },
  [`${CP}/central-park-royal-tulip-5.webp`]: { alt: "חדר שינה בסוויטת Royal Tulip סנטרל פארק רזידנס באילת עם מיטה זוגית וציור פרחים", width: 900, height: 600 },

  [`${CP}/central-park-prime-1.webp`]: { alt: "פינת אוכל בסוויטת Prime סנטרל פארק רזידנס באילת עם שולחן זכוכית וציור פרחים", width: 1400, height: 934 },
  [`${CP}/central-park-prime-2.webp`]: { alt: "מטבח בסוויטת Prime סנטרל פארק רזידנס באילת עם ארונות לבנים, תמונה משותפת עם סוויטת Tulip", width: 1400, height: 934 },
  [`${CP}/central-park-prime-3.webp`]: { alt: "בקבוק יין וכוסות על שולחן בסוויטת Prime סנטרל פארק רזידנס באילת", width: 1400, height: 934 },
  [`${CP}/central-park-prime-4.webp`]: { alt: "חדר עם שתי מיטות בסוויטת Prime סנטרל פארק רזידנס באילת", width: 1400, height: 934 },
  [`${CP}/central-park-prime-5.webp`]: { alt: "חדר שינה בסוויטת Prime סנטרל פארק רזידנס באילת עם מיטה זוגית וציור צבעונים", width: 900, height: 600 },

  "/sochnim/img/d0e626279de296.webp": { alt: "מטבחון וסלון בסטודיו רקפת באילת עם ספה שחורה וארונות צהובים", width: 1100, height: 735 },
  "/sochnim/img/2e825d31850dfb.webp": { alt: "סלון ומרפסת בסוויטת גארדן רקפת באילת עם קיר ירוק ונוף לדקלים", width: 1100, height: 735 },
  "/sochnim/img/fe008f5826d64f.webp": { alt: "חדר שינה ביחידת אגס באילת עם מיטה זוגית, מיטת יחיד ומטבחון", width: 1100, height: 735 },
  "/sochnim/img/c8ce3fc9d8c96a.webp": { alt: "סלון בסוויטת משפחה רקפת באילת עם ספה כחולה וחלון פנורמי למפרץ", width: 1100, height: 735 },

  [`${DS}/2-1-.jpg`]: { alt: "חדר שינה בסטודיו רקפת באילת עם מיטה זוגית וקיר כתום", width: 600, height: 401 },
  [`${DS}/4-4-.jpg`]: { alt: "חצר משותפת ליד סטודיו רקפת באילת עם קיר צבעוני, שולחן וכיסאות, תמונה שמופיעה גם ביחידת אגס", width: 600, height: 401 },
  [`${DS}/4-3-.jpg`]: { alt: "מטבחון וסלון בסטודיו רקפת באילת עם ארונות צהובים וספה שחורה", width: 600, height: 401 },
  [`${DS}/3.jpg`]: { alt: "חדר רחצה בסטודיו רקפת באילת עם מקלחת, כיור ואסלה", width: 600, height: 401 },
  [`${DS}/6.jpg`]: { alt: "חצר משותפת ליד סטודיו רקפת באילת עם דק עץ, כיסאות וסככת קש", width: 600, height: 401 },

  [`${DS}/5-2.jpg`]: { alt: "סלון בסוויטת גארדן רקפת באילת עם ספה כחולה ויציאה למרפסת", width: 600, height: 401 },
  [`${DS}/2.jpg`]: { alt: "מרפסת וגינה בסוויטת גארדן רקפת באילת עם בר ישיבה ונוף לים", width: 600, height: 401 },
  [`${DS}/5.jpg`]: { alt: "בריכת שכשוך בגינה של סוויטת גארדן רקפת באילת תחת סככת קש", width: 600, height: 401 },
  [`${DS}/9-3-.jpg`]: { alt: "מטבחון בסוויטת גארדן רקפת באילת עם ארונות צהובים ומקרר", width: 600, height: 401 },
  [`${DS}/91-scaled-scalee-.jpg`]: { alt: "חדר שינה בסוויטת גארדן רקפת באילת עם מיטה זוגית וטלוויזיה", width: 2560, height: 1710 },

  [`${DS}/8-3-.jpg`]: { alt: "חדר שינה ביחידת אגס באילת עם מיטה זוגית, מיטת יחיד ומטבחון", width: 600, height: 401 },
  [`${DS}/6-1-.jpg`]: { alt: "חדר רחצה ביחידת אגס באילת עם מקלחון זכוכית וכיור עגול", width: 600, height: 401 },
  [`${DS}/2-2-.jpg`]: { alt: "חדר שינה ביחידת אגס באילת עם מיטה זוגית, טלוויזיה ומתלה בגדים", width: 600, height: 401 },
  [`${DS}/1-5-.jpg`]: { alt: "חדר שינה ומטבחון ביחידת אגס באילת עם מיטה זוגית וחלון", width: 600, height: 401 },

  [`${DS}/1-6-.jpg`]: { alt: "סלון בסוויטת משפחה רקפת באילת עם ספה כחולה וחלון פנורמי למפרץ", width: 500, height: 334 },
  [`${DS}/10.jpg`]: { alt: "מטבח בסוויטת משפחה רקפת באילת עם ארונות ירוקים ומקרר", width: 600, height: 401 },
  [`${DS}/4-5-.jpg`]: { alt: "פינת אוכל בסוויטת משפחה רקפת באילת עם שולחן עץ ונוף לסלון", width: 600, height: 401 },
  [`${DS}/3-3-1-scaled.jpg`]: { alt: "חדר שינה בסוויטת משפחה רקפת באילת עם מיטה זוגית וקיר ירוק", width: 2560, height: 1710 },
  [`${DS}/3-1-.jpg`]: { alt: "סלון בסוויטת משפחה רקפת באילת עם ספה כחולה, טלוויזיה ופינת אוכל", width: 600, height: 401 },

  [`${DS}/IMG_20220424_110924.jpg`]: { alt: "חדר דורם בלינת צוללים באילת עם שתי מיטות קומותיים ולוקרים כחולים", width: 1200, height: 900 },
  [`${DS}/IMGWA0013-768x576-20220425-.jpg`]: { alt: "כיורי רחצה בלינת צוללים באילת עם מראות עגולות וקיר ירוק-צהוב", width: 768, height: 576 },
  [`${DS}/IMGWA0011-768x576-20220425-.jpg`]: { alt: "חצר בלינת צוללים באילת עם שולחנות עץ, ספסלים ומדרגות ירוקות", width: 768, height: 576 },
  [`${DS}/IMG_20220424_111746.jpg`]: { alt: "מטבח בלינת צוללים באילת עם מקררים, מיקרוגל וכיריים", width: 1200, height: 900 },
  [`${DS}/IMGWA0012-768x576-20220425-.jpg`]: { alt: "מקלחות בלינת צוללים באילת עם כיורים לבנים וקיר אדום", width: 768, height: 576 },
};

export function lodgingImageMeta(src: string): LodgingImageMeta {
  const key = src.split("?")[0];
  return LODGING_IMAGES[key] ?? { alt: "", width: 1400, height: 933 };
}

export function lodgingImageAlt(src: string, fallback: string): string {
  const alt = lodgingImageMeta(src).alt.trim();
  return alt || fallback;
}
