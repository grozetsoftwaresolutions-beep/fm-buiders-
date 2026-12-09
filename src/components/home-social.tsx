import Image from 'next/image';
import { ArrowUpRight, Facebook, Instagram, Youtube } from 'lucide-react';
import { brochureSymbol } from '@/lib/paths';
import styles from './home-social.module.css';

const profiles = [
  {
    platform: 'Instagram',
    account: '@fmbuilders_kumbakonam',
    action: 'Follow on Instagram',
    href: 'https://www.instagram.com/fmbuilders_kumbakonam?dmpr=ejFraGN4ZnhhdXI=',
    icon: Instagram,
    theme: styles.instagram,
  },
  {
    platform: 'Facebook',
    account: 'FM Builders',
    action: 'Visit Facebook',
    href: 'https://www.facebook.com/share/1CMLQWkTcn/',
    icon: Facebook,
    theme: styles.facebook,
  },
  {
    platform: 'YouTube',
    account: 'FM Builders',
    action: 'Watch on YouTube',
    href: 'https://youtube.com/shorts/AOspAzpjMHM?si=-bX1v9DEULIX17eY',
    icon: Youtube,
    theme: styles.youtube,
  },
];

export function HomeSocial() {
  return <section className={`section ${styles.section}`} aria-labelledby="home-social-title">
    <div className="wrap">
      <h2 id="home-social-title">Connect with <span className={styles.headingAccent}>FM Builders</span></h2>
      <ul className={styles.grid}>
        {profiles.map(({platform,account,action,href,icon:Icon,theme})=><li className={`${styles.card} ${theme}`} key={platform}>
          <div className={styles.identity}>
            <span className={styles.logo}>
              <Image src={brochureSymbol} alt="" width={45} height={36} unoptimized/>
            </span>
            <div>
              <h3>{platform}</h3>
              <p>{account}</p>
            </div>
          </div>
          <a className={styles.link} href={href}>
            <Icon size={18} aria-hidden="true"/>
            {action}
            <ArrowUpRight className={styles.arrow} size={16} aria-hidden="true"/>
          </a>
        </li>)}
      </ul>
    </div>
  </section>;
}
