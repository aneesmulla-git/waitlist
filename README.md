# Usha Dining waitlist: go-live guide

These are the steps to take the demo live so real guests can track their place in the queue from their phones. It takes about 20 minutes, and every service used here is free at this size.

## What's in the folder
- `index.html`: the whole app, a single page with three screens:
  - **Host stand** (`/#host`, or just the page address): add parties, send the tracking link on WhatsApp, mark a table ready, seat a party or mark a no-show, and see today's stats.
  - **Guest tracker** (`/#t=<ticket-id>`): shows tables ahead, the estimated wait, and a "Your table is ready" alert. The guest can also leave the queue here.
  - **Self check-in** (`/#join`): guests scan a QR code at the entrance and add themselves.
- `supabase.sql`: the database setup.

## 1. Create the database (Supabase)
1. Sign up at supabase.com and create a new project. Pick the **Mumbai (ap-south-1)** region.
2. Open **SQL Editor**, paste in all of `supabase.sql`, and click **Run**.
3. Go to **Authentication → Users → Add user** and create the host login (for example host@ushadining.com, with a strong password). Tick "Auto confirm".
4. Back in the SQL Editor, give that login staff access:
   ```sql
   insert into public.staff (user_id)
   select id from auth.users where email = 'host@ushadining.com';
   ```
5. Go to **Authentication → Sign In / Providers** and turn **off** "Allow new users to sign up".
6. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key.

## 2. Configure the page
Open `index.html` and fill in the `CONFIG` block near the top of the script:
```js
restaurantPhone: "+919876543210",
supabaseUrl: "https://xxxx.supabase.co",
supabaseAnonKey: "eyJ...",
publicBaseUrl: "https://wait.ushadining.com/"
```
The anon key is meant to be public, so it's safe to put in the page. Security comes from the database rules: guests can only read their own ticket, and they never see anyone's phone number.

## 3. Host it
- **Netlify Drop** (app.netlify.com/drop): drag the folder in and you get a URL in about 30 seconds.
- You can point a subdomain such as `wait.ushadining.com` at it in Netlify → Domain settings.
- Put that address in `publicBaseUrl` and re-upload the folder.

## 4. At the restaurant
- Open `https://<your-site>/#host` on the host stand's tablet or phone and sign in. It stays signed in.
- Use WhatsApp (or WhatsApp Business) on the **same device**. The "Send link" and "Table ready" buttons open a chat with the message already written, so the host just taps send.
- For the entrance QR code, make a code from `https://<your-site>/#join` and print it on a standee. You can switch self check-in on or off in ⚙︎ Settings.
- In Settings, set **minutes per table turn** for your floor. The guest's estimate is (tables ahead + 1) × that number, shown as a range.

## Upgrades for later
- **Automatic SMS/WhatsApp messages** (so the host doesn't have to tap send) need the WhatsApp Business API through Interakt, AiSensy or Gupshup, or DLT-registered SMS through MSG91. That's about ₹0.15–0.80 per message, plus a small server function.
- **Separate queues by table size** (2-tops versus 6-tops), so a couple isn't stuck behind a party of 8.
- **Floor and table map**, plus reservations alongside walk-ins.
