import { notFound } from "next/navigation";
import { serverEnv } from "@/lib/env";
import { PlaygroundClient } from "./PlaygroundClient";

export default function Page() {
  if (serverEnv.NODE_ENV === "production") notFound();
  return <PlaygroundClient />;
}
