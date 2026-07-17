# 🚀 FILZI — מדריך הקמה מלא

אפליקציית דרייב אישי + העברת קבצים (בסגנון WeTransfer + Google Drive).
המשתמשים והקבצים נשמרים ב-**Supabase**, עם התחברות דרך **Google**.

## שלב 1: יצירת פרויקט Supabase

1. היכנס ל-[supabase.com/dashboard](https://supabase.com/dashboard) (הרשמה חינמית)
2. לחץ **New project**, תן שם (למשל `filzi`), בחר סיסמה למסד הנתונים ואזור (מומלץ `eu-central-1` — הכי קרוב לישראל)
3. המתן כדקה עד שהפרויקט מוכן

## שלב 2: חיבור האפליקציה

1. בלוח הבקרה של Supabase: **Settings → API**
2. העתק את **Project URL** ואת **anon public** key
3. פתח את הקובץ `.env` בתיקיית הפרויקט והדבק:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

## שלב 3: הקמת מסד הנתונים

1. בלוח הבקרה: **SQL Editor → New query**
2. העתק את כל התוכן של הקובץ [`supabase/setup.sql`](supabase/setup.sql) והדבק
3. לחץ **Run** — זה יוצר:
   - טבלת `profiles` (כל המשתמשים נשמרים בה אוטומטית, כולל מתחברי Google)
   - טבלאות `transfers` + `transfer_files` להעברות קבצים
   - Buckets לאחסון: `drive` (פרטי) ו-`transfers` (לקישורי שיתוף)
   - הרשאות אבטחה (RLS) — כל משתמש רואה רק את הקבצים שלו

## שלב 4: הפעלת התחברות עם Google (בלוח הבקרה)

### א. יצירת אישורי OAuth בגוגל
1. היכנס ל-[Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. צור פרויקט חדש (או בחר קיים)
3. **APIs & Services → OAuth consent screen** — בחר **External**, מלא שם אפליקציה (FILZI) ואימייל, ושמור
4. **Credentials → Create Credentials → OAuth client ID**
   - Application type: **Web application**
   - ב-**Authorized redirect URIs** הוסף את הכתובת שמופיעה ב-Supabase (ראה סעיף ב׳ — בפורמט `https://xxxx.supabase.co/auth/v1/callback`)
5. העתק את ה-**Client ID** וה-**Client Secret**

### ב. הגדרה ב-Supabase
1. בלוח הבקרה של Supabase: **Authentication → Providers → Google**
2. הפעל את המתג (**Enable**)
3. הדבק את ה-Client ID וה-Client Secret
4. העתק משם את ה-**Callback URL** והוסף אותו ב-Google Cloud (סעיף א׳ שלב 4)
5. שמור

### ג. כתובות מותרות
ב-**Authentication → URL Configuration**:
- **Site URL**: `http://localhost:5173` (ובעתיד — כתובת האתר שלך)
- **Redirect URLs**: הוסף `http://localhost:5173/**`

## שלב 5: הרצה

```bash
npm install
npm run dev
```

פתח את [http://localhost:5173](http://localhost:5173) — תראה מסך התחברות עם כפתור Google. 🎉

## מה יש באפליקציה

| פיצ'ר | תיאור |
|---|---|
| 📁 הדרייב שלי | העלאה, הורדה, תיקיות, שינוי שם ומחיקה — כמו Google Drive |
| 🚀 העברת קבצים | בחירת קבצים → קבלת קישור שיתוף — כמו WeTransfer |
| ⏳ תוקף | קישורי שיתוף עם תפוגה (יום / 3 ימים / שבוע / חודש) |
| 📊 מעקב | ספירת הורדות והיסטוריית העברות |
| 🔒 אבטחה | RLS — כל משתמש רואה רק את הקבצים שלו; קישורי שיתוף עם טוקן UUID אקראי |

## הערות

- **גודל קבצים**: בתוכנית החינמית של Supabase המגבלה היא 50MB לקובץ (ניתן להעלות ב-Settings → Storage). בתוכנית Pro — עד 50GB.
- **ניקוי העברות שפג תוקפן**: הקבצים נשארים באחסון עד מחיקה ידנית מהמסך "ההעברות שלי". אפשר להוסיף בעתיד Edge Function מתוזמנת לניקוי אוטומטי.
- **פריסה לאינטרנט**: `npm run build` ואז להעלות את תיקיית `dist` ל-Vercel / Netlify / Cloudflare Pages. לא לשכוח לעדכן את ה-Site URL וה-Redirect URLs ב-Supabase.
