# Building the "Log Expense" Shortcut

Built by hand in the iOS **Shortcuts** app (no `.shortcut` file, since it was made from Windows with no Mac).
Add each action from the **Search** bar at the bottom of the editor. New actions land at the end, so drag
them into place by their icon.

## What it does

1. **Ask** for one line of text (`250 lunch`).
2. **Send** it to the Apps Script as JSON.
3. **Read** the JSON reply one field at a time.
4. **React**: a ✅ notification on success, or a "Not saved: <reason>" menu with **Try again**.

## Actions, in order

Create a new shortcut and rename it **Log Expense**.

| # | Action | Settings |
|---|---|---|
| 1 | **Ask for Input** | Type **Text**, prompt `Expense` (e.g. `250 lunch`) |
| 2 | **Get Contents of URL** | URL = your `/exec` URL. Tap ›: Method **POST**, Request Body **JSON**, fields: `key` (Text) = your secret, `text` (Text) = **Provided Input** (exactly one token) |
| 3 | **Get Dictionary Value** | Get **Value** for `amount` in **Contents of URL** |
| 4 | **Set Variable** | `amt` = **Dictionary Value** |
| 5 | **If** | `amt` **has any value** (adds *Otherwise* and *End If*) |

**Between *If* and *Otherwise*: saved**

| # | Action | Settings |
|---|---|---|
| 6 | **Get Dictionary Value** | `type` in **Contents of URL** |
| 7 | **Set Variable** | `type` |
| 8 | **Get Dictionary Value** | `today` in **Contents of URL** |
| 9 | **Set Variable** | `today` |
| 10 | **Get Dictionary Value** | `month` in **Contents of URL** |
| 11 | **Set Variable** | `month` |
| 12 | **Show Notification** | `✅ ₹`*amt* *type*` · today ₹`*today*` · month ₹`*month* |

**Between *Otherwise* and *End If*: not saved**

| # | Action | Settings |
|---|---|---|
| 13 | **Get Dictionary Value** | `error` in **Contents of URL** |
| 14 | **Choose from Menu** | Prompt `Not saved: ` + **Dictionary Value**; options `Try again`, `Cancel` |
| 15 | **Run Shortcut** | **Log Expense**, placed under **Try again** (tap › and turn off *Show While Running*). Leave **Cancel** empty. |

The end should read: *Otherwise → Get error → Choose from Menu (Try again → Run Log Expense, Cancel) → End Menu → End If*.

## Gotchas

- **Every Get Dictionary Value after the first** defaults to the previous action's output. Tap its last field →
  **Clear** → **Select Variable** → tap the *Get contents of URL* action, so it reads **Contents of URL**.
- The `text` field must hold **one** *Provided Input*; two tokens sends the text twice.
- The success check is on `amount`, not `ok`: Shortcuts handles JSON booleans unreliably, and if Google ever returns
  an HTML error page, `amount` is missing, so it still lands in "Not saved".
- Keys are case-sensitive: `amount`, not `amounts`.

## Test it

Tap ▶ in the editor:

- `50 tea` should give the ✅ notification and add a row in the sheet.
- `tea` should give the "Not saved: no amount found" menu; **Try again** reopens the popup.
- "Not saved: unauthorized" means the `key` doesn't match the script's `SECRET`.
- "Not saved: " with nothing after it means the reply wasn't JSON (usually the web app isn't deployed with access **Anyone**).

## Turn on Back Tap

*Settings → Accessibility → Touch → Back Tap → Double Tap →* **Log Expense** (under *Shortcuts*).
