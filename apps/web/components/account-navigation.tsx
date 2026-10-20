import { SiteNavigation } from "./site-navigation";
import { currentAccount } from "../lib/auth";

export async function AccountNavigation() {
  let account = null;
  try {
    account = await currentAccount();
  } catch {}
  return <SiteNavigation accountName={account?.name ?? null} />;
}
