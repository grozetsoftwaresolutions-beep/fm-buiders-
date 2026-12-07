import Link from 'next/link';
import { PageLead } from '@/components/common';
export default function NotFound(){return <main id="main"><PageLead title="Page not found" summary="The page may have moved or may no longer be available."/><div className="wrap section actions"><Link className="button" href="/">Go to home</Link><Link className="button button-outline" href="/services">Explore services</Link><Link href="/contact">Contact FM Builders</Link></div></main>;}
