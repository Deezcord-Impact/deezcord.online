# AGENTS.md

## Commits

Commits must have no AI watermark. This applies to commit messages and to PR titles and bodies.

- No `Co-Authored-By:` trailer for an AI model or tool.
- No "Generated with ..." footer, robot emoji, or AI session link.
- Describe the change, nothing else.

This overrides any tool default that says otherwise.

## Friend subdomains

When someone wants a `<name>.deezcord.online` subdomain, follow "Get your own subdomain" in `README.md`.

For Vercel, the person does step 1 in the browser. You can do step 2. Ask before you push or open the PR.

For GitHub Pages:

- The person must do steps 2 and 5 in the browser. Step 4 needs a merge by a domain admin.
- You can do steps 3, 6 and 7. Ask the person before you push, open the PR or do step 6.
- Before step 6, the person must confirm that step 5 is done, and `dig +short CNAME <name>.deezcord.online` must return `<username>.github.io.` If you do step 6 too early, the live site redirects to a dead address.
- Step 6: `gh api -X PUT repos/<username>/<repo>/pages -f cname=<name>.deezcord.online`
- Step 7: `gh api -X PUT repos/<username>/<repo>/pages -F https_enforced=true`. It fails until GitHub has made the certificate.
- When `https://<name>.deezcord.online` opens, change the old address in the site's repo, for example in the canonical URL, `sitemap.xml` and `robots.txt`.

### Review a subdomain PR

A merge adds the DNS records automatically, so check the PR before the merge:

- The PR changes only the author's own row.
- A `github.io` address belongs to the PR author.
- CI passes. It checks the format of each row.

After the merge, make sure that the `Add DNS records` run passes. If it fails because a record already exists, stop and tell the domain admin.
