const hub = new OrbitHub();
if (offline) {
  try {
    me = JSON.parse(localStorage.star6);
  } catch {}
}
if (me) showHome();
else start();
