import {requireAdmin} from '@/lib/auth';
import {prisma} from '@/lib/db';
import {redirect} from 'next/navigation';
import {DoorCheck} from '@/components/door-check';
export const dynamic='force-dynamic';
export default async function Page(){if(!await requireAdmin("checkin"))redirect('/login?next=/admin/check-in');const events=await prisma.event.findMany({select:{id:true,title:true},orderBy:{date:'desc'},take:100});return <main className="main-container page-pad"><h1>DOOR CHECK-IN.</h1><DoorCheck events={events}/></main>}
