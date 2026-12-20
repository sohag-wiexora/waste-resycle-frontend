import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms that govern your use of the LOOPWISE waste collection platform.",
};

const SECTIONS = [
  {
    title: "1. Acceptance of these terms",
    paragraphs: [
      "By creating an account or using LOOPWISE you agree to these terms. If you use LOOPWISE on behalf of an organisation, you confirm you are authorised to do so.",
    ],
  },
  {
    title: "2. Accounts & roles",
    paragraphs: [
      "LOOPWISE has three account roles: customer, operator and administrator. Customer accounts are created through registration. Operator accounts are created by an administrator and use a temporary password that must be changed on first sign-in.",
      "You are responsible for keeping your sign-in credentials confidential. Tell us immediately if you believe your account has been accessed without your permission.",
    ],
  },
  {
    title: "3. Pickup requests",
    paragraphs: [
      "A pickup request is a request for service, not a confirmed booking. A request is only confirmed after an administrator approves it and assigns an operator, and the operator confirms a schedule. Requests may be rejected or cancelled with a reason where service is not possible.",
      "You agree to provide accurate pickup details and to present only waste that matches the categories, descriptions and estimates you submit. Operators weigh waste at collection; the recorded actual weights determine the final fee.",
    ],
  },
  {
    title: "4. Fees & payments",
    paragraphs: [
      "Category prices are displayed per kilogram. The final fee is calculated by the server from the actual collected weights and the category price saved when you submitted the request.",
      "Payments are processed by a third-party payment gateway on its hosted page. A payment is only treated as complete after the server verifies it with the gateway. Payment status shown in your dashboard is the authoritative record.",
    ],
  },
  {
    title: "5. Recycling records",
    paragraphs: [
      "After payment, the assigned operator records recyclable and non-recyclable weights by category, the receiving recycling center where applicable, and processing status. Processing records may not be reversed or edited once marked as processed.",
    ],
  },
  {
    title: "6. Acceptable use",
    paragraphs: [
      "Do not misuse the platform, attempt to access accounts or records that are not yours, submit false information, upload unlawful or harmful content, or interfere with the operation or security of the service.",
      "Uploaded images must be JPEG, PNG or WebP files within the size limit and must relate to the purpose for which they are uploaded.",
    ],
  },
  {
    title: "7. Service availability",
    paragraphs: [
      "Service availability depends on active service areas and operator coverage. Features that rely on external providers such as payment processing, image hosting or AI assistance may be unavailable from time to time; the interface will show the actual state rather than simulate success.",
    ],
  },
  {
    title: "8. Changes & contact",
    paragraphs: [
      "We may update these terms as the service evolves. Material changes will be reflected on this page. Questions can be sent to the LOOPWISE team through the contact details in the footer.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="container-page py-14 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow text-forest/70">Legal</p>
        <h1 className="mt-2 font-heading text-4xl font-bold tracking-tight text-forest">Terms of service</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          These terms govern the use of the LOOPWISE platform.{" "}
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
            <Link href="/privacy-policy" className="font-medium text-forest underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Privacy policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
