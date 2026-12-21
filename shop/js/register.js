// MODULE S2 · Accounts  ·  Owner: Suhayb
// Create account.  Endpoint: POST /auth/register → { user, token }  (logged in right after)
const form = $("#register-form");
const next = getParam("next");
if (next) $("#login-link").href = `login.html?next=${encodeURIComponent(next)}`;
setupPasswordToggles(form);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("button[type=submit]", form);
  const body = {
    name: $("#name").value.trim(),
    email: $("#email").value.trim(),
    password: $("#password").value,
    password_confirmation: $("#password_confirmation").value,
  };
  showFieldErrors(form);
  showMessage($("#message"), "");
  if (body.password !== body.password_confirmation) {
    showFieldErrors(form, { password_confirmation: ["The two passwords do not match."] });
    return;
  }
  setLoading(button, true);
  try {
    const { user, token } = unwrap(await api("/auth/register", { method: "POST", body }));
    auth.save({ user, token });
    location.href = next || "index.html";
  } catch (error) {
    showFieldErrors(form, error.errors); // e.g. "The email has already been taken."
    showMessage($("#message"), error.message, "error");
  } finally {
    setLoading(button, false);
  }
});