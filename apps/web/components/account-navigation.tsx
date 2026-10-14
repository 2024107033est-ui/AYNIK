import Link from "next/link";
import { currentAccount } from "../lib/auth";

export async function AccountNavigation() {
  let account = null;
  try {
    account = await currentAccount();
  } catch {
    /* The panel reports service outages explicitly. */
  }
  return (
    <nav aria-label="Navegación principal">
      <Link href="/encuestas">Explorar</Link>
      <Link href="/panel">Mi espacio</Link>
      {account ? (
        <Link href="/panel" className="nav-account">
          {account.name}
        </Link>
      ) : (
        <Link href="/ingresar">Ingresar</Link>
      )}
    </nav>
  );
}
