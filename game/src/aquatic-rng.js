export function randomStream(key) {
  let seed = 101;
  for (const c of String(key)) seed = Math.imul(seed ^ c.charCodeAt(0),16777619);
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}


