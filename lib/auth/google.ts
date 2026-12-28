/** Google rejects every sign-in without these, so the option stays hidden until both are set. */
export const isGoogleSignInEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);
