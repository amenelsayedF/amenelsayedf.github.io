# Bedtimexploit.com

Static personal portfolio for Amen Elsayed. The site is served from the repository root; it uses plain HTML, CSS and JavaScript and has no build or package-install step.

## GitHub Pages

The repository is `bedtimexploit/amenelsayedf.github.io`. GitHub Pages is configured to publish the `main` branch from `/` (repository root). Pushing a change to `main` publishes it automatically. The `CNAME` file must remain at the repository root and contain exactly `bedtimexploit.com`.

In the domain registrar's DNS settings, point the apex domain `bedtimexploit.com` to GitHub Pages and optionally configure `www` to redirect or alias to the apex. Confirm the DNS targets against GitHub's current Pages documentation and your DNS provider. In **Settings → Pages**, keep the custom domain set to `bedtimexploit.com`; enable **Enforce HTTPS** after GitHub finishes issuing the certificate.

The `.nojekyll` file ensures GitHub Pages serves dot-directories such as `.well-known/` without Jekyll processing. The `Validate static site` GitHub Actions workflow checks local links, fragments, JSON-LD, JSON and XML on pushes and pull requests; the existing Pages branch deployment remains unchanged.

## Validate locally

Requires Python 3; no third-party dependencies are needed:

```sh
python3 scripts/check_site.py
```
