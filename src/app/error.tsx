'use client';
import Link from 'next/link';
import {useEffect} from 'react';
import {ArrowUpRight,RefreshCw} from 'lucide-react';
export default function ErrorPage({reset}:{error:Error&{digest?:string};reset:()=>void}){useEffect(()=>{},[]);return <main className="site-error-state"><div className="site-error-inner"><span className="eyebrow">TEMPORARY INTERRUPTION</span><div className="site-error-lockup"><span>PRINCE</span><strong>Udorji Achuka</strong><span>EZENWANTA</span></div><h1>The current could not settle.</h1><p>Something interrupted this page. Your visit has not been lost — try again or return to the homepage.</p><div className="site-error-actions"><button className="button-gold" onClick={()=>reset()}>TRY AGAIN <RefreshCw size={16}/></button><Link className="underline-link" href="/">RETURN HOME <ArrowUpRight size={16}/></Link></div></div></main>}
