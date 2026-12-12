# Bluestem Software website

Static site (no build step). Homepage files: index.html, styles.css, home.js (roots, app rows, nav) and prairie.js (the canvas prairie scene), plus favicon.svg and assets/.

## Prices and search
- Each service price appears in index.html (Services section, `description` meta tag, business data block) and again on its own page: websites/, crm/ or apps/ (the price line, the `description` meta tag, the business data block and the "What you get" headings). Change them all together.
- The business data block also lists the address and the towns served. Keep it in step with what the page says.
- robots.txt and sitemap.xml tell search engines what to read. Add a new page to sitemap.xml when you publish one.
- assets/share.jpg is the picture shown when the site is linked in a text or on social media.

## Service and work pages
- websites/, crm/ and apps/ describe each service. work/ lists everything we have built, and work/<client>/ has one page per client site.
- They share page.css and page.js on top of styles.css and prairie.js. The contact form lives only on the homepage, so their buttons go to /#contact.
- The client screenshots in assets/work/ were taken from the live sites. Retake them if a client's site changes a lot.
- To add a client: copy a work/<client>/ folder, change its text and pictures, then add it to work/index.html, the homepage Work section and sitemap.xml.

## Contact form
The form in the contact section posts to Formspree (the address is the form's `action` in index.html). Messages arrive in that Formspree account. home.js sends it without leaving the page and shows the thank-you; with JavaScript off the form posts the normal way.

## When you change styles.css, page.css, home.js, page.js or prairie.js
Raise that file's `?v=` number in index.html and in every page under websites/, crm/, apps/ and work/ that links it (for example `styles.css?v=5` to `styles.css?v=6`). Browsers keep these files for about 10 minutes, so without a new number a returning visitor can get the new page with the old stylesheet and see a broken mix of both.

## Before publishing, edit index.html
- Email: rhett@bluestemsoftware.com (swap in whatever domain you buy)
- Support & legal links currently point to the existing GitHub Pages pages; repoint them after the LLC name is added (checklist step 16)

## Deploy (checklist step 9)
1. Create a GitHub repo, push this folder's contents to the root, enable Pages (Settings > Pages > main branch).
2. After buying the domain, add a file named CNAME containing just the domain (e.g. bluestemsoftware.com), and set the DNS records from GitHub's custom domain guide.
