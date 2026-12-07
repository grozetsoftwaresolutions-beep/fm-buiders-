import type {Metadata} from 'next';
import {brochureSymbol} from '@/lib/paths';
import '@fontsource-variable/manrope';
import './style.css';
import './(public)/estimate.css';

export const metadata:Metadata={
  title:{default:'FM Builders | Construction in Kumbakonam',template:'%s | FM Builders'},
  icons:{icon:brochureSymbol},
  description:'Civil engineering, building design and construction across the Delta District, based in Kumbakonam.',
};

export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en-IN"><body><a className="skip" href="#main">Skip to content</a>{children}</body></html>;
}
