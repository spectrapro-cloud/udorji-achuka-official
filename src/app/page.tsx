import {getContent} from '@/lib/content';import {Site} from '@/components/Site';
export const dynamic='force-dynamic';
export default async function Home(){return <Site content={await getContent()} page="home"/>}
