/*
 * SARCTW site script.
 * Security notes:
 *  - Builds every element with createElement/textContent. No innerHTML, eval or
 *    inline event handlers, so text from config.js can never run as code (XSS).
 *  - Every link from config.js is parsed and checked: https only, no embedded
 *    credentials, and the Google Form must be a published docs.google.com link.
 *  - External links open with rel="noopener noreferrer".
 */
(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};

  // ---------- Validation helpers ----------
  function parseHttpsUrl(value, allowedHosts) {
    if (typeof value !== "string") return null;
    value = value.trim();
    if (!value || value.length > 2000) return null;
    var u;
    try { u = new URL(value); } catch (e) { return null; }
    if (u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    if (allowedHosts && allowedHosts.indexOf(u.hostname.toLowerCase()) === -1) return null;
    return u;
  }

  // Only a published Google Form ("/forms/d/e/<id>/viewform") is accepted.
  // An editor link ("/edit") is rejected so it can never be exposed publicly.
  function parseGoogleForm(value) {
    var u = parseHttpsUrl(value, ["docs.google.com"]);
    if (!u) return null;
    if (!/^\/forms\/d\/e\/[A-Za-z0-9_-]{10,200}\/viewform$/.test(u.pathname)) {
      if (window.console) console.warn("SARCTW: GOOGLE form link ignored. Use the published /viewform link.");
      return null;
    }
    return u;
  }

  function parseEmail(value) {
    if (typeof value !== "string") return null;
    value = value.trim();
    return /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}$/.test(value) ? value : null;
  }

  // ---------- DOM helpers ----------
  function el(tag, props, children) {
    var node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        if (k === "text") node.textContent = props[k];
        else if (k === "className") node.className = props[k];
        else node.setAttribute(k, props[k]);
      });
    }
    (children || []).forEach(function (c) {
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function externalLink(url, text, className) {
    var props = { href: url, target: "_blank", rel: "noopener noreferrer", text: text };
    if (className) props.className = className;
    return el("a", props);
  }

  function replaceContent(container, nodes) {
    while (container.firstChild) container.removeChild(container.firstChild);
    nodes.forEach(function (n) { container.appendChild(n); });
  }

  var linkedinUrl = parseHttpsUrl(cfg.LINKEDIN_URL, ["lnkd.in", "www.linkedin.com", "linkedin.com"]);
  var LINKEDIN = linkedinUrl ? linkedinUrl.href : "https://www.linkedin.com/groups/4973062/";
  var contactEmail = parseEmail(cfg.CONTACT_EMAIL);
  var sponsorEmail = parseEmail(cfg.SPONSOR_CONTACT_EMAIL) || contactEmail;
  var donateUrl = parseHttpsUrl(cfg.DONATE_URL);

  // ---------- Footer year ----------
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // ---------- LinkedIn links ----------
  document.querySelectorAll("[data-linkedin]").forEach(function (a) {
    a.setAttribute("href", LINKEDIN);
    a.setAttribute("rel", "noopener noreferrer");
  });

  // ---------- Mobile menu ----------
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // ---------- Google Form embeds ----------
  function embedForm(container, formUrl, title) {
    var embed = new URL(formUrl.origin + formUrl.pathname);
    embed.searchParams.set("embedded", "true");
    var frame = el("iframe", {
      src: embed.href,
      title: title,
      loading: "lazy",
      referrerpolicy: "no-referrer",
      sandbox: "allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    }, ["Loading..."]);
    var fallback = el("p", { className: "form-fallback" }, [
      "Trouble seeing the form? ",
      externalLink(formUrl.origin + formUrl.pathname, "Open it in a new tab"),
      "."
    ]);
    replaceContent(container, [frame, fallback]);
  }

  // Membership: keep the built-in question preview until a valid form link is set
  var memberArea = document.getElementById("form-area");
  var memberForm = parseGoogleForm(cfg.GOOGLE_FORM_URL);
  if (memberArea && memberForm) {
    if (cfg.GOOGLE_FORM_SIGN_IN === true) {
      var help = ["Don't have a Google account? "];
      if (contactEmail) {
        help.push("Email ", el("a", { href: "mailto:" + contactEmail, text: contactEmail }), " and we'll help you apply.");
      } else {
        help.push("Message us through our ", externalLink(LINKEDIN, "LinkedIn group"), ".");
      }
      replaceContent(memberArea, [el("div", { className: "notice" }, [
        el("p", { text: "The application opens in a new tab on Google Forms. You may be asked to sign in with a Google account, which helps us keep out spam." }),
        externalLink(memberForm.origin + memberForm.pathname, "Open the Membership Application", "btn"),
        el("p", { className: "mt-sm" }, help)
      ])]);
    } else {
      embedForm(memberArea, memberForm, "SARCTW membership application form");
    }
  }

  // Contact form
  var contactArea = document.getElementById("contact-form-area");
  if (contactArea) {
    var contactForm = parseGoogleForm(cfg.CONTACT_FORM_URL);
    if (contactForm) {
      embedForm(contactArea, contactForm, "SARCTW contact form");
    } else {
      var msg = [el("strong", { text: "Our contact form is coming soon." }), el("br")];
      if (contactEmail) {
        msg.push("Please email us at ", el("a", { href: "mailto:" + contactEmail, text: contactEmail }), ".");
      } else {
        msg.push("Please message us through our ", externalLink(LINKEDIN, "LinkedIn group"), ".");
      }
      replaceContent(contactArea, [el("div", { className: "notice" }, msg)]);
    }
  }

  // Contact email text (shown as plain, selectable text plus a mail link)
  document.querySelectorAll("[data-contact-email]").forEach(function (node) {
    if (contactEmail) {
      replaceContent(node, [el("a", { href: "mailto:" + contactEmail, text: contactEmail })]);
    }
  });

  // ---------- "You are leaving our website" message ----------
  // Built once with createElement. Uses the native <dialog> element when the
  // browser supports it; otherwise the donate link simply opens normally.
  var provider = (typeof cfg.DONATE_PROVIDER === "string" && cfg.DONATE_PROVIDER.trim().slice(0, 60)) || "our donation partner";
  var leaveDialog = null;

  function buildLeaveDialog() {
    var title = el("h2", { id: "leave-title", text: "You're leaving the SARCTW website" });
    var body = el("p", { id: "leave-desc" });
    var host = el("p", { className: "leave-host" });
    var go = el("a", { className: "btn", target: "_blank", rel: "noopener noreferrer" });
    var stay = el("button", { type: "button", className: "btn btn-ghost", text: "Stay on this page" });
    var note = el("p", { className: "muted leave-note" });
    var dlg = el("dialog", { className: "leave-dialog", "aria-labelledby": "leave-title", "aria-describedby": "leave-desc" }, [
      title, body, host, el("div", { className: "leave-actions" }, [go, stay]), note
    ]);
    stay.addEventListener("click", function () { dlg.close(); });
    go.addEventListener("click", function () { if (go.getAttribute("href")) dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); }); // click outside the box
    document.body.appendChild(dlg);
    return { dlg: dlg, body: body, host: host, go: go, note: note };
  }

  function showLeaveDialog(url, opener) {
    if (!leaveDialog) leaveDialog = buildLeaveDialog();
    var d = leaveDialog;
    d.body.textContent = "To finish your donation, you'll go to " + provider +
      ", our secure donation partner. It opens in a new tab and has its own privacy policy. Would you like to continue?";
    if (url) {
      d.host.textContent = "You'll be taken to: " + url.hostname;
      d.go.setAttribute("href", url.href);
      d.go.removeAttribute("aria-disabled");
      d.go.textContent = "Continue to " + provider;
      d.note.textContent = "";
    } else {
      d.host.textContent = "";
      d.go.removeAttribute("href");
      d.go.setAttribute("aria-disabled", "true");
      d.go.textContent = "Continue to " + provider;
      d.note.textContent = "Preview only: this button works once " + provider + " approves SARCTW's account.";
    }
    d.dlg.addEventListener("close", function restore() {
      d.dlg.removeEventListener("close", restore);
      if (opener && opener.focus) opener.focus();
    });
    d.dlg.showModal();
    d.go.focus();
  }

  var canDialog = typeof document.createElement("dialog").showModal === "function";

  // ---------- Donate buttons ----------
  document.querySelectorAll("[data-donate]").forEach(function (node) {
    if (donateUrl) {
      var link = externalLink(donateUrl.href, "Donate Now", "btn");
      if (canDialog) {
        link.addEventListener("click", function (e) {
          e.preventDefault();
          showLeaveDialog(donateUrl, link);
        });
      }
      replaceContent(node, [link]);
    } else {
      var parts = [
        el("span", { className: "btn", "aria-disabled": "true", text: "Donate Now" }),
        el("p", { className: "muted mt-sm", text: "Online donations are coming soon. Thank you for your support!" })
      ];
      // Member-review preview only: lets reviewers see the message donors will get.
      if (cfg.PREVIEW_DONATE_DEMO === true && canDialog) {
        var demo = el("button", { type: "button", className: "link-button", text: "Preview the message donors will see" });
        demo.addEventListener("click", function () { showLeaveDialog(null, demo); });
        parts.push(demo);
      }
      replaceContent(node, parts);
    }
  });

  // ---------- Sponsor contact buttons ----------
  document.querySelectorAll("[data-sponsor-contact]").forEach(function (a) {
    if (sponsorEmail) {
      a.setAttribute("href", "mailto:" + sponsorEmail + "?subject=" + encodeURIComponent("SARCTW Sponsorship Inquiry"));
      a.removeAttribute("target");
      a.removeAttribute("rel");
    } else {
      a.setAttribute("href", LINKEDIN);
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    }
  });
})();
