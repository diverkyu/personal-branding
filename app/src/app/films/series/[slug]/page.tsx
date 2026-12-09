import { CollectionPage, collectionMeta } from "@/components/site/CollectionPage";
import { listCollections } from "@/data/collections";
type Props = { params: Promise<{ slug: string }> };
export const revalidate = 300;
export async function generateStaticParams() { return (await listCollections("films")).map(c => ({ slug: c.id })); }
export async function generateMetadata({ params }: Props) { return collectionMeta("films", (await params).slug); }
export default async function Page({ params }: Props) { return <CollectionPage section="films" slug={(await params).slug} />; }
