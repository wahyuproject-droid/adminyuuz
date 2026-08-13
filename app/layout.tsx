import type{Metadata}from"next";import{Geist,Geist_Mono}from"next/font/google";import"./globals.css";
const geist=Geist({variable:"--font-geist",subsets:["latin"]});const mono=Geist_Mono({variable:"--font-mono",subsets:["latin"]});
export const metadata:Metadata={title:{default:"YUUZMARKET Admin",template:"%s | YUUZMARKET Admin"},description:"Panel operasional aman YUUZMARKET",icons:{icon:"/assets/logo/favicon.svg"},robots:{index:false,follow:false},other:{"codex-preview":"development"}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="id" className={`${geist.variable} ${mono.variable}`}><body>{children}</body></html>}
