import type { FormEvent } from "react";

/**
 * Submits a form through `onSubmit` instead of `action`. React clears a form
 * after its action runs, even when the submission is refused, and the person
 * would have to type everything again.
 */
export function keepFields(submit: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  };
}
