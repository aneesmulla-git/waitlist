# Nirog Desk

A website and front-desk software for clinics, in Marathi, Hindi and English. One installation serves many clinics, and each has its own website, sign-ins and private records.

"Nirog Desk" is a working name. Change it in `config.js`.

## What's inside
| Screen | Address | Who uses it |
|---|---|---|
| Sales website | `/clinic/` | Clinics thinking of buying. Enquiries go to **My clinics** |
| Clinic website | `/clinic/?c=<clinic>` | Patients. Fees, doctors, timings, booking |
| Booking page | `/clinic/?c=<clinic>#b=<id>` | One patient. Status, place in the queue, cancel |
| Waiting-room screen | `/clinic/?c=<clinic>#display` | A TV at the clinic. Token numbers only, no names |
| Clinic screens | `/clinic/#admin` | Staff. Queue, patients, prescriptions, bills, fees, reports |
| My clinics | `/clinic/#platform` | You. Add clinics, plans, enquiries |

With no database connected, everything runs in **demo mode** with two sample clinics, and data stays in that browser.

## Go live
1. **Create a new Supabase project** just for clinics (region: Mumbai). Medical records should not share a project with another app.
2. Open **SQL Editor**, paste in `supabase.sql` and press **Run**.
3. In **Authentication → Sign In / Providers**, keep **Allow new users to sign up** and **Confirm email** both **on**. Staff set their own passwords, and confirming the email is what proves they are the person the clinic added. Never turn "Confirm email" off.
4. In **Authentication → URL Configuration**, set the Site URL to this page's address and add the same address with `#admin` to the redirect list.
5. In **Authentication → SMTP**, connect an email service. Supabase's built-in email only allows a few messages an hour.
6. Copy the **Project URL** and the **anon public** key into `config.js`, with `publicBaseUrl` and your `salesWhatsApp` number. Never use the `service_role` key.
7. Make yourself the seller: add your user under **Authentication → Users**, then run the two lines at the end of `supabase.sql`.

Before real patient data goes in, turn on daily backups (a paid Supabase plan) and agree with each clinic, in writing, who is responsible for the data.

## Add a clinic
Sign in, open **My clinics** and press **Add clinic**. The owner opens `#admin`, chooses **First time here** and sets a password. They can then add fees, doctors, timings, colour and staff themselves.

Turning a clinic off hides its website. Its staff can still open their records.

## Who can see what
- A clinic can only reach its own rows. The database enforces this, not just the screens.
- Reception can't read medical notes or change fees.
- Clinics can't change their own plan, expiry date or web address.
- Bills are never deleted. A wrong bill is cancelled and stays on record.

## Changing prices and plans on the sales website
Edit `PLANS` in `js/sales.js`. An empty price shows "Ask for a quote".

## Good to know
- WhatsApp messages open already written, and a person taps send. Sending them automatically needs Meta's WhatsApp Business service.
- The Readiness page is a guide, not legal advice. Its note about the Clinical Establishments Bill was written on 26 December 2026. Update it in `js/admin.js` and `js/sales.js` when the start date is announced.
- Have a Marathi and a Hindi speaker read the patient pages before you sell. The words are in `js/i18n.js` and `js/data.js`.

Fonts: Anek and Tiro Devanagari (Open Font License, in `fonts/`). Libraries: supabase-js and qrcode-generator (MIT).
