import Image from 'next/image';
import styles from './home-vendors.module.css';

const vendors = [
  { name:'Dalmia Cement', file:'dalmia-cement.webp' },
  { name:'UltraTech Cement', file:'ultratech-cement.webp' },
  { name:'Kaaveri Steels', file:'kaaveri-steels.webp' },
];

function VendorLogos({clone=false}:{clone?:boolean}) {
  return <ul className={`${styles.logos}${clone?' '+styles.clone:''}`} aria-hidden={clone||undefined} role="list">
    {vendors.map(({name,file})=><li className={styles.tile} key={name}>
      <Image src={'/images/vendors/'+file} alt={clone?'':name} width={160} height={62} unoptimized/>
    </li>)}
  </ul>;
}

export function HomeVendors() {
  return <section className={`section ${styles.section}`} aria-labelledby="home-vendors-title">
    <div className="wrap">
      <h2 id="home-vendors-title">Our <em>vendors</em></h2>
      <div className={styles.viewport}>
        <div className={styles.track}>
          <VendorLogos/>
          <VendorLogos clone/>
        </div>
      </div>
    </div>
  </section>;
}
