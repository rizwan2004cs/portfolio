"use client";
import { useEffect } from "react";
import { BotWalker } from "./BotScene";

/** Mounts the classic-page behaviour onto the server-rendered content. Its one element is the robot that walks along. */
export function ClassicIsland() {
  useEffect(() => {
    let cleanup: (() => void) | undefined, gone = false;
    void import("@/client/classic").then(({ mountClassic }) => {
      const root = document.getElementById("classic");
      if (!gone && root) cleanup = mountClassic(root);
    });
    return () => { gone = true; cleanup?.(); };
  }, []);
  return <BotWalker />;
}
