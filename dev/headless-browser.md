# Headless browser

A headless browser is ordinary Chrome without a window. A script opens pages, clicks, types and takes
screenshots. It uses a temporary profile, so it never touches your own tabs, logins or extensions.

Use it to check a layout at exact phone widths, or to try a flow such as hide, trash and restore.

## Take screenshots

You need Google Chrome and Node 22 or newer. Start the site with `pnpm dev`, then in another terminal:

```sh
# Home page at 1400, 1020, 390 and 320px
node dev/headless.mjs

# Chosen pages and widths
node dev/headless.mjs / /about /commission 1280 390

# Admin pages: signs in with ADMIN_PASSWORD from .env
node --env-file=.env dev/headless.mjs /admin /admin/trash 1400 390
```

Screenshots go to `dev/screenshots/`, which git ignores. They show the top 900px of the page. Each line
says whether the page fits or is too wide. The command exits with an error if a page is too wide, throws
a JavaScript error or does not load.

| Setting | Default | Example |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:3000` | `BASE_URL=http://localhost:3001 node dev/headless.mjs` |
| `CHROME` | Chrome's usual place on a Mac | `CHROME=/usr/bin/google-chrome node dev/headless.mjs` |

The script only signs in and looks. It does not change any pictures.

## Test changes without touching your pictures

Clicking Hide or Move to trash changes real data in `.data`. To test those, run a copy of the project with
its own data and password (macOS commands, from the project folder):

```sh
COPY=$(mktemp -d)
rsync -a --exclude node_modules --exclude .data --exclude '.env*' --exclude .git \
  --exclude .output --exclude .vercel ./ "$COPY/"
cp -Rc node_modules "$COPY/"
printf 'ADMIN_PASSWORD=local-test-password\nSESSION_SECRET=%s\n' "$(openssl rand -hex 32)" > "$COPY/.env"
(cd "$COPY" && npx vite dev --port 3100 --strictPort)
```

In another terminal, from the project folder:

```sh
BASE_URL=http://localhost:3100 ADMIN_PASSWORD=local-test-password node dev/headless.mjs /admin
```

Stop the copy with Ctrl+C, then delete it with `rm -rf "$COPY"` in the first terminal.

## Add your own steps

`headless.mjs` has three helpers: `open(path)` loads a page, `run(code)` runs JavaScript in it, and
`until(check, name)` waits for something. For example, to hide the first picture, add this after the login:

```js
await open('/admin')
await run(`document.querySelector('.admin-actions button').click()`)
await until(() => run(`!!document.querySelector('[data-hidden]')`), 'the picture to be hidden')
```

- Wait for a result with `until` instead of guessing a delay.
- Reload after changing the width. `open` does this; resizing a loaded page can give wrong measurements.
- To fill in a React field, focus it and use `send('Input.insertText', { text })`. Setting `.value` directly
  does not update the form.

The script talks to Chrome through the [DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/).
For a larger test suite, [Playwright](https://playwright.dev) is easier to maintain.
