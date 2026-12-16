// MODULE S2 · Accounts · Owner: Suhayb
// Create account (same pattern as login.js)
// Endpoint: POST /auth/register
// body { name, email, password, password_confirmation } → { user, token }
const form = $("#register-form");
const next = getParam("next"); // page to go back to after registering
// Keep "?next=" when the user switches to the login page.
if (next) $("#login-link").href = `login.html?next=${encodeURIComponent(next)}`;
form.addEventListener("submit", async (event) => {
event.preventDefault();
const button = $("button[type=submit]", form);
showFieldErrors(form);
showMessage($("#message"), "");
setLoading(button, true, "Creating account…");
try {
const { user, token } = await api("/auth/register", {
method: "POST",
body: {
name: $("#name").value.trim(),
email: $("#email").value.trim(),
password: $("#password").value,
password_confirmation: $("#password_confirmation").value,
},
});
auth.save({ user, token }); // logged in right after registering
location.href = next || "index.html";
} catch (error) {
showFieldErrors(form, error.errors); // 422 → messages under the fields
showMessage($("#message"), error.message, "error");
} finally {
setLoading(button, false);
}
});
// Show / hide both password fields
$("#show-password").addEventListener("change", (event) => {
const type = event.target.checked ? "text" : "password";
$("#password").type = type;
$("#password_confirmation").type = type;
});