# SARCTW Website

Website for San Antonio Region Cyber Tech Women (SARCTW), hosted free on GitHub Pages.

## Pages
- `index.html` is the home page.
- `mission.html` holds the official Mission, Vision and Goal, plus values.
- `about.html` holds the story, affiliations, who we serve and leadership.
- `sponsors.html` holds the reasons to sponsor and a contact button.
- `contact.html` holds contact details and a contact form.
- `join.html` holds member benefits, who can join and the membership application.
- `donate.html` holds the donate button, fees, donation details and other ways to give.
- `images/` holds the SARCTW logo and favicon.

## Settings
Open `config.js`. Every page reads its links from there.

- `GOOGLE_FORM_URL` is the published membership form link (see setup below).
- `GOOGLE_FORM_SIGN_IN` is `false`, so the form shows on the Join page and any email address works. Set it to `true` before turning on Google sign-in in the form.
- `CONTACT_FORM_URL` is an optional second Google Form for the Contact page.
- `CONTACT_EMAIL` is set to sarctw@gmail.com.
- `SPONSOR_CONTACT_EMAIL` is the email for sponsorship inquiries. If empty, `CONTACT_EMAIL` is used.
- `DONATE_URL` is the SARCTW Givelify giving link. Donate Now first shows a "You're leaving the SARCTW website" message. If it is emptied, the site shows "Online donations are coming soon."
- `DONATE_PROVIDER` is the donation service named in that message, currently Givelify.

Links must start with `https://`. Anything else is ignored.

## Setting up the membership form
The file `setup/create-membership-form.gs` creates the Google Form for you. You do not need to upload the `setup` folder to GitHub.

1. Sign in to Google as **sarctw@gmail.com**.
2. Go to https://script.google.com and click **New project**.
3. Delete the sample code, paste in the whole setup file, and click **Save**.
4. Pick `createMembershipForm` in the function menu and click **Run**. Approve the permissions.
5. Open **Execution log** and copy the **PUBLISHED FORM LINK**, which ends in `/viewform`.
6. Paste it into `GOOGLE_FORM_URL` in `config.js`.

What you get:
- Every question is required, and answers are checked for format and length.
- Every response is saved in a private Google Sheet called "SARCTW Membership Responses".
- Each new application is emailed to sarctw@gmail.com.

Optional: in Google Forms, use **Customize theme > Header** to add the SARCTW logo to the form.

Never put the form's **edit** link on the website. The site refuses edit links on purpose.

## Security
This is a static site with no server and no database. Form answers go to Google Forms, not to this site.

| Risk (OWASP Top 10) | How it is handled |
|---|---|
| Cross-site scripting (XSS) | The script builds every element with `textContent`, never `innerHTML` or `eval`. A Content Security Policy allows scripts only from this site and blocks inline scripts. |
| SQL injection | There is no database or server code, so there is nothing to inject into. Google Forms stores the responses. |
| Broken access control | Responses live in a private Google Sheet owned by sarctw@gmail.com. The site rejects Google Form edit links so they can't leak. |
| Insecure design / input validation | Every form question is required, with format and length limits enforced by Google Forms. |
| Security misconfiguration | Each page sets a strict Content Security Policy and referrer policy. Turn on **Enforce HTTPS** in GitHub Pages settings. |
| Vulnerable components | The site uses no third-party JavaScript libraries. |
| Injection in notification emails | Emails are plain text. Control characters are stripped, and Reply-To is set only for a valid address. |

Good practices for the SARCTW team:
- Keep the responses Sheet private, and share it only with board members who need it.
- Turn on 2-Step Verification for sarctw@gmail.com and for the GitHub account.
- Responses include phone numbers and emails, so never post or export them publicly.
- If you open responses in Excel, open them in Google Sheets first. Cells that start with `=`, `+`, `-` or `@` can run as formulas in Excel.

GitHub Pages cannot send custom security headers. Because of that, the policy that stops other sites from framing this one is not available. The site has no logins or payments, so the risk is low.

## Adding a sponsor logo
1. Put the logo in the `images` folder, for example `images/acme.png`.
2. In `sponsors.html`, add this section above "Why Sponsor SARCTW?", with one link per sponsor:

```html
<section class="section">
  <div class="container">
    <h2>Our Sponsors</h2>
    <div class="logo-grid">
      <a class="logo-tile" href="https://sponsor-site.com" target="_blank" rel="noopener noreferrer"><img src="images/acme.png" alt="Acme Corp"></a>
    </div>
  </div>
</section>
```

## Publishing on GitHub Pages
1. Create a new public repository on GitHub, for example `sarctw-website`.
2. Upload everything except the `setup` folder (Add file > Upload files), or push with Git.
3. Go to Settings > Pages, set Source to "Deploy from a branch", pick `main` and `/ (root)`, and save.
4. Tick **Enforce HTTPS** on the same page.
5. After a minute the site is live at `https://<your-username>.github.io/sarctw-website/`.

## Costs
Everything above is free: GitHub Pages, Google Forms, Google Sheets, Apps Script and Google Fonts.
Gmail accounts can send about 100 notification emails a day from Apps Script.
