import EnquiryForm from "../components/EnquiryForm";
import { generalLink } from "../lib/whatsapp";
import { usePageMeta, useSettings } from "../lib/store";
const wrap = (title: string, body: JSX.Element) => (
  <div className="mx-auto max-w-2xl px-5 py-16"><h1 className="text-4xl md:text-5xl">{title}</h1><div className="mt-6 space-y-4 leading-relaxed text-ivory/80">{body}</div></div>
);
export function About() {
  const { business } = useSettings(); usePageMeta("About | Sri Balaji Cards", business.tagline);
  return wrap("About " + business.name, <p className="whitespace-pre-line">{business.about || `${business.name} is an invitation card business in Hyderabad. We help families choose, personalise and print cards for weddings, engagements, receptions and other occasions.`}</p>);
}
export function Contact() {
  const { contact } = useSettings(); usePageMeta("Contact | Sri Balaji Cards", "Contact Sri Balaji Cards, Hyderabad, on WhatsApp or send an enquiry.");
  return wrap("Contact us", <>
    <p>The quickest way to reach us is WhatsApp.</p>
    <p><a className="btn btn-gold" href={generalLink(contact.whatsapp)} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></p>
    {contact.phone && <p>Phone: <a className="text-gold" href={`tel:${contact.phone}`}>{contact.phone}</a></p>}
    {contact.email && <p>Email: <a className="text-gold" href={`mailto:${contact.email}`}>{contact.email}</a></p>}
    <p>{contact.address ? `${contact.address}, ` : ""}{contact.city}. {contact.mapsUrl && <a className="text-gold underline" href={contact.mapsUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}</p>
    <EnquiryForm /></>);
}
export const Privacy = () => wrap("Privacy policy", <p>Draft placeholder. The final policy will explain what enquiry details (name, phone, message) we store, why, and how to ask for deletion. Have it reviewed before launch.</p>);
export const Terms = () => wrap("Terms and conditions", <p>Draft placeholder. The final terms will cover orders, proofs, pricing, delivery and refunds. Have it reviewed before launch.</p>);
