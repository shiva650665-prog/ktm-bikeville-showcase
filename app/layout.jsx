import '@fontsource-variable/saira/wdth.css';
import './globals.css';
export const metadata = { title: 'KTM Bikeville | Ready to Race', description: 'A one-page 3D motorcycle showroom in Bengaluru. Walk in, choose your KTM and make it yours.', icons: { icon: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M7 5h25l-7 22H0z" fill="#f60"/><path d="M10 10h4l-1 4 4-4h5l-6 6 3 6h-5l-2-4-1 4H7z" fill="#0b0b0c"/></svg>') } };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0b0b0c' };
export default function Layout({ children }) { return <html lang="en"><body>{children}</body></html>; }
