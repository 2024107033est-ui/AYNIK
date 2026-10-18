import { SiteNavigation } from "./site-navigation";
import { currentAccount } from "../lib/auth";

export async function AccountNavigation() {
  let account = null;
  try {
    account = await currentAccount();
  } catch {
    /* The panel reports service outages explicitly. */
  }
  return <SiteNavigation accountName={account?.name ?? null} />;
}
