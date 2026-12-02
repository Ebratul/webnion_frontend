# Webnion Frontend

The Webnion marketing site: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4. Bilingual (`/en`, `/bn`) with light
and dark themes. **Read `DESIGN.md` before changing any UI.**

## Commands

```bash
npm run dev         # Site on :3000. The API must be running on :5000 for database content
npm run build && npm start
npm run typecheck
```

## Layout

```
src/app/[locale]        Root layout (fonts, <html lang>, theme script), page, error and 404 pages
src/app/[locale]/services/[slug], project/[slug], case-studies/[slug]   Detail pages, fetched by slug from the API
src/app/[locale]/contact  Contact page, with the longer project form
src/app/[locale]/team     Team page, with a card for each member from the homepage data
src/app/[locale]/reviews  Reviews page: Customer Reviews from the homepage data, videos first (`VideoReviews`), then message
                        screenshots (`ImageReviews`, a viewer with arrows, arrow keys and swipe), client name and company under each
src/app/[locale]/service, project, products, case-studies   Listing pages. Filters live in the address, so results can be shared.
                        Portfolio, Case Studies and Blog show 12 cards and a plain-text See More that adds 12 (`ShowMoreGrid`). Each
                        row rises in as it scrolls into view (`.show-more-grid` in globals.css); cards added while on screen rise row by
                        row on a timer (`data-enter`). Their pictures use `CardCover`, which never crops.
                        Portfolio filters by kind (E-commerce, Business, School, Landing Page), read from each project's
                        Category words in `lib/projectTypes.ts`, so there is no separate field. Case Studies filter by their categories.
                        Both use `FilterChips`: one sideways-scrolling row on phones on the 20px gutter, wrapped and centred from 640px
src/app/[locale]/[page]    Custom pages from Website → Pages (Privacy Policy, Terms…), at /<locale>/<slug>. Pages marked for the
                        footer are linked in its bottom line; the Contact & Links privacy link shows until a privacy page exists.
                        Pages marked for the header menu follow the menu's own links (`PageShell`, skipping one already there).
                        Each page is written in বাংলা, English or both (its Language field, `languageField` in lib/admin/resources.ts:
                        the form shows and requires only that language's boxes). A page in one language is fixed to it, like
                        `bn-only` / `en-only` under Languages (`withCustomPages`); a page in both needs both and has the button.
                        Past nine links the header keeps the menu button up to 1536px so the links never reach the buttons
src/app/admin           Admin panel with its own root layout. Screens are built from lib/admin/resources.ts
src/app/api/admin       Login, logout and a proxy that adds the token from an httpOnly cookie to API calls
src/proxy.ts            Applies Website → Languages (cached 30 seconds): every page with a set language opens in it; the language
                        button switches only the page it was pressed on; crawlers read both languages of pages with the button.
                        / goes to the homepage's language, or with Auto the last choice, then Accept-Language. Gates /admin
src/i18n                Dictionaries. bn.ts is typed against en.ts, so missing keys fail typecheck
src/components/layout   Header, Footer, ThemeToggle, LanguageSwitch, WhatsAppButton
src/components/sections One file per homepage section, plus client parts (carousel, tabs, form)
src/components/ui       Shared buttons, headings and icons
src/lib                 API client, types, formatters and contact details
```

## Conventions

- Components are server components unless they need state. Interactive pieces are small separate client files.
- Admin search (`AdminSearch`, Ctrl K / ⌘ K or "/"): screens and Website Text sections from `lib/admin/screens.ts` and
  `textGroups.ts`, "New …" actions, every record and the site's own words, fetched once a minute from `/api/admin/search`.
  A new admin screen goes in `ADMIN_SCREENS` with search keywords, so the sidebar and the search both show it.
- Admin screens are English only, so their copy lives in `lib/admin/resources.ts` and the admin components, not the dictionaries.
- Admin images are upload-only: `next/image` rejects unknown hosts, so a pasted link would break the public page.
- Static copy comes from dictionaries, merged with admin edits by `getSiteDictionary` in `lib/siteSettings.ts`. Server code uses that one; `getDictionary` is for client error pages and the admin text screen. Contact details come from `getContact`, the name, logos and colour from `getBrand`, hidden homepage sections from `getHiddenSections` (keys in `lib/homeSections.ts`). Menus, footer links, social links and offices come from `getNavigation` (`lib/navigation.ts`); store links without the language (`/contact`, `#pricing`) and resolve them with `resolveHref`. A page added later goes in `NEW_PAGES`: `withNewPages` puts its link into a saved header menu once and records it in `offered`, so an admin who removes it keeps it removed. Site options (WhatsApp button, budgets) come from `getOptions`.
- List content comes from `GET /home` in `lib/api.ts`, with ISR every 60 seconds.
- `zoom` on `.site-zoom` shows the public site at 110% from 768px up. Divide screen-based sizes by `--page-zoom`, and convert `offsetWidth` when comparing it with pointer positions.
- Links to homepage sections use `sectionHref`, so they also work from detail pages. Pages use `PageShell` for the header and footer.
- `lib/api.ts` throws at runtime so Next.js keeps the last good page when the API is down; it returns empty data only
  during a build.
- `<html data-scroll-behavior="smooth">` lets Next.js turn smooth scrolling off while it opens a page, so a menu link lands at
  the top at once instead of gliding there. Keep it while `html` has `scroll-behavior: smooth`.
- The theme is set on `<html data-theme>` by an inline script before paint. Changing locale remounts `<html>`, so
  `ThemeToggle` restores it in a layout effect.
