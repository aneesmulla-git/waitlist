# Waitlist

A walk-in waitlist and live queue tracker for restaurants. Guests get a link that shows how many tables are ahead of them, an estimated wait, and a "your table is ready" alert. One deployment serves many restaurants, and each has its own staff login, branding, queue and check-in QR.

## Screens
| Screen | Address | Who uses it |
|---|---|---|
| Host stand | `/#host` (or just `/`) | Restaurant staff. Add parties, send the tracking link on WhatsApp, mark a table ready, seat a party or mark a no-show, see today's stats and settings |
| Guest tracker | `/#t=<ticket-id>` | The guest, opened from the WhatsApp link |
| Self check-in | `/#join=<restaurant-slug>` | Guests scanning the QR code at the entrance |

With no database connected, the page runs in **demo mode**: one sample restaurant, and data saved only in that browser.

## Files
- `index.html`: the whole app, a single page with no build step.
- `supabase.sql`: the database setup, with rules that keep each restaurant's data private.

## One-time setup
1. **Supabase:** go to supabase.com, create a new project (region: Mumbai), open the **SQL Editor**, paste in `supabase.sql`, and click **Run**.
2. Go to **Authentication → Sign In / Providers** and turn **off** "Allow new users to sign up". Only you create restaurant logins.
3. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key. Put them in the `CONFIG` block at the top of `index.html`, along with `publicBaseUrl` (the site address below). The anon key is meant to be public. Never put the `service_role` key in the page.
4. **Hosting on GitHub Pages:** in the repo, go to **Settings → Pages**, set Source to "Deploy from a branch", choose Branch `main` and folder `/ (root)`, and click Save. The site appears at `https://<username>.github.io/waitlist/`.

## Adding a restaurant (about 2 minutes)
1. In Supabase, go to **Authentication → Users → Add user**, enter the restaurant's host email and a password, and tick **Auto Confirm**.
2. In the **SQL Editor**, run this with the values changed:
   ```sql
   with r as (
     insert into public.restaurants (slug, name, short_name, brand_color, phone)
     values ('usha-dining', 'Usha Dining', 'U', '#6E1B26', '+919876543210')
     returning id
   )
   insert into public.staff (user_id, restaurant_id)
   select u.id, r.id from auth.users u, r where u.email = 'host@ushadining.com';
   ```
   The `slug` becomes part of the restaurant's web address, so use lowercase letters, numbers and hyphens only.
3. Give the restaurant:
   - **Host screen:** `https://<site>/#host`, plus their email and password.
   - **QR code** for the entrance, pointing to `https://<site>/#join=usha-dining`.

Restaurants can change their own name, logo letter, brand colour, phone, minutes per table turn, and the self check-in switch under ⚙︎ Settings. They can't change their slug.

To pause a restaurant (for example, if they stop paying), run:
`update public.restaurants set active = false where slug = 'usha-dining';`
This turns off their QR check-in.

## How the WhatsApp messages work
The **Send link** and **Table ready** buttons open WhatsApp on the host's device with the message already written, and the host taps send. There's no API and no cost per message.

## Roadmap ideas
- Automatic WhatsApp or SMS messages, through Interakt, AiSensy or Gupshup (WhatsApp Business API), or MSG91 (SMS, which needs DLT registration).
- Separate queues by table size (2-tops versus 6-tops).
- A super-admin screen for adding restaurants without SQL.
- Reservations, a table map, and analytics across days.

## Clinic websites
A separate demo website for clinics lives in [`clinic/`](clinic/README.md).
