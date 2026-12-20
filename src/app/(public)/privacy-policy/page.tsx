import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How LOOPWISE collects, uses and protects your personal information.",
};

const SECTIONS = [
  {
    title: "1. Information we collect",
    paragraphs: [
      "When you create an account we collect your name, email address, phone number and a securely hashed password. Your role (customer, operator or administrator) and account status are managed by LOOPWISE and cannot be changed from the browser.",
      "When you request a pickup we store the waste categories you select, estimated and actual weights, item descriptions, any images you upload, and the pickup address, service area, city, preferred date and time slot you provide.",
      "When you make a payment we store the transaction reference, amount, currency, status and verification details returned by the payment gateway. Card and mobile banking credentials are entered on the payment gateway's own hosted page and are never sent to or stored by LOOPWISE.",
    ],
  },
  {
    title: "2. How we use information",
    paragraphs: [
      "We use your information to operate the pickup workflow: reviewing and approving requests, assigning operators, scheduling and recording collections, calculating fees, processing payments, recording recycling outcomes and sending service notifications.",
      "We also use aggregated, de-identified operational data to understand collection volumes and recycling performance.",
    ],
  },
  {
    title: "3. Who can see your information",
    paragraphs: [
      "Customers can see only their own requests, payments and profile. Field operators can see only requests assigned to them and the customer contact details needed to complete the pickup. Administrators can see requests and accounts to manage operations.",
      "Access is enforced by the backend on every request; hiding a page in the interface never grants access to data.",
    ],
  },
  {
    title: "4. Payments",
    paragraphs: [
      "Payments are processed through a hosted payment gateway. LOOPWISE does not receive or store your card number, PIN or mobile wallet credentials. A payment is recorded only after the backend independently verifies it with the gateway.",
    ],
  },
  {
    title: "5. Image uploads",
    paragraphs: [
      "Images you upload (such as waste photos, collection proof or profile photos) are stored with an image hosting provider and linked to your account. Images used in requests are visible to the administrator and assigned operator who handle that request.",
    ],
  },
  {
    title: "6. Data retention & security",
    paragraphs: [
      "Account, request, payment and recycling records are retained as needed to provide the service, resolve disputes and meet record-keeping obligations.",
      "Passwords are hashed, sessions use secure first-party cookies, and API requests are authenticated with short-lived access tokens verified by the backend.",
    ],
  },
  {
    title: "7. Your choices",
    paragraphs: [
      "You can update your name, phone number and profile image from your profile page. For questions about your data or to request deletion where applicable, contact the LOOPWISE team using the details in the footer.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="container-page py-14 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow text-forest/70">Legal</p>
        <h1 className="mt-2 font-heading text-4xl font-bold tracking-tight text-forest">Privacy policy</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This policy explains what LOOPWISE collects, why we collect it and how it is protected.{" "}
          <span className="font-medium text-carbon">Last updated: December 2026</span>
        </p>
        <div className="mt-10 space-y-9">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="font-heading text-xl font-semibold text-forest">{section.title}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-muted-foreground">
                {section.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
        <div className="mt-12 rounded-2xl border border-border bg-white p-6 text-sm text-muted-foreground">
          <p>
            See also our{" "}
            <Link href="/terms" className="font-medium text-forest underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Terms of service
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
