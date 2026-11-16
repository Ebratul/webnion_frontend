# Webnion Frontend

The marketing website and admin panel for **[Webnion](https://webnion.com)**, a web design and development agency
working from Dhaka and Rome. Built with Next.js, React, TypeScript and Tailwind CSS, in English and Bangla, with light
and dark themes.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel)

## The Webnion Platform

| Repository | Role |
| --- | --- |
| **webnionfrontend** (this one) | Public website and admin panel, Next.js on Vercel |
| [webnionbackend](https://github.com/webnion/webnionbackend) | REST API, Express + Prisma + MySQL |
| [webnion_rag_agent](https://github.com/webnion/webnion_rag_agent) | AI service: chat assistant, blog writer, search index (FastAPI, LangGraph, Pinecone) |

```mermaid
flowchart LR
  Visitor((Visitor)) --> Site[Next.js website]
  Admin((Admin)) --> Panel[Admin panel]
  Site -- ISR, 60s --> API[Express API]
  Panel -- token in httpOnly cookie --> API
  API --> DB[(MySQL)]
  API --> Storage[Cloudinary / Vercel Blob]
  API -- signed requests --> Agent[AI service]
  Agent --> LLM[AI providers]
  Agent --> Index[(Pinecone)]
```

## Features

**Public website**

- Bilingual: every page in English (`/en`) and Bangla (`/bn`), with Bangla digits, prices in Taka on request, and fonts
  chosen for Bengali script.
- Light and dark themes, set before the first paint so pages never flash.
- Homepage built from sections the owner can reorder or hide: hero, client logos, problems, services, insights, featured
  projects, outcome cards, customer reviews, delivery stories, process, pricing, technologies, FAQs, blog and a final inquiry
  panel.
- Listing pages for Services, Portfolio (filtered by E-commerce, Business, School and Landing Page), Products, Pricing,
  Case Studies and Insights (both filtered by category), Reviews and Team. Each has a detail page where it applies.
- Custom pages written in the admin panel, such as Privacy Policy and Terms and Conditions, at `/en/<address>`.
- Reviews page: video reviews that play in place, then screenshots of client messages with a full-screen viewer (arrows,
  keyboard and swipe).
- Lists load in rows of twelve with a See More link, and each row rises in as it scrolls into view.
- Project inquiry form in a dialog, with clear messages in both languages for spam-rule refusals.
- AI chat assistant that answers from the site's own content and can draft an inquiry for the visitor to send.
- SEO: canonical and alternate-language links, Open Graph, a sitemap, `robots.txt` and BlogPosting structured data.
- Accessibility: keyboard support throughout, visible focus, screen reader labels, and all motion turned off under
  `prefers-reduced-motion`.

**Admin panel (`/admin`)**

- Records: projects, customer reviews, case studies, blog posts, products, services, technologies, pricing plans, FAQs,
  team, client logos, outcome cards, delivery stories, hero backgrounds, inquiries and users. Each list can be reordered,
  and any record can be hidden without deleting it.
- Website: custom pages, homepage sections, brand (name, logos, colour), menu and footer, pricing page, every piece of
  website text in both languages, and contact details.
- Leads: inquiries with a "new" counter and a spam filter (blocked emails, domains and words, a wait between messages,
  link limits, throwaway inboxes, copied messages).
- Settings: email server (SMTP) and media storage (Cloudinary), AI settings, AI usage and an activity log.
- AI Studio: outline, write, illustrate and translate blog posts.
- Search everything with **Ctrl K** (⌘ K on Mac): screens, records, "New …" actions and any sentence on the site.

## Getting Started

Requires Node.js 22 or newer and the [backend](https://github.com/webnion/webnionbackend) running locally.

```bash
npm install
cp .env.example .env.local
npm run dev              # http://localhost:3000
```

The admin panel is at http://localhost:3000/admin. Sign in with the admin account created by the backend's seed.

### Environment

| Variable | Purpose |
| --- | --- |
| `API_URL` | API address the server uses to fetch content, such as `http://localhost:5000/api/v1` |
| `NEXT_PUBLIC_API_URL` | API address the browser uses for the inquiry form and the chat |
| `NEXT_PUBLIC_SITE_URL` | Public address of the site, for canonical links and the sitemap |

`.env` and `.env.*` files are ignored by git. Only `.env.example` is committed.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server with fast refresh |
| `npm run build` | Production build. The API must be reachable |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check, including the Bangla dictionary against the English one |

## Project Structure

```
src/
  app/
    [locale]/          Public pages in English and Bangla
    admin/             Admin panel, with its own layout
    api/admin/         Sign-in, sign-out, admin search and a proxy that adds the session token to API calls
    sitemap.ts, robots.ts
  components/
    sections/          One file per homepage section
    reviews/           Reviews page
    admin/             Admin screens and form fields
    chat/              Chat assistant
    layout/, ui/       Header, footer and shared building blocks
  i18n/                English and Bangla dictionaries
  lib/                 API client, settings, navigation, formatting and admin configuration
DESIGN.md              Design system: colours, type, spacing, motion and component rules
```

## How Content Works

- Text, menus, brand, contact details and homepage layout come from the API's site settings, merged over the built-in
  dictionaries in `src/i18n`. Anything never edited falls back to the built-in copy.
- Lists come from the API with Incremental Static Regeneration every 60 seconds. Saving in the admin panel refreshes the
  public pages at once.
- If the API is unreachable, Next.js keeps serving the last good version of each page.
- Uploaded images are always stored by the API, so `next/image` only ever loads approved hosts.

## Deployment

**Hostinger VPS**: the whole platform (website, API, AI service and MySQL) runs on one server with Nginx, PM2 and HTTPS.
Follow [the backend's deploy guide](https://github.com/webnion/webnionbackend/tree/main/deploy/hostinger). The website runs
with `next start` on `127.0.0.1:3000`, and its settings live in `.env.production.local`.

**Vercel**:

```bash
vercel deploy --prod
```

Set `API_URL`, `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` in the Vercel project. The API must be running during the
build, and its `CORS_ORIGINS` must include this site's address. Changing a `NEXT_PUBLIC_` value needs a new deploy.

## Contributing

- Read [DESIGN.md](DESIGN.md) before changing any UI.
- Run `npm run typecheck` before every push.
- Keep all visitor-facing copy in `src/i18n/en.ts` and `src/i18n/bn.ts`.
- Commit messages have a short summary line and a body explaining what changed and why.

## License

Proprietary. © Webnion. All rights reserved.
