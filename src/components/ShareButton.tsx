'use client';
import {useState} from 'react';
import {Share2} from 'lucide-react';
export default function ShareButton({title}:{title:string}){const [message,setMessage]=useState('');async function share(){const url=window.location.href;try{if(navigator.share)await navigator.share({title,url});else{await navigator.clipboard.writeText(url);setMessage('Link copied.')}}catch(error){if(error instanceof Error&&error.name!=='AbortError')setMessage('Unable to share this link on this device.')}}return <div className="news-share"><button type="button" onClick={share}><Share2 size={16}/> SHARE ARTICLE</button>{message&&<span role="status">{message}</span>}</div>}
