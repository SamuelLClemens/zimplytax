# The old address: record and notice text, prepared (slice ZT-A4, 2026-12-14)

Status: PREPARED ONLY. Nothing was written to DNS or Cloudflare. The owner adds the record (owner decision 2026-12-14: "Yes, prepare it"; the write itself needs a fresh yes in the session that makes it).

Why: `zimplytax.zimpost.com` gives no answer (NXDOMAIN, measured 2026-12-08, 2026-12-12 and 2026-12-14). People who saved or installed under it cannot reach that save. A saved vault does not follow to another host (only the encrypted export file does), so the old name must answer first with a notice, and only later redirect.

## Facts read on 2026-12-14
- `zimpost.com` name servers: two Cloudflare name servers, so the record is added in the Cloudflare DNS page of the `zimpost.com` zone.
- `zimplytax.pages.dev` answers (two Cloudflare addresses): the Pages project is alive.

## Step 1: the DNS record (owner, in Cloudflare)
| Field | Value |
|---|---|
| Zone | `zimpost.com` |
| Type | CNAME |
| Name | `zimplytax` |
| Target | `zimplytax.pages.dev` |
| Proxy status | Proxied (orange cloud) |
| TTL | Auto |

## Step 2: the custom domain on the Pages project (owner, in Cloudflare)
Workers and Pages, project `zimplytax`, Custom domains, Set up a custom domain, `zimplytax.zimpost.com`. If it is already listed as inactive, remove it and add it again. Cloudflare then issues the certificate (a few minutes).

## Step 3: proof (Claude, after the owner says done)
- `dig +short zimplytax.zimpost.com` returns addresses; `curl -sI https://zimplytax.zimpost.com/` returns 200 with the same security headers as `https://zimplytax.com/`.
- The version line shown in the footer on both hosts matches `version` in `site/asset-manifest.json`.
- Update delivery to old installs is already proven locally for both hosts (`scripts/verify_update.py`, 206 checks).

## Step 4: the notice (next code slice, after step 3 is live)
The app on the old host shows this once at the top of the welcome and save screens, with the existing export button next to it. No automatic redirect until the notice has been live for a stated time (owner decides how long). Code: a hostname check in `site/js/app.js`, strings in `en.json` and `he.json`, a proof at both hosts in `verify_update.py`. Text (plain words; no legal wording):

English:
> ZimplyTax has a new address: zimplytax.com. Your saved answers do not move by themselves. To keep them: open "Open or save my answers", choose "Save a copy to my device", then open zimplytax.com and choose "Open my saved copy". This old address will stop working later.

Hebrew (machine draft, unreviewed, marked as a draft like the rest of the Hebrew text):
> לזימפליטקס יש כתובת חדשה: zimplytax.com. התשובות ששמרת לא עוברות לבד. כדי לשמור אותן: פתח את "פתח או שמור את התשובות שלי", בחר לשמור עותק במכשיר, ואז פתח את zimplytax.com ובחר לפתוח את העותק השמור. הכתובת הישנה תפסיק לעבוד בהמשך.

The exact button names must be copied from `en.json` when the code slice is built. Any legal wording on retention or consent goes to Omer Hanegbi or Omri Siri.
