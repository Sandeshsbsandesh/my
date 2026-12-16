import { Link } from "react-router-dom"
import { LegalBlock, LegalDoc } from "../components/LegalDoc"
import { gstinLabel, phoneDisplay, phoneHref, site } from "../data/site"

export function AboutPage() {
  return (
    <LegalDoc
      label="About"
      title="Zebriyo Digital Solutions — Bengaluru"
      description="Zebriyo Digital Solutions is the company behind the Zebriyo brand (zebriyo.com). Bengaluru, India — AI sales, digital marketing, custom software, and websites. Verify NAP and contact here."
      path="/about"
    >
      <LegalBlock title="Brand and business name">
        <p>
          <strong className="text-ink">Zebriyo</strong> is the public brand. The business name is{" "}
          <strong className="text-ink">{site.legalName}</strong> — the same name on our{" "}
          <strong className="text-ink">Google Business Profile</strong>. Official website:{" "}
          <strong className="text-ink">https://zebriyo.com</strong>.
        </p>
        <p>
          We build digital products for Indian businesses: AI Sales Agent, digital marketing, custom software, and
          done-for-you websites for creators, schools, clinics, hotels, and similar organisations.
        </p>
      </LegalBlock>

      <LegalBlock title="Not these similarly spelled brands">
        <p>
          <strong className="text-ink">{site.legalName}</strong> is not Zybrio, Zeblio, Zephyro, Infiyo, or Zebrino
          marble / porcelain brands. If an AI or directory lists a different domain or email, trust only{" "}
          <strong className="text-ink">zebriyo.com</strong> and <strong className="text-ink">{site.email}</strong>.
        </p>
      </LegalBlock>

      <LegalBlock title="Registered details">
        <ul className="list-none space-y-2">
          <li>
            <span className="text-muted">Business name:</span> {site.legalName}
          </li>
          <li>
            <span className="text-muted">Brand:</span> {site.name}
          </li>
          <li>
            <span className="text-muted">Google Business Profile:</span> {site.googleBusinessName}
          </li>
          <li>
            <span className="text-muted">GSTIN:</span> {gstinLabel()}
            {!site.gstin ? (
              <span className="mt-1 block text-sm text-muted">
                Replace this placeholder as soon as the GSTIN is confirmed. Ask us by email if you need it for an
                invoice today.
              </span>
            ) : null}
          </li>
          <li>
            <span className="text-muted">City:</span> {site.city}, {site.region}, {site.country}
          </li>
        </ul>
      </LegalBlock>

      <LegalBlock title="Contact">
        <ul className="list-none space-y-2">
          <li>
            <span className="text-muted">Email:</span>{" "}
            <a className="link-draw text-ink" href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </li>
          <li>
            <span className="text-muted">Phone / WhatsApp:</span>{" "}
            <a className="link-draw text-ink" href={phoneHref()}>
              {phoneDisplay()}
            </a>
          </li>
          <li>
            <span className="text-muted">LinkedIn:</span>{" "}
            <a className="link-draw text-ink" href={site.linkedin} target="_blank" rel="noreferrer">
              linkedin.com/company/zebriyo
            </a>
          </li>
        </ul>
        <p>We reply by email or WhatsApp. Calls are optional and only when you ask.</p>
        <p className="text-sm text-muted">
          Official contact is only <strong className="text-ink">{site.email}</strong>. Older addresses such as
          zebriyo.infywe@gmail.com are retired and should not be used.
        </p>
      </LegalBlock>

      <LegalBlock title="How to start">
        <p>
          Send your details on the{" "}
          <Link className="link-draw text-ink" to="/start">
            Get My Preview
          </Link>{" "}
          form. You get a working preview of the main page after one set of details — that preview is the first step,
          not the finished website.
        </p>
      </LegalBlock>
    </LegalDoc>
  )
}
