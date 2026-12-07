import {getContent} from '@/lib/content';import {ProMaxSite} from '@/components/ProMaxSite';
export const dynamic='force-dynamic';
export default async function Home(){return <ProMaxSite content={await getContent()} page="home"/>}
