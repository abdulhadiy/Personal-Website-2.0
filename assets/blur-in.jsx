import React from "react";
import { createRoot } from "react-dom/client";
import TextEngine from "spring-text-engine";

function BlurInHeadline() {
  return (
    <TextEngine
      tag="h1"
      mode="once"
      letterOut={{ opacity: 0, filter: "blur(8px)" }}
      letterIn={{ opacity: 1, filter: "blur(0px)" }}
      letterConfig={{ tension: 200, friction: 24 }}
      letterStagger={25}
      className="blur-in-headline"
      style={{ width: "min(100%, 72rem)", justifyContent: "center" }}
      aria-label="Design in motion"
    >
      Design in motion
    </TextEngine>
  );
}

const root = document.getElementById("blur-in-root");

if (root) {
  createRoot(root).render(<BlurInHeadline />);
}
