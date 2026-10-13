import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand } from '@aynik/ui';
import './globals.css';
export const metadata:Metadata={title:'AYNIK | Encuestas colaborativas',description:'Escucha, conecta y construye con tu comunidad.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="es"><body><header><Link href="/" aria-label="AYNIK inicio"><Brand/></Link><nav aria-label="Navegación principal"><Link href="/encuestas">Explorar</Link><Link href="/panel">Mi espacio</Link><Link href="/ingresar">Ingresar</Link></nav></header><main>{children}</main><footer>AYNIK · Las mejores decisiones se construyen juntos.</footer></body></html>}
