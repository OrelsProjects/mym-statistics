-- Owner WhatsApp message for cancellation terms. Idempotent: skip if the row already exists.
-- short_title stays plain Hebrew. The website icon lives only in icon_code.
INSERT INTO "messages" (
  "id",
  "user_id",
  "title",
  "short_title",
  "icon_code",
  "body",
  "position",
  "times_used",
  "is_active",
  "created_at"
)
SELECT
  'cancellation-policy-whatsapp',
  u."id",
  'תנאי ביטול',
  'תנאי ביטול',
  'img:cancellation',
  E'היי, אלה תנאי הביטול אצלנו, בקצרה:\nפעילויות יומיות ללקוח פרטי: מעל 48 שעות לפני הפעילות בלי דמי ביטול. בין 24 ל-48 שעות 50%, או שינוי מועד אחד בלי עלות אם יש מקום. פחות מ-24 שעות או אי הגעה: חיוב מלא.\nקורס צלילה: בחלון החוקי עד 5% או 100 ₪, הנמוך מביניהם. מעל 7 ימי עסקים לפני הפתיחה 200 ₪ דמי רישום, או דחייה חד-פעמית. בין 3 ל-7 ימים 50%. פחות מ-72 שעות או אי הגעה: חיוב מלא.\nקבוצות: מעל 21 ימים בלי דמי ביטול. בין 14 ל-21 ימים 25%. בין 7 ל-14 ימים 50%. פחות מ-7 ימים או אי הגעה: חיוב מלא.\nלינה ברקפת ובאגס: בלי חיוב עד שבוע לפני ההגעה, ובחגים ובעונות שיא עד 10 ימים. לינה דרך ליבו: סנטרל פארק עד 7 ימים לפני הצ''ק-אין, דירות פרטיות עד 5 ימים, והביטול דרך ליבו.\nהפירוט המלא כאן: https://www.0542444505.com/cancellation-policy\nאפשר גם להתקשר ל-054-2444505.',
  COALESCE((SELECT MAX(m."position") FROM "messages" m WHERE m."user_id" = u."id"), 0) + 1,
  0,
  true,
  CURRENT_TIMESTAMP
FROM "app_users" u
WHERE lower(u."email") = 'i0542444505@gmail.com'
  AND NOT EXISTS (
    SELECT 1 FROM "messages" existing WHERE existing."id" = 'cancellation-policy-whatsapp'
  );

INSERT INTO "messages_in_folders" ("id", "message_id", "folder_id", "is_active", "created_at")
SELECT
  'cancellation-policy-whatsapp-folder',
  'cancellation-policy-whatsapp',
  f."id",
  true,
  CURRENT_TIMESTAMP
FROM "folders" f
JOIN "app_users" u ON u."id" = f."user_id"
WHERE lower(u."email") = 'i0542444505@gmail.com'
  AND f."is_active" = true
  AND EXISTS (SELECT 1 FROM "messages" m WHERE m."id" = 'cancellation-policy-whatsapp')
  AND NOT EXISTS (
    SELECT 1 FROM "messages_in_folders" link
    WHERE link."message_id" = 'cancellation-policy-whatsapp'
  )
ORDER BY f."position" ASC
LIMIT 1;
