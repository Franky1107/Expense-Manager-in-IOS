# Expense Manager in iOS

Log an expense in two seconds: **double-tap the back of the iPhone → type `250 lunch` → done.**
No app, no server, no third-party services.

```
iPhone Back Tap ─▶ iOS Shortcut "Log Expense" ─▶ Google Apps Script web app ─▶ Google Sheet
                         ▲                                │
                         └──── "✅ ₹250 lunch · today ₹830 · month ₹12400" ◀┘
```

## What you type

The first number is the amount (`₹`, `Rs`, commas and up to 2 decimals are fine).
The next word is the **type**, everything after it is **notes**. Both are optional.

| You type | Amount | Type | Notes |
|---|---|---|---|
| `250 lunch` | 250 | lunch | |
| `250 lunch with team` | 250 | lunch | with team |
| `₹1,250.50 groceries` | 1250.5 | groceries | |
| `Rs 40 chai` | 40 | chai | |
| `500` | 500 | | |
| `lunch` | rejected: *no amount found* | | |
| `0 test` | rejected: *amount must be > 0* | | |
| `99.999 x` | rejected: *max 2 decimals* | | |

## The sheet

One tab called **`Log`**, columns **Timestamp | Amount | Type | Notes**. Timestamps are IST (Asia/Kolkata). INR only, expenses only.

## The API (Apps Script web app)

`POST <your /exec URL>` with a JSON body. Every request carries the secret; there is no GET.

| Body | Reply |
|---|---|
| `{"key": "<secret>", "text": "250 lunch"}` | `{"ok": true, "amount": 250, "type": "lunch", "notes": "", "today": 830, "month": 12400}` |
| `{"key": "<secret>", "action": "list"}` | `{"ok": true, "rows": [{"ts": "2026-12-11T09:05:00.000Z", "amount": 250, "type": "lunch", "notes": ""}, …]}` |
| wrong key / bad input / any failure | `{"ok": false, "error": "unauthorized" \| "no amount found" \| …}` |

- The secret lives in **Script Properties** (`SECRET`), never in the code.
- `appendRow` runs inside `LockService`, so two quick taps can't collide.
- `today` / `month` are the IST day and calendar-month totals.
- It never throws: errors come back as `{"ok": false, "error": "..."}`.
- `list` feeds the live dashboard in my portfolio's admin portal.

## Repo layout

```
apps-script/Code.gs          the web app (doPost, parse, totals, list, testParse)
apps-script/appsscript.json  manifest: IST time zone, V8, web app as Me / Anyone
docs/ios-shortcut.md         click-by-click build of the "Log Expense" Shortcut + Back Tap
scripts/test-parse.mjs       runs testParse() locally with Node
```

## Setup

1. **Sheet**: create a Google Sheet, rename the first tab to `Log`, put `Timestamp | Amount | Type | Notes` in row 1.
   *File → Settings → Time zone → (GMT+05:30) India Standard Time.*
2. **Script**: *Extensions → Apps Script*. Paste `apps-script/Code.gs`.
   *Project Settings → tick "Show appsscript.json"*, paste `apps-script/appsscript.json`.
3. **Secret**: *Project Settings → Script Properties → Add* `SECRET` = a long random string
   (PowerShell: `[guid]::NewGuid().ToString('N')`).
4. **Test**: run `testParse` in the editor (approve permissions) → log says `testParse: all 9 passed`.
5. **Deploy**: *Deploy → New deployment → Web app*, Execute as **Me**, Who has access **Anyone** → copy the `/exec` URL.
   After any code change: *Deploy → Manage deployments → ✏️ → Version: New version → Deploy* (keeps the same URL).
6. **Shortcut + Back Tap**: follow [docs/ios-shortcut.md](docs/ios-shortcut.md).

### Test from Windows PowerShell

```powershell
$url  = "https://script.google.com/macros/s/XXXX/exec"
$body = @{ key = "YOUR_SECRET"; text = "250 lunch" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri $url -ContentType "application/json" -Body $body
```

### Test the parser locally

```bash
node scripts/test-parse.mjs   # → testParse: all 9 passed
```

## Known limits

- No internet on the phone: Shortcuts can't catch a failed request, so iOS shows its own error instead of "Not saved / Try again".
- `today` and `month` read the whole sheet on every entry, which is fine for years of personal logs.
- The type is always the 2nd word, so a note needs a type in front of it.
