import { NavigationLink } from "./navigation-link";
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
      <NavigationLink href="/encuestas">Explorar</NavigationLink>
      <NavigationLink href="/ejemplos">Ejemplos</NavigationLink>
      <NavigationLink href="/panel">Mi espacio</NavigationLink>
      {account && (
        <NavigationLink href="/panel/recompensas">Recompensas</NavigationLink>
      )}
      {account ? (
        <NavigationLink href="/panel/cuenta" className="nav-account">
          {account.name}
        </NavigationLink>
      ) : (
        <NavigationLink href="/ingresar">Ingresar</NavigationLink>
      )}
    </nav>
  );
}
