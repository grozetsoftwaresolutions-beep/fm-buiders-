import Image from 'next/image';
import styles from './home-vendors.module.css';

const vendors = [
  { name:'Dalmia Cement', file:'dalmia-cement.webp' },
  { name:'UltraTech Cement', file:'ultratech-cement.webp' },
  { name:'Amman-Try Steel', file:'amman-try.svg' },
  { name:'Kaaveri Steels', file:'kaaveri-steels.webp' },
  { name:'Tata Tiscon', file:'tata-tiscon.png' },
  { name:'Finolex Cables', file:'finolex-cables.png' },
  { name:'Finolex Pipes & Fittings', file:'finolex-pipes.png' },
  { name:'RR Kabel', file:'rr-kabel.png' },
  { name:'Legrand', file:'legrand.png' },
  { name:'Hi-Fi Electric', file:'hifi-electric.svg' },
  { name:'Kundan Switches', file:'kundan.png' },
  { name:'Jaquar', file:'jaquar.png' },
  { name:'Johnson Tiles', file:'johnson-tiles.png' },
  { name:'Asian Paints', file:'asian-paints.png' },
  { name:'Godrej Locks', file:'godrej.svg' },
  { name:'Building Doctor', file:'building-doctor.png' },
  { name:'Futura Sink', file:'futura.svg' },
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
