# Deezcord

A website for the Deezcord friend group, at `deezcord.online`.

## Friend sites

Each friend hosts their own site from their own repo. This repo only lists the subdomains.

| Subdomain | GitHub Pages address | Source |
| --- | --- | --- |
| `aguynamedkent7.deezcord.online` | `aguynamedkent7.github.io` | [aguynamedkent7.github.io](https://github.com/Aguynamedkent7/aguynamedkent7.github.io) |
| `hyusecs.deezcord.online` | `hyusecs.github.io` | [hyusecs.github.io](https://github.com/HyuseCS/hyusecs.github.io) |
| `adifrandev.deezcord.online` | `138c3aabe4331bee.vercel-dns-017.com` | [francisadrian.dev](https://francisadrian.dev) |

### Get your own subdomain

In these steps, replace `<name>` with your subdomain and `<username>` with your GitHub username. An AI agent can help you: `AGENTS.md` tells it what to do.

1. Publish your site with [GitHub Pages](https://docs.github.com/en/pages/quickstart) and make sure that it opens.
2. Click your profile picture, then **Settings** > **Pages** > **Add a domain**. Enter `<name>.deezcord.online`. GitHub shows a TXT record. Do not click **Verify** yet.
3. Open a PR here that adds your row to the table. Put the TXT record name and value in the PR description.
4. Wait until a domain admin merges the PR and adds your DNS records.
5. Go back to the page from step 2 and click **Verify**. If you left the page, click the three dots next to the domain, then **Continue verifying**.
6. In your site's repo, go to **Settings** > **Pages** > **Custom domain**. Enter `<name>.deezcord.online` and click **Save**.
7. Select **Enforce HTTPS**. This option can take up to 24 hours to appear.

Good to know:

- After step 6, your old `github.io` address redirects to your subdomain, so old links still work.
- If you publish from a branch, step 6 adds a `CNAME` file to your repo. Keep it, or the domain stops working.
- Your site is served from `/`, not from `/<repo>`. If your site uses a base path, remove it.
- Before you delete your site or turn off GitHub Pages, ask a domain admin to remove your DNS records. If you do not, someone else could take over the subdomain.

### For domain admins

After you merge a PR with a new row, open **Actions** > **Add DNS records** > **Run workflow** and enter the values from the PR. Then approve the run.

The workflow adds these records in Cloudflare. You can also add them by hand:

| Type | Name | Content | Proxy status |
| --- | --- | --- | --- |
| `TXT` | the TXT name from the PR | the TXT value from the PR | |
| `CNAME` | `<name>` | `<username>.github.io`, never with a repo name | DNS only |

The workflow uses the `CLOUDFLARE_API_TOKEN` secret in the `cloudflare` environment. The token needs only the **Zone** > **DNS** > **Edit** permission, for `deezcord.online` only.

Do not verify `deezcord.online` for the organization in GitHub Pages. If you do, only repos in the organization can use its subdomains, and friend sites cannot.
