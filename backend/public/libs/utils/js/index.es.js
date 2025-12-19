const u = (t) => new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric"
}).format(new Date(t)), a = (t, n = 100) => t.length <= n ? t : t.substring(0, n) + "...", s = (t, n = 300) => {
  let e;
  return function(...r) {
    clearTimeout(e), e = setTimeout(() => t(...r), n);
  };
}, c = (t, n = 300) => {
  let e;
  return function(...r) {
    e || (t.apply(this, r), e = !0, setTimeout(() => e = !1, n));
  };
}, i = (t) => {
  const n = new URLSearchParams(t), e = {};
  for (const [r, o] of n)
    e[r] = o;
  return e;
}, l = {
  formatDate: u,
  truncateText: a,
  debounce: s,
  throttle: c,
  parseQueryString: i
};
export {
  s as debounce,
  l as default,
  u as formatDate,
  i as parseQueryString,
  c as throttle,
  a as truncateText
};
