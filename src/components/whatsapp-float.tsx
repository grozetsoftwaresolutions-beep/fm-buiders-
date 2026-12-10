import styles from './whatsapp-float.module.css';

const WHATSAPP_HREF =
  'https://wa.me/919791466531?text=' +
  encodeURIComponent(
    'Hello FM Builders, I would like to enquire about planning and constructing a project.',
  );

export function WhatsappFloat() {
  return (
    <a
      href={WHATSAPP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.floatBtn}
      aria-label="Chat with FM Builders on WhatsApp"
      title="Chat on WhatsApp"
    >
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
        <path d="M16.01 3C8.83 3 3 8.83 3 16c0 2.3.6 4.55 1.74 6.53L3 29l6.65-1.74A12.94 12.94 0 0 0 16.01 29C23.18 29 29 23.17 29 16S23.18 3 16.01 3zm7.58 18.23c-.32.9-1.88 1.72-2.61 1.82-.68.1-1.54.14-2.49-.16-.58-.18-1.32-.43-2.27-.84-3.99-1.72-6.59-5.73-6.79-6-.2-.26-1.62-2.16-1.62-4.12s1.02-2.92 1.38-3.32c.36-.4.79-.5 1.05-.5.26 0 .53 0 .76.01.24.01.57-.09.89.68.32.79 1.1 2.71 1.2 2.91.1.2.16.43.03.69-.13.26-.2.43-.39.66-.2.23-.41.52-.59.7-.2.2-.4.41-.17.81.23.4 1.02 1.69 2.19 2.74 1.51 1.35 2.78 1.77 3.18 1.97.4.2.63.17.86-.1.23-.26 1-1.16 1.26-1.56.26-.4.53-.33.89-.2.36.13 2.31 1.09 2.7 1.29.4.2.66.3.76.46.1.16.1.96-.22 1.86z" />
      </svg>
    </a>
  );
}
