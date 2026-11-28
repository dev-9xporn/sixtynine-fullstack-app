// import { useState, useEffect } from "react";

// export function useAdBlocker() {
//   const [hasAdBlocker, setHasAdBlocker] = useState<boolean>(false);

//   useEffect(() => {
//     async function checkAdBlock() {
//       try {
//         const response = await fetch(
//           "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js",
//           {
//             method: "HEAD",
//             mode: "no-cors",
//           }
//         );
//         setHasAdBlocker(false); // রিকোয়েস্ট সফল হলে অ্যাড ব্লকার অফ আছে
//       } catch (error) {
//         setHasAdBlocker(true); // রিকোয়েস্ট ব্লক হলে অ্যাড ব্লকার অন আছে
//       }
//     }

//     checkAdBlock();
//   }, []);

//   return hasAdBlocker;
// }