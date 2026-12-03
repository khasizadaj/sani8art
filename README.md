# Sani Art

Portfolio for an artist: framed pictures in a strict grid, WhatsApp links for buying, a commission
form, and a password-protected area for managing the pictures. Built with TanStack Start.

```sh
pnpm install
cp .env.example .env   # then fill it in
pnpm dev               # development
pnpm build && pnpm start
pnpm typecheck && pnpm test
```

## Everyday changes

| What | Where |
| --- | --- |
| Pictures, details, order, colours per picture | `/admin` in the browser |
| WhatsApp number, admin password | `.env` (see `.env.example`) |
| Artist name and tagline | `src/lib/site.ts` |
| Theme colours, default cell colours | top of `src/styles.css` |
| One colour for all pictures (override) | Works page, while signed in |
| Preset background and border colours | `src/lib/cell-style.ts` |

The gallery shows sample pictures until the first change is saved in `/admin`. That change stores the
samples as ordinary pictures, which can then be edited or deleted.

**Hide** in the `/admin` list takes a picture off the site until you choose **Show**.

Deleted pictures go to `/admin/trash`, hidden from visitors, and can be restored for 30 days
(`TRASH_DAYS` in `src/lib/work.ts`). A scheduled task (`trash:purge` in `vite.config.ts`) then deletes
them and their image files; it runs nightly at 03:00 UTC on Vercel, or server time elsewhere.

## Cell colours

`src/lib/cell-style.ts` has `cellBackground(color)`, `cellBorder(color)` and
`cellStyle({ background, border })`. Each takes a preset name or a hex value. Caption text switches
between dark and light to stay readable.

```tsx
<WorkGrid works={works} whatsapp={number} cellStyle={cellStyle({ background: 'ash', border: 'red' })} />
```

## How it fits together

- `src/routes`: file-based routes. Search params are validated with Zod.
- `src/functions`: typed server functions, the only way from the browser to the server. Each admin
  write checks the login itself.
- `src/server/*.server.ts`: storage, session and env. The build fails if browser code imports these.

| Route | Rendering |
| --- | --- |
| `/`, `/about`, `/commission`, `/login` | Full SSR |
| `/works/$slug` | Full SSR; related works stream in after the picture |
| `/admin/*` | `data-only`: login check and data on the server, editor in the browser |

## Deploying

The default build is a Node server. Set `NITRO_PRESET` (for example `vercel`) to target another host;
application code stays the same.

**Vercel:** builds there store pictures in a private Vercel Blob store connected to the project. Set
`ADMIN_PASSWORD`, `SESSION_SECRET` and `WHATSAPP_NUMBER` in the project's environment variables, then
redeploy. Deploy with `vercel --prod`.

**A server of your own:** pictures are stored in `.data/saniart`, relative to where the server starts.
Keep that folder on a persistent disk and back it up.

The admin login needs HTTPS in production (localhost is fine in Chrome).
