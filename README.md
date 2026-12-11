# Bluestem Software website

Static site (no build step). Homepage files: index.html, styles.css, home.js (roots, app rows, nav) and prairie.js (the canvas prairie scene), plus favicon.svg and assets/.

## Prices and search
- The service prices appear in three places in index.html, and all three must match: the Services section, the `description` meta tag, and the business data block (`application/ld+json`) in the head.
- The business data block also lists the address and the towns served. Keep it in step with what the page says.
- robots.txt and sitemap.xml tell search engines what to read. Add a new page to sitemap.xml when you publish one.
- assets/share.jpg is the picture shown when the site is linked in a text or on social media.

## Contact form
The form in the contact section posts to Formspree (the address is the form's `action` in index.html). Messages arrive in that Formspree account. home.js sends it without leaving the page and shows the thank-you; with JavaScript off the form posts the normal way.

## When you change styles.css, home.js or prairie.js
Raise that file's `?v=` number in index.html (for example `styles.css?v=2` to `styles.css?v=3`). Browsers keep these files for about 10 minutes, so without a new number a returning visitor can get the new page with the old stylesheet and see a broken mix of both.

## Before publishing, edit index.html
- Email: rhett@bluestemsoftware.com (swap in whatever domain you buy)
- Support & legal links currently point to the existing GitHub Pages pages; repoint them after the LLC name is added (checklist step 16)

## Deploy (checklist step 9)
1. Create a GitHub repo, push this folder's contents to the root, enable Pages (Settings > Pages > main branch).
2. After buying the domain, add a file named CNAME containing just the domain (e.g. bluestemsoftware.com), and set the DNS records from GitHub's custom domain guide.
