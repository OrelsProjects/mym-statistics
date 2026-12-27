export type EnFaq = { q: string; a: string };

/** Visible English FAQs for flagship core pages. Answers stay grounded in published club facts. */
export const EN_FAQS: Record<string, EnFaq[]> = {
  "/deepsiam": [
    { q: "Where is Deep Siam in Eilat?", a: "Deep Siam is a dive club on Coral Beach, Turquoise Alley 2, Eilat, on the Red Sea. Courses, introductory dives, guided dives, equipment rental and diving insurance are booked from this site, and checkout is completed on deepsiam.co.il." },
    { q: "Can I try scuba diving in Eilat without a licence?", a: "Yes. Introductory dives are available for first-timers with an instructor. Certified divers can book guided dives, refresher dives, or equipment rental. Call 054-2444505 or WhatsApp to confirm a time." },
    { q: "Do you run Open Water and Advanced courses in Eilat?", a: "Yes. The diving school covers beginner Open Water (1-star) and 1+2 packages, speciality courses, technical diving, instructor pathways, and youth Gadna programmes. Each course page lists the public price." },
  ],
  "/deepsiam/scuba-diving/diving-with-instructor/Introductory": [
    { q: "What is an introductory dive in Eilat?", a: "An introductory dive is a first scuba experience with a Deep Siam instructor in the Red Sea. You do not need a diving licence. The instructor handles the briefing, equipment and in-water supervision." },
    { q: "What is the difference between a short and a full introductory dive?", a: "The short intro is a compact first taste of scuba. The full intro is a longer session with more time in the water. Both are listed with their public prices on this site." },
    { q: "How do I book an introductory dive?", a: "Use the Buy button on the dive page to continue on deepsiam.co.il, or call 054-2444505 / WhatsApp to check availability for your dates." },
  ],
  "/deepsiam/scuba-diving/diving-with-instructor/Introductory/full-intro": [
    { q: "Who can join a full introductory dive in Eilat?", a: "The full introductory dive is for guests who want a longer first scuba session with an instructor. No previous diving licence is required." },
    { q: "Is equipment included?", a: "Introductory dives are run with club equipment and instructor supervision. Check the product page for what the published price includes, then complete checkout on deepsiam.co.il." },
  ],
  "/deepsiam/scuba-diving/diving-with-instructor/guided": [
    { q: "Do I need a diving licence for a guided dive in Eilat?", a: "Yes. Guided dives are for certified divers. If you are not certified, book an introductory dive instead." },
    { q: "Can I dive with my own equipment?", a: "Yes. Guided-dive options include dives with club equipment and a guided dive without equipment for certified divers who bring their own kit." },
    { q: "Are private or technical guided dives available?", a: "Yes. Deep Siam lists a private guided dive, a technical guided dive, and a guided scooter dive in Eilat, each with its own public price." },
  ],
  "/deepsiam/scuba-diving/diving-with-instructor/refresh-dives": [
    { q: "When should I book a refresher dive in Eilat?", a: "A refresher is for certified divers who have not dived for a while and want instructor supervision before independent or guided diving. Deep Siam offers a refresher dive, a refresher day, and a private refresher." },
    { q: "Does a refresher include equipment?", a: "Check the specific refresher page. After a refresher, a rental option is also listed for divers who continue diving with club equipment." },
  ],
  "/deepsiam/diving-school/basic-courses": [
    { q: "What is the first scuba course in Eilat?", a: "The first certification is the Open Water / 1-star course. Deep Siam also offers a combined 1+2 package that continues to Advanced Open Water, plus private course options." },
    { q: "Are internationally recognised courses available?", a: "Deep Siam certifies through international agencies used by the club, including SDI and IANTD. The licence is recognised worldwide. Ask the club if you need a specific agency card." },
    { q: "Can I add lodging to a dive course?", a: "Yes. Dive-and-stay packages are listed under Promotions, including diver lodging on Rakefet Path. Course pages also note when discounted lodging applies." },
  ],
  "/deepsiam/diving-school/basic-courses/ow": [
    { q: "How long is the Open Water course in Eilat?", a: "The published Open Water / 1-star course at Deep Siam is a multi-day programme. Check this page for the current duration, included dives and public price, then book on deepsiam.co.il." },
    { q: "What certification do I receive?", a: "Successful students receive an international scuba certification used by the club (SDI or IANTD, as listed on the course). The card is intended for worldwide recreational diving within the licence limits." },
  ],
  "/deepsiam/diving-school/basic-courses/ow-aa": [
    { q: "What is the 1+2 Open Water package?", a: "The 1+2 package combines the first Open Water certification with the Advanced / 2-star level, so you continue training without a long gap. Gold and savings package versions are listed separately." },
    { q: "Does the package include extra dives after the course?", a: "Package pages list the published extras, such as free dives after certification. Compare the gold and savings tables on the gold package page before you book." },
  ],
  "/deepsiam/diving-school/technical": [
    { q: "What technical diving courses does Deep Siam offer in Eilat?", a: "The technical school lists nitrox progression, trimix, sidemount, CCR / rebreather pathways, and crossover courses with TDI and IANTD. Each course page states prerequisites and the public price." },
    { q: "Do I need recreational certification first?", a: "Yes. Technical courses assume you already hold the recreational or technical prerequisites named on that course page. Contact the club if you are unsure which crossover you need." },
  ],
  "/deepsiam/insurance": [
    { q: "Do I need diving insurance in Israel?", a: "Dive clubs and boats commonly ask for valid diving insurance. Deep Siam sells short policies for 2 or 5 days, a 425-day international annual policy, and upgrades from a short policy to annual cover." },
    { q: "Where is the short diving insurance valid?", a: "The 2-day and 5-day policies are listed as valid in Eilat, the Mediterranean, Jordan and Egypt, and they include refresher dives. Read the policy for exact cover." },
    { q: "Can I extend a short policy to annual cover?", a: "Yes. If you bought a 2-day or 5-day policy in the last 12 months, an extension product upgrades it to international annual cover starting from the short policy start date." },
  ],
  "/deepsiam/promotions": [
    { q: "Can I book a dive-and-stay package in Eilat?", a: "Yes. Deep Siam lists diver lodging packages, including gold and savings stays on Rakefet Path, plus private apartments and Central Park Residence suites." },
    { q: "Where do I complete a lodging booking?", a: "Package and unit pages keep the original purchase or booking links. Diver-lodging checkout continues on deepsiam.co.il. Private units use the published booking frame when a Buy button is shown." },
  ],
  "/deepsiam/promotions/jacobeilat/divers-lodging-gold": [
    { q: "What is the gold diver lodging package?", a: "The gold package is diver lodging tied to Deep Siam courses or diving, at the Rakefet Path address published on the page. The public price and inclusions are listed on this page." },
    { q: "How do I book gold diver lodging?", a: "Use the Buy button to continue on deepsiam.co.il, or call 054-2444505 to confirm dates with the club." },
  ],
  "/deepsiam/promotions/jacobeilat/divers-lodging-savings": [
    { q: "How is the savings lodging package different from gold?", a: "Both are diver-lodging packages on Rakefet Path. The savings package is the lower published rate; gold includes the extras listed on its own page. Compare both pages before booking." },
    { q: "Is checkout on this website?", a: "No. The Buy button keeps the original deepsiam.co.il purchase link. This English page is for information, prices and booking navigation." },
  ],
};

export function enFaqs(path: string): EnFaq[] {
  return EN_FAQS[path] ?? [];
}
