# Outage desk

A working outage desk for a small power company. Customers report a fault. The control room records it, step by step. The reports write themselves, as PDF, Excel and CSV files.

**Everything here is made up:** the company, the places, the feeders, the figures and the price. In a real emergency call 112 or your own power company.

| Open | What it is |
|---|---|
| [Live desk](https://thisisbahbah.github.io/outage-desk/live/) | The real thing, on the real clock: report, record, tell customers, save the reports |
| [Demo site](https://thisisbahbah.github.io/outage-desk/) | A walk-through with a made-up clock: sixteen tools, a sample payment-chat bot, an outage map |
| [Every tool](https://thisisbahbah.github.io/outage-desk/tools/) | Sixteen ways to run a desk, from paper cards to an app, each to use or download |

## Try it in two minutes

1. Open the [live desk](https://thisisbahbah.github.io/outage-desk/live/) and press **Report a fault**.
2. Press **Control room**, name your desk, and record the outage.
3. Press **Set up**, then **Load a sample month**.
4. Press **Reports**, choose one, and save it as a PDF or an Excel file.
5. To use two phones, press **Set up**, **Make a link**, and scan the code with the other phone.

The record stays on your device. Linked devices pass it through three free services ([ntfy.sh](https://ntfy.sh), HiveMQ and EMQX), locked with a key that is only in the link. One of the three is enough.

## What it will not let you do

- Record power back while a crew has not said the line is clear.
- Record power back while a danger report on that feeder has not been checked, or while any open one has no feeder yet.
- Change a time without a reason. The old time stays in the log.
- Record a step before the one that must come first, or at a time that has not come yet.
- Record the same feeder as off twice at once.

It only keeps the record. It cannot switch anything on or off.

## The bots

One conversation, in English and Pidgin, in [`docs/shared/bot.js`](docs/shared/bot.js). Danger comes first, whatever the bot was asking. It never asks for a name, a phone number or a meter number.

| Where | What you need |
|---|---|
| Website chat | Nothing. It works now |
| Telegram | A token from [@BotFather](https://t.me/BotFather), and one of the two ways below |
| WhatsApp | A Meta developer app, and the server below |
| A payment company's own chat | The server below, and the payment company |

## The server: one record for every device, and bots that answer day and night

### On a laptop

```
npm install
DESK_KEY=choose-a-long-key TELEGRAM_TOKEN=your-token node serve.mjs
```

Open http://localhost:8787. Phones on the same Wi-Fi use the laptop's address instead of `localhost`. The Telegram bot runs without a public address. On Windows, set the two values with `set NAME=value` first, one to a line.

### On Netlify, free

1. At [app.netlify.com/start](https://app.netlify.com/start), choose GitHub, then this repository. Netlify reads `netlify.toml`, so change nothing.
2. Before you press Deploy, add `DESK_KEY` under Environment variables. Add the Telegram and WhatsApp keys too if you have them. The names are in [`.env.example`](.env.example).
3. New projects start private. Open **Project configuration**, **General**, **Visitor access**, **Project visibility**, and choose **Public**. Then check the link in a private window. The bots cannot reach a private project.
4. Open the site, then `/live/#setup`, and type the desk key.

A live deploy uses 15 of the free plan's 300 monthly credits, and when the credits run out every site in that Netlify team stops. So after the first deploy, Netlify deploys only when a commit message contains `[server]`. If the team already runs a site that matters, use a separate free team for this one.

**Telegram on Netlify.** The bot answers in private chats only, not in groups. Set `TELEGRAM_TOKEN` and `TELEGRAM_SECRET`, deploy, then open this once, with your own values:

```
https://api.telegram.org/bot<TELEGRAM_TOKEN>/setWebhook?url=https://<your-site>/hook/telegram&secret_token=<TELEGRAM_SECRET>&allowed_updates=%5B%22message%22,%22edited_message%22,%22callback_query%22%5D
```

Staff who send the bot `/staff` and the desk key get danger reports on their phone as they arrive, and yesterday's report as a PDF at 07:00. If more than thirty alerts come in ten minutes, the phone gets one line a minute that says to open the desk.

**WhatsApp on Netlify.** Make an app at [developers.facebook.com](https://developers.facebook.com), add WhatsApp, and set the four `WA_` values. Under Configuration, set the callback address to `https://<your-site>/hook/whatsapp`, the verify token to your `WA_VERIFY`, and subscribe to `messages`. Meta gives a free test number that can write to five phones.

**A payment company's bot.** Send `X-Partner-Key` with every call.

| Call | What it does |
|---|---|
| `POST /intake/chat` `{"ref","text"}` | One step of the whole conversation. Returns the messages and buttons to show. `ref` is their own reference for the customer |
| `POST /intake/report` `{"ref","place","credit","neighbours","danger"}` | A finished report. Returns its number. `danger`, `credit` and `neighbours` take `"Y"` or `"N"`. Add a `note` for a few words. Send `number` with a `note` to add to an earlier report. If the note tells of danger, a new report may open: keep the number that comes back |
| `GET /intake/report/123456` | Where that report is now |
| `GET /intake/outbox`, `POST /intake/outbox/sent` `{"ids"}` | “Power is back” messages to pass on, and a tick for those sent |

### What the server keeps

The outage record, and for each chat the WhatsApp number or Telegram chat id, because it cannot answer without one. Those contact details are kept apart from the record, never shown on the desk, and deleted after 30 days. Anything that looks like a phone or meter number is taken out of a report before it is saved.

## Make it yours

Change [`docs/shared/config.js`](docs/shared/config.js): the name, the feeders, the places, the price and the phone number. Set `sample` to `false` when it is no longer a sample. This repository is public, so do not put a real company's names or records in it until that company agrees in writing.

## How the figures are worked out

- **Energy not supplied** is the load before the outage times the hours it lasted.
- **Sales** are that energy times the price. It is the most it could be, because some of it is bought later.
- **SAIFI, SAIDI and CAIDI** follow IEEE 1366. Trips of 5 minutes or less are listed but not counted. An outage counts on the day it began. Planned work is kept apart.

Every Excel report has the same sums as live formulas, so you can check them or change the price.

## What is tested, and what is not

Every change runs the tests in [`tests/`](tests) and goes online only if they pass. They then run again on the public address. They cover the full path from a report to the saved files, and they compare each PDF, Excel and CSV file with the screen, number by number.

Not yet run in a real account: Google Forms, Microsoft 365, AppSheet, ODK Central, WhatsApp and Netlify. The Google script, WhatsApp and the server are tested against stand-ins. The ODK forms passed ODK's own checker. The Microsoft 365 lists and AppSheet are written steps, not yet tested.

## Folders

| Folder | Holds |
|---|---|
| `docs/` | Everything on the website. `docs/live` is the desk, `docs/shared` the rules, `docs/downloads` the tools |
| `server/`, `netlify/`, `serve.mjs` | The server, its Netlify door, and its laptop door |
| `tests/` | The tests |

Built with [jsPDF](https://github.com/parallax/jsPDF) and [ExcelJS](https://github.com/exceljs/exceljs) (MIT), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), and the Inter, Caveat and Gelasio typefaces (SIL Open Font Licence). WhatsApp, Telegram, Google, Microsoft, AppSheet, ODK and Netlify belong to their owners. This project is not connected to them.
