'use client'

import { useSession, signIn, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  if (status === "loading") return <p className="p-4">Loading...</p>;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <div className="p-8 rounded-xl shadow-lg w-full max-w-lg text-center bg-black">
        {!session ? (
          <>
            <h1 className="text-2xl font-bold mb-4">Welcome to Study App</h1>
            <p className="mb-6">Please log in to access your Dashboard.</p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => signIn()}
                className="px-6 py-2 bg-blue-600 rounded hover:bg-blue-700"
              >
                Sign In
              </button>
              <button
                onClick={() => router.push("/signup")}
                className="px-6 py-2 bg-purple-600 rounded hover:bg-purple-700"
              >
                Sign Up
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold mb-4">Welcome back!</h1>
            <p className="mb-6">Logged in as {session.user?.email}</p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => router.push("/flashcards")}
                className="px-6 py-2 bg-green-600 rounded hover:bg-green-700"
              >
                Flashcards
              </button>
              
              <button
                onClick={() => router.push("/decks")}
                className="px-6 py-2 bg-indigo-600 rounded hover:bg-indigo-700"
              >
                Decks
              </button>

              <button
                onClick={() => signOut()}
                className="px-6 py-2 bg-red-600 rounded hover:bg-red-700"
              >
                Sign Out
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
