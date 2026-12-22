import { getPublicContact } from "../lib/public-api";
import { ContactFooter } from "./contact-footer";

export async function SiteFooter() {
  const contact = await getPublicContact();
  return <ContactFooter initialContact={contact} />;
}
