import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'Ghost Writer — Bring your sound to life',description:'Your song. Your vision. Create atmospheric lyric videos in minutes.'};
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
