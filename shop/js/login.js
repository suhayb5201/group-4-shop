// MODULE S2 · Accounts  ·  Owner: Suhayb
// Log in  (
✅
 worked example from the starter + show/hide password + keep ?next)
const form = $("#login-form");
const next = getParam("next");
if (next) $("#register-link").href = `register.html?next=${encodeURIComponent(next)}`;
setupPasswordToggles(form);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("button[type=submit]", form);
  showFieldErrors(form);
  showMessage($("#message"), "");
  setLoading(button, true);
  try {
    const { user, token } = await api("/auth/login", {
      method: "POST",
      body: { email: $("#email").value.trim(), password: $("#password").value },
    });
    auth.save({ user, token });
    location.href = next || "index.html";
  } catch (error) {
    showFieldErrors(form, error.errors); // 422 → messages under the fields
    showMessage($("#message"), error.message, "error");
  } finally {
    setLoading(button, false);
  }
});