- Insights (the blog): `/[locale]/insights` (category chips, the busiest first, `?category=` in the address, `FilterChips`) and `/[locale]/insights/[slug]` with
  BlogPosting JSON-LD, from `getBlogPosts` and `getBlogPost`. `/blog` addresses redirect there (`next.config.mjs`), and saved
  menus holding `/blog` are shown and saved as `/insights`, and a link still named "Blog" / "ব্লগ" as "Insights" / "ইনসাইটস"
  (`currentPath` and `RENAMED` in `lib/navigation.ts`); names the admin chose are kept. Posts have one category
  `{ en, bn }`, set in `BlogPostForm` and AI Studio and shown on the article. The homepage section (key `blog`) shows the three newest posts.
- Chat assistant (`components/chat`): `PageShell` shows `ChatWidget` when `getAiPublicConfig` says so. It calls the API's
  `/ai/chat` directly and reads Server-Sent Events. Answers are rendered by `ChatMarkdown` as React elements, never HTML,
  with links kept only for site paths and https. An inquiry the assistant proposes is shown in `InquiryCard` and sent
  only when the visitor presses Send. The admin panel has its own chat through `/api/admin/ai/chat/admin`.
- Inquiries: the contact form and chat show the API's spam-rule refusals (`code` such as `INQUIRY_COOLDOWN`) in the visitor's
  language through `lib/inquiryErrors.ts`. Admins edit the rules under Leads → Spam Filter and can block a sender from an inquiry.
- Blog posts are edited in `BlogPostForm` (writing column, publishing card, a sticky "Ready to publish" checklist, search preview),
  not the generic `ResourceForm`. It still uses the blog-posts entry in `lib/admin/resources.ts` for loading and saving.
- Admin AI screens: AI Settings (`AiSettingsForm`, keys are typed but never shown back), AI Studio (`AiStudio`: outline,
  draft, pictures, Bangla), Auto Posting (`AutoPosting`, `/admin/auto-posting`: the schedule switch, hours apart, length and
  pictures, Post now, then the topic list to add to, tick, edit, order, delete and retry; it refreshes itself while a post is being
  written), AI Usage, and the Blog resource. A post's category is chosen with `CategoryPicker` (the categories in use, or a
  new one with its English and Bangla names) in `BlogPostForm`, AI Studio and Auto Posting. `RemakePictures.tsx` makes a post's pictures
  again (plan, then one request per picture): a button under the cover in `BlogPostForm`, and `MissingPictures` above the
  Insights list for every post whose picture files are gone. The admin proxy allows `ai` and `blog-posts` and has a
  five-minute limit for AI Studio. AI Settings sends the built-in site text (`lib/admin/siteTextDocuments.ts`) to the API
  so the assistant can answer from it.
- Email & Storage (`/admin/email-storage`, admins only, `EmailStorageForm`): the SMTP server and Cloudinary, saved through
  the API's `/integrations` after it checks them. Passwords are typed but never shown back. Contact & Links links here when
  no email server is set up.
- Rich text: every piece of text shown on the public site goes through `components/ui/RichText.tsx`, so text from Website Text
  and from records can use `<br>`/Enter, `<b>`, `<i>`, `<u>`, `<small>` and `<span style="color:#hex">`. It is turned into React
  elements, never inserted as HTML; any other tag is shown as typed. Write `<RichText text={…} />` for text in JSX,
  `LineText` (word-by-word reveal) already understands it, and use `plainText()` wherever formatting cannot show: HTML
  attributes (`alt`, `aria-label`, `title`, `placeholder`), `generateMetadata` and JSON-LD. Website Text shows one formatting
  note and a live preview under any field that uses a tag; `PLAIN_TEXT` in `lib/admin/textGroups.ts` marks the fields that
  only ever feed those plain places. Record forms show the same preview (`FormatPreview` in `components/admin/fields.tsx`).
- Saved menus are updated once by `withSavedUpdates` in `lib/navigation.ts` (new pages, and a one-time reset of the footer's
  Company column to its four links), each change noted in `offered` so later edits in Menu & Footer are kept.
- Page languages (`lib/pageLanguages.ts`, admin screen Website → Languages): each page shows or hides the header's language
  button. With it, the page opens in `bn` / `en`, or `both` (Auto: the address as it is, the browser language for `/`). Without
  it, `bn-only` / `en-only`: the page exists in that language only, for everyone. `readSetting` / `writeSetting` convert between
  the stored value and `{ button, locale }`. A list page and its detail pages share one setting (`LANGUAGE_PAGES`); custom pages
  are `page:<slug>`. The language button switches only the page it is on: it sets the `page-locale` cookie with that page's
  address as both value and path, and the proxy lets that address through; every other page still opens in its own
  language, and Auto pages stay in the language of their address. It also keeps `locale` (the last choice, for `/` on Auto)
  and does a full page load, so an address prefetched before the cookie cannot lead back.
  `pageAlternates` (every `generateMetadata`) and the sitemap list the page's languages (`localesForPath`), with `x-default`
  set to its language. A new public page needs an entry in `LANGUAGE_PAGES`.
- Registration numbers (Contact & Links → Business Details): the trade license (`contact.tradeLicense`) and the Digital
  Business ID (`contact.dbid`) show together in a "Registered business" card in the footer's brand column; an empty one is
  left out, and the card hides when both are empty.
- The inquiry form lives in a dialog (`InquiryDialog`). Links that preselect a service use `ServiceLink`, which opens it.

## Git

Commit with the configured `Ebratul` identity. **Never add `Co-Authored-By` trailers or "Generated with" footers**: the
owner does not want Claude listed as a contributor. Write a summary line and a body explaining what and why.
