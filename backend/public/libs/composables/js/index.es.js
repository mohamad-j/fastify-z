var i = (u, e, t) => new Promise((o, s) => {
  var a = (l) => {
    try {
      n(t.next(l));
    } catch (v) {
      s(v);
    }
  }, c = (l) => {
    try {
      n(t.throw(l));
    } catch (v) {
      s(v);
    }
  }, n = (l) => l.done ? o(l.value) : Promise.resolve(l.value).then(a, c);
  n((t = t.apply(u, e)).next());
});
import { ref as r, computed as f } from "vue";
const g = (u = 0) => {
  const e = r(u), t = () => e.value++, o = () => e.value--, s = () => e.value = u, a = f(() => e.value > 0), c = f(() => e.value < 0);
  return {
    count: e,
    increment: t,
    decrement: o,
    reset: s,
    isPositive: a,
    isNegative: c
  };
}, d = (u = !1) => {
  const e = r(u);
  return {
    state: e,
    toggle: () => e.value = !e.value,
    setValue: (s) => e.value = s
  };
}, m = (u, e = !0) => {
  const t = r(null), o = r(!1), s = r(null), a = (...c) => i(null, null, function* () {
    o.value = !0, s.value = null;
    try {
      const n = yield u(...c);
      return t.value = n, n;
    } catch (n) {
      throw s.value = n, n;
    } finally {
      o.value = !1;
    }
  });
  return e && a(), {
    data: t,
    loading: o,
    error: s,
    execute: a
  };
}, x = {
  useCounter: g,
  useToggle: d,
  useAsync: m
};
export {
  x as default,
  m as useAsync,
  g as useCounter,
  d as useToggle
};
