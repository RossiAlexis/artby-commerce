# Customer account

A customer can create an account, sign in and see only their own Orders. Buying never needs one.

## Sub-features

- `sign-up`, `sign-in`, `sign-out`.
- `errors`: duplicate email, wrong password.
- `history`: their Orders and each Order's detail.
- `privacy`: other people's Orders and the admin stay closed.

## How to get to it (user POV)

- `/cuenta`, `/cuenta/ingresar`, `/cuenta/registro`. No link in the header leads there yet.

## Driving it with Playwright

Preconditions: the baseline in [README](./README.md).

- **Account and history.** `pw customer-account`.
- **Errors and privacy.** `pw shopping -g "explain what went wrong|someone else"`.

## Gotchas

- "Continuar con Google" appears only when `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` are set.
- Another customer's Order looks exactly like a missing one.
