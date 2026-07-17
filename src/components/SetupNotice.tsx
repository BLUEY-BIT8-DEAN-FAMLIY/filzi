export default function SetupNotice() {
  return (
    <div className="login-page">
      <div className="login-card setup-notice">
        <div className="login-logo">
          <img src={import.meta.env.BASE_URL + 'filzi.svg'} alt="FILZI" width={64} height={64} />
          <h1>FILZI</h1>
          <p>כמעט מוכן! נשאר רק לחבר את Supabase</p>
        </div>
        <ol className="setup-steps">
          <li>
            צור פרויקט חדש ב־<a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Supabase Dashboard</a>
          </li>
          <li>
            העתק את ה־<b>Project URL</b> ואת ה־<b>anon public key</b> מ־
            <code>Settings → API</code>
          </li>
          <li>
            הדבק אותם בקובץ <code>.env</code> בתיקיית הפרויקט
          </li>
          <li>
            הרץ את <code>supabase/setup.sql</code> ב־SQL Editor
          </li>
          <li>
            הפעל את ספק Google ב־<code>Authentication → Providers</code>
          </li>
          <li>הפעל מחדש את השרת (npm run dev)</li>
        </ol>
        <p className="muted">הוראות מפורטות צעד־אחר־צעד בקובץ SETUP.md</p>
      </div>
    </div>
  )
}
