# Deezcord

A website for the Deezcord friend group, at `deezcord.online`.

## Friend sites

Each friend hosts their own site from their own repo. This repo only lists the subdomains.

| Subdomain | Address | TXT value | Source |
| --- | --- | --- | --- |
| `aguynamedkent7.deezcord.online` | `aguynamedkent7.github.io` | | [aguynamedkent7.github.io](https://github.com/Aguynamedkent7/aguynamedkent7.github.io) |
| `hyusecs.deezcord.online` | `hyusecs.github.io` | `913941015132b989611c56a3f61af3` | [hyusecs.github.io](https://github.com/HyuseCS/hyusecs.github.io) |
| `adifrandev.deezcord.online` | `138c3aabe4331bee.vercel-dns-017.com` | | [francisadrian.dev](https://francisadrian.dev) |
| `kentchavo.deezcord.online` | `b13fe46a555056b6.vercel-dns-017.com` | `vc-domain-verify=kentchavo.deezcord.online,42ce50621a75b4abc546` | [kentchavo.is-a.dev](https://kentchavo.is-a.dev) |

### Get your own subdomain

In these steps, replace `<name>` with your subdomain and `<username>` with your GitHub username. An AI agent can help you: `AGENTS.md` tells it what to do.

#### GitHub Pages

1. Publish your site with [GitHub Pages](https://docs.github.com/en/pages/quickstart) and make sure that it opens.
2. Click your profile picture, then **Settings** > **Pages** > **Add a domain**. Enter `<name>.deezcord.online`. GitHub shows a TXT record. Do not click **Verify** yet.
3. Open a PR here that adds your row to the table. The address is your `github.io` address. The TXT value is the code that GitHub shows. It is not secret.
4. Wait until a domain admin merges the PR. Your DNS records are then added automatically.
5. Go back to the page from step 2 and click **Verify**. If you left the page, click the three dots next to the domain, then **Continue verifying**.
6. In your site's repo, go to **Settings** > **Pages** > **Custom domain**. Enter `<name>.deezcord.online` and click **Save**.
7. Select **Enforce HTTPS**. This option can take up to 24 hours to appear.

Good to know:

- After step 6, your old `github.io` address redirects to your subdomain, so old links still work.
- If you publish from a branch, step 6 adds a `CNAME` file to your repo. Keep it, or the domain stops working.
- Your site is served from `/`, not from `/<repo>`. If your site uses a base path, remove it.
- Before you delete your site or turn off GitHub Pages, ask a domain admin to remove your DNS records. If you do not, someone else could take over the subdomain.

#### Vercel

1. In your Vercel project, go to **Settings** > **Domains** > **Add Existing**. Enter `<name>.deezcord.online`. Vercel shows a CNAME record, and sometimes a TXT record.
2. Open a PR here that adds your row to the table. The address is the CNAME value, for example `d1d4fc829fe7bc7c.vercel-dns-017.com`. If Vercel shows a TXT record, put its value in the TXT column. If not, leave the column empty.
3. Wait until a domain admin merges the PR. Your DNS records are then added automatically, and Vercel finds them and turns on HTTPS.

Before you remove the domain from your Vercel project, ask a domain admin to remove your DNS records.

#### You already have your own domain

You can keep your own domain, for example `<you>.dev`, and your host. Your subdomain becomes a second address for the same site. Do not change the DNS records of your own domain.

- **Vercel:** Follow the Vercel steps above in the project that has your own domain. Keep your own domain in the list, and do not set a redirect. Both addresses then open your site.
- **GitHub Pages:** A site can have only one custom domain, so the GitHub Pages steps would replace your own domain. To keep both, leave GitHub Pages as it is, import the same repo into Vercel, and follow the Vercel steps there.
- **Other hosts:** The DNS workflow accepts only GitHub Pages and Vercel addresses. Ask a domain admin before you open a PR.

If your site has a canonical URL, keep your own domain in it. Search engines then know which address is the main one.

## The landing page

`deezcord.online` shows one long jeepney. Each row in the table above is one window. When a PR with a new row is merged, the new friend gets a window, a seat inside and a gate on the road, in chalk on red primer. No other change is necessary.

The link in each window goes to the subdomain when it opens. Until then, it goes to the address or the source in the table. The page is built again each day, so the link changes without a commit.

### Paint your window

All your files are in `site/friends/`. The build adds them to the page only when your row is in the table.

1. Copy `_new.html` to `<name>.html` and change it. `$url` and `$host` become your link. Write `$$` for a dollar sign.
2. Put your styles in `<name>.css`. Start each rule with `#<name>`. The page must look complete with only this file.
3. If you want your own sky and street, show `#<name> .world`. Give a background to each part: `.sky`, `.sun`, `.road`, `.lane`, `.hump`, `.letter` and `.walker`. Give `.far` and `.near` a picture with `--art: url(...)`. `node art/draw.mjs` draws the pictures of the other friends from one street in `art/street.mjs`, so your street can have the same houses. HTML above a line `<!-- body -->` also goes into your street.
4. If you want your own motion, put it in `<name>.js`. Return `loops` that play while your window is on the screen, and `act`, a timeline that plays with the scroll when the jeep stops at your window. `reach` (0 to 1) is how far `act` plays when the coin comes to you. The other friends' files show how.
5. If you want your own part inside the jeep, give a picture to `.part.<name> .hull`, to `.part.<name> .windows`, to `.who.<name> > i`, your passenger, and to `.page.<name>`, your gate in the street in front of the driver. `art/inside.mjs` and `page` in `art/street.mjs` have the outlines. Until you do this, your part and your gate are chalk and your seat is empty.

To see the page on your computer:

```sh
python3 .github/scripts/build_site.py
python3 -m http.server -d _site
```

### For domain admins

When you merge a PR that changes the README, the **Add DNS records** workflow adds the missing records in Cloudflare. If a run fails, open it in **Actions** to see why.

The workflow never changes or deletes a record. When a friend leaves, delete their row here and their records in Cloudflare.

The workflow uses the `CLOUDFLARE_API_TOKEN` secret in the `cloudflare` environment. The token needs only the **Zone** > **DNS** > **Edit** permission, for `deezcord.online` only.

Do not verify `deezcord.online` for the organization in GitHub Pages. If you do, only repos in the organization can use its subdomains, and friend sites cannot.

The **Deploy the landing page** workflow publishes the page with GitHub Pages. It needs this setup one time:

1. In this repo, go to **Settings** > **Pages** and set **Source** to **GitHub Actions**.
2. In Cloudflare, delete the old `A` record of `deezcord.online`. Then add four, with the proxy off: `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`.
3. In **Settings** > **Pages**, set **Custom domain** to `deezcord.online`. Then select **Enforce HTTPS**.
