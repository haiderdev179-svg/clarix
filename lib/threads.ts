'use server'

import { db } from '@/db';
import { auth } from './auth';
import { headers } from "next/headers";
import { thread } from "@/db/schema/chat-schema";
import { and, eq, desc, sql } from "drizzle-orm";
import { checkpointer } from "@/app/api/chat/graph";

export async function fetchThreads(){

   //for user_id
   const session = await auth.api.getSession({
    //we are using cookies for authentication that's why we have to use headers for getting session
    headers: await headers()
   })

   //if user is not loggedIn means there is no session so we are return empty array
    if(!session){
        return [];
    }

    //todo: error handling (try catch etc)

    //fetching threads from data
    const threads = await db.select({id: thread.id, title: thread.title, createdAt: thread.createdAt, pinnedAt: thread.pinnedAt}).from(thread).where(eq(thread.userId, session.user.id)).orderBy(sql`${thread.pinnedAt} desc nulls last`, desc(thread.createdAt));

    return threads;


};

// Matches the chat only if it belongs to the signed-in user
async function ownThread(threadId: string) {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) throw new Error("Please sign in again.");
    return and(eq(thread.id, String(threadId)), eq(thread.userId, session.user.id));
}

export async function renameThread(threadId: string, title: string) {
    const name = String(title).trim().slice(0, 60);
    if (!name) throw new Error("The name cannot be empty.");
    await db.update(thread).set({ title: name }).where(await ownThread(threadId));
}

export async function setThreadPinned(threadId: string, pinned: boolean) {
    await db.update(thread).set({ pinnedAt: pinned ? new Date() : null }).where(await ownThread(threadId));
}

export async function deleteThread(threadId: string) {
    const mine = await ownThread(threadId);
    const [found] = await db.select({ id: thread.id }).from(thread).where(mine).limit(1);
    if (!found) return;

    // the messages live in the LangGraph checkpoint tables, so remove them too
    await checkpointer.deleteThread(found.id);
    await db.delete(thread).where(mine);
}
