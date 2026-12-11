import React from "react";
import { createRoot } from "react-dom/client";
import TextEngine from "spring-text-engine";

const letterOut = { opacity: 0, filter: "blur(8px)" };
const letterIn = { opacity: 1, filter: "blur(0px)" };
const letterConfig = { tension: 200, friction: 24 };

function SpringText({ children }) {
  return (
    <TextEngine
      tag="span"
      mode="once"
      letterOut={letterOut}
      letterIn={letterIn}
      letterConfig={letterConfig}
      letterStagger={25}
    >
      {children}
    </TextEngine>
  );
}

function mountSpringText() {
  document.querySelectorAll("[data-spring-text], .native-heading h2").forEach((element) => {
    if (element.dataset.springMounted === "true") return;
    const text = element.textContent.trim();
    if (!text) return;

    element.dataset.springMounted = "true";
    createRoot(element).render(<SpringText>{text}</SpringText>);
  });
}

// The landing page keeps its content under a loader for the first ~1.7 seconds.
// Mount after that loader leaves so the once-only reveal is visible to the visitor.
const loader = document.querySelector("#site-loader");
if (loader && document.body.contains(loader)) {
  const observer = new MutationObserver(() => {
    if (!document.body.contains(loader)) {
      observer.disconnect();
      mountSpringText();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
} else {
  mountSpringText();
}
