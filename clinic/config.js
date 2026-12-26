/* ============================================================
   SETTINGS
   Leave supabaseUrl and supabaseAnonKey blank to run as a DEMO:
   two sample clinics, with data kept only in this browser.
   Each clinic's own name, colour, fees and doctors are edited
   in its admin panel, not here.
   ============================================================ */
window.CONFIG = {
  madeBy: "Zelex",         // shown as "Website by Zelex" at the foot of each clinic's site. Blank = hidden
  madeByLink: "",          // your website or WhatsApp link, e.g. "https://wa.me/919876543210"
  supabaseUrl: "",
  supabaseAnonKey: "",     // the "anon public" key. Never put the service_role key here
  publicBaseUrl: "",       // e.g. "https://aneesmulla-git.github.io/waitlist/clinic/". Blank = this page's address
  homeClinic: ""           // which clinic opens when the address names none. Blank = staff sign-in once live
};
